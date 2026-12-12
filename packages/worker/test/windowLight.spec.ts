import { env, runInDurableObject } from "cloudflare:test";
import { expect, it } from "vitest";
import type { RoomView } from "../src/types.js";
import { harness, HER, HIM, STRANGER } from "./harness.js";

const h = harness("litwindow");
const dark = { lightsTogether: false, lightsRemainingMs: 0, windowLight: false };
const paired = { lightsTogether: true, windowLight: false };

async function touch(me: string): Promise<RoomView> {
  const response = await h.post("window-light", { me });
  expect(response.status).toBe(200);
  return response.json();
}

it("counts a minute from the reply, without renewing it on repeated taps", async () => {
  await h.seat();
  expect(await touch(HER)).toMatchObject(dark);
  expect(await touch(HER)).toMatchObject(dark);
  h.away(2);
  expect(await h.view(HIM)).toMatchObject({ ...dark, windowLight: true });
  const reply = await touch(HIM);
  expect(reply).toMatchObject(paired);
  expect(reply.lightsRemainingMs).toBeGreaterThan(55_000);
  expect(reply.lightsRemainingMs).toBeLessThanOrEqual(60_000);
  expect(await h.view(HER)).toMatchObject(paired);
  expect(await h.view(STRANGER)).toMatchObject(dark);
  expect((await h.post("window-light", { me: STRANGER })).status).toBe(403);
  await h.tick(30_000);
  for (const me of [HER, HIM]) {
    const retry = await touch(me);
    expect(retry).toMatchObject(paired);
    expect(retry.lightsRemainingMs).toBeGreaterThan(0);
    expect(retry.lightsRemainingMs).toBeLessThanOrEqual(30_000);
  }
  await h.tick(31_000);
  expect(await h.view(HIM)).toMatchObject(dark);
  expect(await h.view(HER)).toMatchObject(dark);
  expect(await touch(HIM)).toMatchObject(dark);
  expect(await h.view(HER)).toMatchObject({ ...dark, windowLight: true });
});

it("pairs simultaneous lights instead of losing one or leaving a pending reply", async () => {
  await h.seat();
  await Promise.all([touch(HIM), touch(HER)]);
  for (const me of [HIM, HER]) expect(await h.view(me)).toMatchObject(paired);
});

it("preserves the pair and piano turn across rotation while revoking the old key", async () => {
  await h.seat();
  await touch(HIM);
  const next = "replacementherkey";
  const start = { kind: "start", game: "piano", round: null };
  expect((await h.post("play", { me: HER, command: start })).status).toBe(200);
  const round = (await touch(HER)).play!.id;
  expect((await h.post("rotate", { me: HER, next })).status).toBe(200);
  expect(await h.view(next)).toMatchObject({ ...paired, play: { id: round, first: "you" } });
  expect(await h.view(HER)).toMatchObject({ ...dark, play: null });
  const command = { kind: "tune", round, notes: [1, 3, 0] };
  expect((await h.post("play", { me: HER, command })).status).toBe(403);
  expect((await h.post("play", { me: next, command })).status).toBe(200);
  expect(await h.view(HIM)).toMatchObject({ ...paired, play: { first: "them", melody: command.notes } });
});

it.each(["leave", "release"])(
  "drops both temporary activities on %s, even after return or replacement",
  async (action) => {
    await h.seat();
    await touch(HER);
    const start = { kind: "start", game: "bubbles", round: null };
    expect((await h.post("play", { me: HIM, command: start })).status).toBe(200);
    const before = await touch(HIM);
    expect(before).toMatchObject({ ...paired, play: { kind: "bubbles" } });
    expect((await h.post(action, { me: action === "leave" ? HER : HIM })).status).toBe(200);
    await runInDurableObject(env.ROOM.get(env.ROOM.idFromName(h.id)), async (_room, state) => {
      expect((await state.storage.get(["play", "lightsTogether"])).size).toBe(0);
    });
    if (action === "leave") expect((await h.post("unleave", { me: HER })).status).toBe(200);
    const next = action === "leave" ? HER : STRANGER;
    expect(await h.view(next)).toMatchObject({ ...dark, play: null });
    expect(await h.view(HIM)).toMatchObject({ ...dark, play: null });
    const oldMove = { kind: "pop", round: before.play!.id, index: 0 };
    expect((await h.post("play", { me: next, command: oldMove })).status).toBe(409);
  },
);

it("refuses new games or lights in a deleted room", async () => {
  await h.seat();
  expect((await h.post("delete", { me: HIM, name: "Aiden" })).status).toBe(200);
  expect((await h.post("window-light", { me: HIM })).status).toBe(410);
  const command = { kind: "start", game: "piano", round: null };
  expect((await h.post("play", { me: HIM, command })).status).toBe(410);
});
