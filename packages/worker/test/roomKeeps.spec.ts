import { SELF, env, runInDurableObject, runDurableObjectAlarm } from "cloudflare:test";
import { expect, it } from "vitest";
import { harness, HER, HIM, STRANGER } from "./harness.js";
import type { Gift, GiftKeepsake, MemoryCommand, PlayCommand, RoomView } from "../src/types.js";

const h = harness("roomkeeps");
const stub = () => env.ROOM.get(env.ROOM.idFromName(h.id));
const write = (me: string, command: unknown) => h.post("memory", { me, command });
const play = (me: string, command: PlayCommand) => h.post("play", { me, command });
const water = { kind: "water" } as const;
const display = ({ id, at }: GiftKeepsake) => ({ kind: "display", id, at }) as const;
const save = (round: string) => ({ kind: "duet", round }) as const;

async function update(me: string, command: MemoryCommand) {
  const response = await write(me, command);
  expect(response.status).toBe(200);
  return (await response.json()) as RoomView;
}

async function accept(gift: Gift, text: string) {
  await h.post("gift", { me: HER, gift, text });
  const giftId = (await h.view(HIM)).giftId;
  expect((await h.post("keepgift", { me: HIM, giftId })).status).toBe(200);
  const response = await SELF.fetch(`https://x/api/room/${h.id}/keepsakes?me=${HIM}`);
  const archive = (await response.json()) as { items: GiftKeepsake[] };
  return archive.items.find((item) => item.id === giftId)!;
}

async function start(first = HER, game: "piano" | "bubbles" = "piano") {
  expect((await play(first, { kind: "start", game, round: null })).status).toBe(200);
  return (await h.view(first)).play!.id;
}

async function complete(first = HER) {
  const round = await start(first);
  const second = first === HER ? HIM : HER;
  expect((await play(first, { kind: "tune", round, notes: [4, 2, 1] })).status).toBe(200);
  expect((await play(second, { kind: "tune", round, notes: [3, 0, 1] })).status).toBe(200);
  return round;
}

it("rejects malformed commands before changing the shared keeps", async () => {
  await h.seat();
  for (const command of [
    null,
    {},
    { kind: "bloom" },
    { kind: "display", at: 1, id: "../" },
    ...[undefined, null, "1", 0, -1, 1.2, 1e20].map((at) => ({ kind: "display", id: "legacy:leaf", at })),
    ...[null, 1, "old"].map((round) => ({ kind: "duet", round })),
  ]) {
    expect((await write(HER, command)).status, JSON.stringify(command)).toBe(400);
  }
  expect(await h.view(HIM)).toMatchObject({ duet: null, displayGift: null, garden: null });
});

it("puts the latest kept gift on the shelf until either seat chooses a different keepsake", async () => {
  await h.seat();
  const first = await accept("leaf", "the first leaf");
  expect((await h.view(HIM)).displayGift).toEqual(first);
  const second = await accept("leaf", "the second leaf");
  expect((await h.view(HER)).displayGift).toEqual(second);
  expect((await write(HER, { ...display(first), at: first.at + 1 })).status).toBe(409);
  expect((await write(STRANGER, display(first))).status).toBe(403);
  expect((await h.view(HIM)).displayGift).toEqual(second);
  expect((await update(HER, display(first))).displayGift).toEqual(first);
  const third = await accept("moth", "found in the kitchen");
  expect((await h.view(HIM)).displayGift).toEqual(first);
  const reply = await write(HIM, { ...display(third), text: "forged", gift: "cap" });
  expect(((await reply.json()) as RoomView).displayGift).toEqual(third);
  await h.post("gift", { me: HER, gift: "cap", text: "not yet kept" });
  const unkept = (await h.view(HIM)).giftId;
  expect((await write(HIM, { kind: "display", id: unkept, at: third.at })).status).toBe(409);
  expect((await h.view(HER)).displayGift).toEqual(third);
});

it("displays an older receipt only when it belongs to the current pair", async () => {
  await h.seat();
  const item = { gift: "leaf", id: "legacy:leaf", at: 100 } as const;
  await runInDurableObject(stub(), (_room, state) =>
    state.storage.put("giftKept", { ...item, from: STRANGER }),
  );
  expect((await h.view(HIM)).displayGift).toBeNull();
  expect((await write(HIM, display(item))).status).toBe(409);
  await runInDurableObject(stub(), (_room, state) => state.storage.put("giftKept", { ...item, from: HER }));
  expect((await h.view(HIM)).displayGift).toEqual(item);
  expect((await update(HER, display(item))).displayGift).toEqual(item);
  await accept("cap", "another trinket");
  expect((await h.view(HIM)).displayGift).toEqual(item);
});

