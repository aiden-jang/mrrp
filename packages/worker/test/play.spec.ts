import { SELF } from "cloudflare:test";
import { expect, it } from "vitest";
import type { PlayCommand, RoomView } from "../src/types.js";
import { harness, HER, HIM, STRANGER } from "./harness.js";

const h = harness("playroom");
const play = (me: string, command: PlayCommand) => h.post("play", { me, command });
const piano = { kind: "start", game: "piano", round: null } as const;
const bubbles = { kind: "start", game: "bubbles", round: null } as const;
const hide = () => h.post("seek", { me: HER, command: { kind: "hide", round: null, spot: "curtain" } });
const tune = (me: string, round: string, notes = [0, 2, 4]) => play(me, { kind: "tune", round, notes });
const pop = (me: string, round: string, index: number) => play(me, { kind: "pop", round, index });

async function start(me: string, command: typeof piano | typeof bubbles) {
  const response = await play(me, command);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true });
  const game = (await h.view(me)).play!;
  expect(game).toMatchObject({ kind: command.game, id: expect.any(String) });
  return game.id;
}

it("requires two seats and keeps play private to them", async () => {
  await h.view(HIM, "Aiden");
  expect((await play(HIM, piano)).status).toBe(403);
  await h.view(HER, "Sofia");
  expect((await play(STRANGER, bubbles)).status).toBe(403);
  const round = await start(HIM, piano);
  expect((await tune(STRANGER, round)).status).toBe(403);
  expect((await play(STRANGER, { kind: "end", round })).status).toBe(403);
  expect((await h.view(STRANGER)).play).toBeNull();
  const projected = (await h.view(HER)).play;
  expect(projected).toEqual({
    id: round,
    kind: "piano",
    first: "them",
    melody: [],
    answer: [],
    remainingMs: expect.any(Number),
  });
});

it("rejects invalid rounds, lengths, note values, and bubble indices before making a move", async () => {
  await h.seat();
  const round = await start(HIM, piano);
  for (const command of [
    null,
    {},
    { kind: "start", game: "piano" },
    { ...piano, game: "chess" },
    { kind: "end", round: "bad" },
    { kind: "pop", index: 1, round: null },
    ...[0.5, -1, 5, "0", null].map((index) => ({ kind: "pop", round, index })),
    ...[null, "123", [1, 2], [1, 2, 3, 4], [0, "1", 2], [0, 2.5, 2], [-1, 0, 1], [1, 2, 5]].map((notes) => ({
      kind: "tune",
      round,
      notes,
    })),
  ]) {
    expect((await h.post("play", { me: HIM, command })).status, JSON.stringify(command)).toBe(400);
  }
  expect((await h.view(HER)).play).toMatchObject({ id: round, melody: [], answer: [] });
});

it("lets the initiator play first and the other seat answer exactly once", async () => {
  await h.seat();
  const before = await h.view(HIM);
  const round = await start(HER, piano);
  expect((await h.view(HER)).play).toMatchObject({ first: "you" });
  expect((await tune(HIM, round)).status).toBe(409);
  expect((await pop(HER, round, 0)).status).toBe(409);
  expect((await tune(HER, round)).status).toBe(200);
  expect((await tune(HER, round)).status).toBe(409);
  expect((await play(HIM, { ...piano, round })).status).toBe(409);
  expect((await tune(HIM, round, [4, 4, 0])).status).toBe(200);
  expect((await tune(HIM, round)).status).toBe(409);
  const after = await h.view(HIM);
  expect(after.play).toMatchObject({ id: round, first: "them", melody: [0, 2, 4], answer: [4, 4, 0] });
  expect(after.theirRecent).toEqual(before.theirRecent);
  expect(after.catMood).toEqual(before.catMood);
  expect((await play(HIM, { ...piano, round })).status).toBe(200);
  const replay = (await h.view(HER)).play!;
  expect(replay).toMatchObject({ first: "them", melody: [], answer: [] });
  expect(replay.id).not.toBe(round);
  expect((await tune(HIM, round)).status).toBe(409);
  expect((await play(HIM, { kind: "end", round })).status).toBe(409);
  expect((await h.view(HIM)).play).toMatchObject({ id: replay.id, melody: [] });
});

