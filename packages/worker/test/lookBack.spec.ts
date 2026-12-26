import { SELF, env, runInDurableObject } from "cloudflare:test";
import { expect, it, vi } from "vitest";
import { keepsKey } from "../src/keepsakes.js";
import { PHOTO_HEIGHT, PHOTO_WIDTH, type MemoryHint } from "../src/types.js";
import { harness, HER, HIM, STRANGER } from "./harness.js";

const h = harness("rememberthis");
const stub = () => env.ROOM.get(env.ROOM.idFromName(h.id));
function read(me: string, ref?: string) {
  const query = new URLSearchParams({ me });
  if (ref) query.set("ref", ref);
  return SELF.fetch(`https://x/api/room/${h.id}/look-back?${query}`);
}
const hint = async (me = HIM) => (await read(me)).json<MemoryHint | null>();
const cells = "2".repeat(135);
const setTime = (when: string) => vi.setSystemTime(new Date(when));

it("hides a new room, today's entries, unkept words and private drafts", async () => {
  await h.seat("UTC");
  expect((await read(STRANGER)).status).toBe(403);
  expect(await hint()).toBeNull();
  await h.post("gift", { me: HER, gift: "leaf", text: "never kept" });
  await h.post("say", { me: HER, text: "private note" });
  h.away(48);
  expect(await hint()).toBeNull();
  await h.post("draw", { me: HER, cells });
  expect(await hint()).toBeNull();
});

it("prefers the same room month in an earlier year, even near UTC midnight, and rechecks the original", async () => {
  vi.useFakeTimers();
  setTime("2024-02-02T00:00:00Z");
  await h.seat("America/New_York");
  setTime("2024-11-01T02:00:00Z");
  await h.post("draw", { me: HER, cells });
  const day = Date.now();
  setTime("2025-08-02T10:00:00Z");
  const photo = { pose: "sit", palette: "ffffff", pixels: btoa("\u0000".repeat(PHOTO_HEIGHT * PHOTO_WIDTH)) };
  await h.post("act", { me: HIM, action: "photo", photo });
  setTime("2025-11-01T02:00:00Z");
  const saved = await hint();
  expect(saved).toEqual({ kind: "drawing", ref: expect.stringMatching(/^a:/), at: day });
  expect(await hint(HER)).toEqual(saved);
  for (const me of [HER, HIM]) {
    expect(await (await read(me, saved!.ref)).json()).toMatchObject({
      kind: "album",
      item: { mine: me === HER, cells },
    });
  }
  expect((await h.view(HIM)).picture?.kind).toBe("photo");
  await h.post("leave", { me: HER });
  expect((await read(HIM, saved!.ref)).status).toBe(403);
  await h.view(STRANGER);
  h.away(48);
  expect(await hint()).toBeNull();
  expect(await (await read(HIM, saved!.ref)).json()).toBeNull();
});

it("selects the earliest item in the first week, without sending words in the hint", async () => {
  await h.seat("UTC");
  await h.tick();
  await h.post("gift", { me: HER, gift: "leaf", text: "remember this leaf" });
  const giftId = (await h.view(HIM)).giftId;
  await h.post("keepgift", { me: HIM, giftId });
  h.away(24);
  await h.post("draw", { me: HIM, cells });
  h.away(6 * 24);
  const saved = await hint(HER);
  expect(saved?.kind).toBe("gift");
  expect(JSON.stringify(saved)).not.toContain("remember this leaf");
  expect(await (await read(HIM, saved!.ref)).json()).toMatchObject({
    kind: "gift",
    item: { text: "remember this leaf" },
  });
  await runInDurableObject(stub(), async (_room, state) => {
    const records = await state.storage.list({ prefix: "keepsake:" });
    await state.storage.delete([...records.keys(), "giftKept"]);
  });
  expect(await (await read(HIM, saved!.ref)).json()).toBeNull();
  expect((await hint())?.kind).toBe("drawing");
});

it("uses honest labels for legacy duets and opens them relative to each seat", async () => {
  await h.seat("UTC");
  const duet = { round: crypto.randomUUID(), notes: [0, 1, 2, 3, 4, 0], herFirst: true };
  await runInDurableObject(stub(), async (_room, state) => state.storage.put(keepsKey(HER), { duet }));
  h.away(24);
  const saved = await hint();
  expect(saved).toEqual({ kind: "duet", ref: "d:" + duet.round });
  expect(await (await read(HER, saved!.ref)).json()).toMatchObject({
    kind: "duet",
    item: { first: "you", notes: duet.notes },
  });
  expect(await (await read(HIM, saved!.ref)).json()).toMatchObject({
    kind: "duet",
    item: { first: "them", notes: duet.notes },
  });
  await h.post("release", { me: HIM });
  expect((await read(HER, saved!.ref)).status).toBe(403);
  expect((await read(HIM, "../unsafe")).status).toBe(400);
});