it("persists concurrent watering, identifies the last visitor, and never loses blooms over time", async () => {
  await h.view(HIM);
  expect((await write(HIM, water)).status).toBe(403);
  await h.view(HER);
  expect((await write(STRANGER, water)).status).toBe(403);
  await Promise.all([update(HIM, water), update(HER, water)]);
  expect((await h.view(HER)).garden?.flowers).toBe(2);
  expect((await update(HIM, water)).garden).toEqual({ flowers: 3, by: "you" });
  expect((await h.view(HER)).garden).toEqual({ flowers: 3, by: "them" });
  h.away(90 * 24);
  expect((await h.view(HER)).garden?.flowers).toBe(3);
  for (let i = 0; i < 7; i++) await update(HER, water);
  expect((await h.view(HIM)).garden).toEqual({ flowers: 9, by: "them" });
});

it("only saves the exact two phrases of a current completed piano round, preserving their order", async () => {
  await h.seat();
  const bubbles = await start(HIM, "bubbles");
  expect((await write(HER, save(bubbles))).status).toBe(409);
  await play(HIM, { kind: "end", round: bubbles });
  const round = await start();
  await play(HER, { kind: "tune", round, notes: [0, 1, 2] });
  expect((await write(HER, save(round))).status).toBe(409);
  await play(HIM, { kind: "tune", round, notes: [4, 3, 2] });
  expect((await write(STRANGER, save(round))).status).toBe(403);
  const response = await write(HIM, { ...save(round), notes: [4, 4, 4, 4, 4, 4] });
  const song = { round, notes: [0, 1, 2, 4, 3, 2] };
  expect(((await response.json()) as RoomView).duet).toEqual({ ...song, first: "them" });
  await play(HER, { kind: "end", round });
  expect((await h.view(HER)).duet).toEqual({ ...song, first: "you" });
  const replacement = await complete(HIM);
  expect((await update(HER, save(replacement))).duet).toEqual({
    round: replacement,
    notes: [4, 2, 1, 3, 0, 1],
    first: "them",
  });
  expect((await write(HER, save(round))).status).toBe(409);
  h.away(1);
  expect((await write(HER, save(replacement))).status).toBe(409);
  expect((await h.view(HIM)).duet?.round).toBe(replacement);
});

it("keeps the pair's memories private across key rotation, leave, undo and seat release", async () => {
  await h.seat();
  const item = await accept("moth", "our quiet place");
  await update(HIM, display(item));
  await update(HER, water);
  const round = await complete();
  await update(HER, save(round));
  const saved = {
    displayGift: item,
    garden: { flowers: 1, by: "them" },
    duet: { round, first: "them", notes: [4, 2, 1, 3, 0, 1] },
  };
  expect(await h.view(HIM)).toMatchObject(saved);
  const copy = await SELF.fetch(`https://x/api/room/${h.id}/export?me=${HIM}`);
  const exported = await copy.json();
  expect(exported).toMatchObject(saved);
  for (const token of [HER, HIM]) expect(JSON.stringify(exported)).not.toContain(token);
  const outsider = await h.view(STRANGER);
  expect(outsider.displayGift ?? null).toBeNull();
  expect(outsider.duet ?? null).toBeNull();
  expect(outsider.garden ?? null).toBeNull();
  const next = "newcatbrowserkey";
  expect((await h.post("rotate", { me: HER, next })).status).toBe(200);
  expect((await write(HER, water)).status).toBe(403);
  expect(await h.view(HIM)).toMatchObject(saved);
  expect((await h.post("leave", { me: next })).status).toBe(200);
  const empty = { displayGift: null, garden: null, duet: null };
  expect(await h.view(HIM)).toMatchObject(empty);
  expect((await h.post("unleave", { me: next })).status).toBe(200);
  expect(await h.view(HIM)).toMatchObject(saved);
  expect((await h.post("release", { me: HIM })).status).toBe(200);
  expect(await h.view(STRANGER)).toMatchObject(empty);
  expect((await write(STRANGER, display(item))).status).toBe(409);
});

it("erases a departed pair's room keeps and their receipt when Undo expires", async () => {
  await h.seat();
  await accept("cap", "gift for the shelf");
  await update(HIM, water);
  await h.post("leave", { me: HER });
  h.away(8 * 24);
  await runDurableObjectAlarm(stub());
  await runInDurableObject(stub(), async (_room, state) => {
    expect((await state.storage.list({ prefix: "roomKeeps:" })).size).toBe(0);
    expect(await state.storage.get("giftKept")).toBeUndefined();
  });
});

it("broadcasts new growth to the other seat with the correct relative owner", async () => {
  await h.seat();
  const response = await SELF.fetch(`https://x/api/room/${h.id}/live?me=${HER}`, {
    headers: { upgrade: "websocket" },
  });
  const socket = response.webSocket!;
  socket.accept();
  const views: RoomView[] = [];
  socket.addEventListener("message", ({ data }) => {
    if (typeof data === "string" && data !== "pong") views.push(JSON.parse(data).view as RoomView);
  });
  try {
    await update(HIM, water);
    await expect.poll(() => views.at(-1)?.garden).toEqual({ flowers: 1, by: "them" });
  } finally {
    socket.close();
  }
});