it("commits distinct simultaneous pops and awards a contested bubble only once", async () => {
  await h.seat();
  const round = await start(HIM, bubbles);
  expect((await tune(HER, round)).status).toBe(409);
  const pair = await Promise.all([pop(HIM, round, 0), pop(HER, round, 4)]);
  expect(pair.map((response) => response.status)).toEqual([200, 200]);
  const contenders = await Promise.all([pop(HIM, round, 2), pop(HER, round, 2)]);
  expect(contenders.map((response) => response.status).sort()).toEqual([200, 409]);
  const heWon = contenders[0].status === 200;
  expect((await h.view(HIM)).play).toMatchObject({
    popped: ["you", null, heWon ? "you" : "them", null, "them"],
  });
  expect((await h.view(HER)).play).toMatchObject({
    popped: ["them", null, heWon ? "them" : "you", null, "you"],
  });
  expect((await play(HER, { ...bubbles, round })).status).toBe(409);
  expect((await pop(HER, round, 1)).status).toBe(200);
  expect((await pop(HIM, round, 3)).status).toBe(200);
  expect((await play(HER, { ...bubbles, round })).status).toBe(200);
  expect((await pop(HIM, round, 1)).status).toBe(409);
  expect((await h.view(HIM)).play).toMatchObject({ popped: [null, null, null, null, null] });
});

it("serializes simultaneous starts and excludes hide-and-seek in both directions", async () => {
  await h.seat();
  const attempts = await Promise.all([play(HIM, piano), play(HER, bubbles)]);
  expect(attempts.map((result) => result.status).sort()).toEqual([200, 409]);
  const round = (await h.view(HIM)).play!.id;
  expect((await hide()).status).toBe(409);
  expect((await play(HER, { kind: "end", round })).status).toBe(200);
  expect((await play(HER, { kind: "end", round })).status).toBe(409);
  expect((await hide()).status).toBe(200);
  expect((await play(HIM, piano)).status).toBe(409);
  expect((await h.view(HER)).play).toBeNull();
});

it("renews two minutes only for accepted moves and lets a fresh round start after expiry", async () => {
  await h.seat();
  const round = await start(HER, bubbles);
  h.away(90 / 3600);
  expect((await h.view(HIM)).play!.remainingMs).toBeLessThanOrEqual(30_000);
  expect((await pop(HIM, round, 0)).status).toBe(200);
  await h.tick(90_000);
  const game = (await h.view(HER)).play!;
  expect(game.remainingMs).toBeGreaterThan(25_000);
  expect(game.remainingMs).toBeLessThanOrEqual(30_000);
  expect((await pop(HER, round, 0)).status).toBe(409);
  await h.tick(31_000);
  expect((await pop(HER, round, 1)).status).toBe(409);
  expect((await h.view(HER)).play).toBeNull();
  expect(await start(HIM, piano)).not.toBe(round);
});

it("broadcasts a partner's notes to the other seat with relative roles", async () => {
  await h.seat();
  const response = await SELF.fetch(`https://x/api/room/${h.id}/live?me=${HER}`, {
    headers: { upgrade: "websocket" },
  });
  const ws = response.webSocket!;
  const views: RoomView[] = [];
  ws.accept();
  ws.addEventListener("message", ({ data }) => {
    if (typeof data === "string" && data !== "pong") views.push(JSON.parse(data).view as RoomView);
  });
  try {
    const round = await start(HIM, piano);
    expect((await tune(HIM, round)).status).toBe(200);
    await expect
      .poll(() => views.at(-1)?.play)
      .toMatchObject({ first: "them", id: round, melody: [0, 2, 4] });
    expect((await play(HIM, { kind: "end", round })).status).toBe(200);
    await expect.poll(() => views.at(-1)?.play).toBeNull();
  } finally {
    ws.close();
  }
});
