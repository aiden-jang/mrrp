import { SELF, env, runInDurableObject, runDurableObjectAlarm } from "cloudflare:test";
import { expect, it } from "vitest";
import { keepsKey } from "../src/keepsakes.js";
import type { RugMotif, RugStitches } from "../src/types.js";
import { harness, HER, HIM, STRANGER } from "./harness.js";

const h = harness("rugstitches");
const stub = () => env.ROOM.get(env.ROOM.idFromName(h.id));
const rug = async (me: string) => (await h.view(me)).stitches!;
const sew = (me: string, before: RugStitches, motif: RugMotif | null) =>
  h.post("memory", { me, command: { kind: "stitch", pair: before.pair, revision: before.revision, motif } });

it("merges different seats, retries the same choice and detects stale changes even after removal", async () => {
  await h.seat();
  const initial = await rug(HIM);
  expect(initial).toMatchObject({ cat: null, companion: null, revision: 0 });
  const both = await Promise.all([sew(HIM, initial, "moon"), sew(HER, initial, "star")]);
  expect(both.map((r) => r.status)).toEqual([200, 200]);
  expect((await sew(HER, initial, "star")).status).toBe(200);
  expect(await rug(HER)).toMatchObject({ companion: "moon", cat: "star", revision: 1 });
  expect((await sew(HER, initial, "leaf")).status).toBe(409);
  expect((await sew(HIM, await rug(HIM), null)).status).toBe(200);
  expect((await sew(HIM, initial, "paw")).status).toBe(409);
  expect(await rug(HIM)).toMatchObject({ companion: null, cat: "star", revision: 2 });
  expect((await rug(HER)).revision).toBe(1);
});

it("requires a pair, rejects cross-seat targets and accepts only known motifs and revisions", async () => {
  await h.view(HIM);
  const command = { kind: "stitch", motif: "paw", revision: 0, pair: "initial" };
  expect((await h.post("memory", { me: HIM, command })).status).toBe(403);
  await h.view(HER);
  expect((await h.view(STRANGER)).stitches).toBeUndefined();
  const initial = await rug(HER);
  expect((await sew(STRANGER, initial, "moon")).status).toBe(403);
  for (const patch of [
    { motif: "rain" },
    { motif: 0 },
    { revision: -1 },
    { revision: 0.5 },
    { owner: HER },
    { target: "cat" },
  ]) {
    expect(
      (await h.post("memory", { me: HIM, command: { ...command, pair: initial.pair, ...patch } })).status,
    ).toBe(400);
  }
  expect((await rug(HER)).cat).toBeNull();
});

it("keeps both stitches through export, key rotation, recovery, leave and undo", async () => {
  await h.seat();
  const before = await rug(HIM);
  await sew(HIM, before, "leaf");
  await sew(HER, before, "paw");
  const pair = { cat: "paw", companion: "leaf" };
  const exported = await SELF.fetch(`https://x/api/room/${h.id}/export?me=${HIM}`);
  expect(await exported.json()).toMatchObject({ stitches: pair });
  const next = "catnewdevice",
    recovered = "catafterrecovery";
  expect((await h.post("rotate", { me: HER, next })).status).toBe(200);
  expect(await rug(next)).toMatchObject(pair);
  expect((await sew(HER, before, "moon")).status).toBe(403);
  const code = (await h.view(next)).recoveryCode;
  expect((await h.post("recover", { me: recovered, code })).status).toBe(200);
  expect(await rug(recovered)).toMatchObject(pair);
  await h.post("leave", { me: recovered });
  expect((await h.view(HIM)).stitches).toBeFalsy();
  expect((await sew(HIM, before, "star")).status).toBe(403);
  await h.post("unleave", { me: recovered });
  expect(await rug(recovered)).toMatchObject(pair);
});

it.each(["leave", "release"])(
  "does not carry over motifs or allow a late first write after %s",
  async (method) => {
    await h.seat();
    const before = await rug(HIM);
    await sew(HER, before, "paw");
    await h.post(method, { me: method === "leave" ? HER : HIM });
    const next = await rug(STRANGER);
    expect(next.pair).not.toBe(before.pair);
    expect(next).toMatchObject({ cat: null, companion: null });
    expect((await sew(HIM, before, "moon")).status).toBe(409);
    expect((await sew(HIM, next, "moon")).status).toBe(200);
  },
);

it("opens pre-update rugs unchanged and erases contributions after the undo period", async () => {
  await h.seat();
  await runInDurableObject(stub(), async (_room, state) => state.storage.delete(keepsKey(HER)));
  const before = await rug(HER);
  expect(before.pair).toBe("initial");
  expect((await sew(HER, before, "paw")).status).toBe(200);
  await h.post("leave", { me: HER });
  h.away(8 * 24);
  await runDurableObjectAlarm(stub());
  await runInDurableObject(stub(), async (_room, state) =>
    expect(await state.storage.get(keepsKey(HER))).toBeUndefined(),
  );
});
