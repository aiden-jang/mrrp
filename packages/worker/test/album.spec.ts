import { SELF, env, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { expect, it } from "vitest";
import { draw, isRoomPhoto } from "../src/album.js";
import { PHOTO_HEIGHT, PHOTO_WIDTH, type AlbumPage, type RoomPhoto } from "../src/types.js";
import { harness, HER, HIM, STRANGER } from "./harness.js";

const h = harness("albumroom");
const stub = () => env.ROOM.get(env.ROOM.idFromName(h.id));
const photo: RoomPhoto = {
  pose: "stretch",
  palette: "fff2cb634638",
  pixels: btoa("\u0001".repeat(PHOTO_HEIGHT * PHOTO_WIDTH)),
};
const cells = "2".repeat(135);

function read(me: string, before?: string) {
  const query = new URLSearchParams({ me });
  if (before !== undefined) query.set("before", before);
  return SELF.fetch(`https://x/api/room/${h.id}/album?${query}`);
}

async function page(me: string, before?: string) {
  const reply = await read(me, before);
  expect(reply.status).toBe(200);
  return reply.json<AlbumPage>();
}

const hang = (me: string, id: string) => h.post("memory", { me, command: { kind: "hang", id } });

it("keeps a departed seat's archive separate even during recovery or key rotation", async () => {
  await h.seat();
  const code = (await h.view(HIM)).recoveryCode;
  await h.post("draw", { me: HER, cells });
  expect((await h.post("leave", { me: HER })).status).toBe(200);
  expect((await h.post("rotate", { me: HIM, next: HER })).status).toBe(403);
  expect((await h.post("recover", { me: HER, code })).status).toBe(403);
  expect((await h.post("unleave", { me: HER })).status).toBe(200);
  expect((await h.view(HER)).doodle?.mine).toBe(true);
});

it("captures the original pixels, restores either original author and keeps independent dates", async () => {
  await h.seat();
  expect((await h.post("draw", { me: HER, cells })).status).toBe(200);
  const original = (await h.view(HER)).picture!;
  expect(original).toMatchObject({ kind: "drawing", cells, mine: true });
  await h.tick();
  expect((await h.post("act", { me: HIM, action: "photo", photo: { ...photo, extra: HIM } })).status).toBe(
    200,
  );
  const after = await h.view(HER);
  const captured = after.picture!;
  expect(captured).toMatchObject({ kind: "photo", photo, mine: false });
  expect(captured.at).toBeGreaterThan(original.at);
  expect(after.doodle).toBeNull();
  expect((await page(HER)).items).toEqual([captured, original]);
  expect((await hang(HIM, original.id)).status).toBe(200);
  expect((await h.view(HER)).picture).toEqual(original);
  expect((await h.view(HIM)).doodle).toEqual({ at: original.at, cells, mine: false });
  expect((await hang(HER, captured.id)).status).toBe(200);
  expect((await h.view(HER)).picture).toEqual(captured);
  expect((await page(HIM)).items).toEqual([
    { ...captured, mine: true },
    { ...original, mine: false },
  ]);
  await runInDurableObject(stub(), async (room) => {
    const exported = await room.exportFor(HER);
    expect(exported?.album).toEqual([captured, original]);
    expect(JSON.stringify(exported)).not.toContain(HER);
    expect(JSON.stringify(exported)).not.toContain(HIM);
  });
});

it("does not announce an old photo as a new capture when rehanging it over a drawing", async () => {
  await h.seat();
  await h.post("act", { me: HIM, action: "photo", photo });
  const captured = (await h.view(HER)).picture!;
  await h.post("draw", { me: HER, cells });
  expect((await hang(HER, captured.id)).status).toBe(200);
  await runInDurableObject(stub(), async (_room, state) => {
    expect(await state.storage.get("undrawn")).toBeUndefined();
  });
});

it("validates every index, the complete palette, pose, size and base64 alphabet", () => {
  expect(isRoomPhoto(photo)).toBe(true);
  const allWhite = btoa("\xff".repeat(PHOTO_WIDTH * PHOTO_HEIGHT));
  expect(isRoomPhoto({ ...photo, palette: "ffffff".repeat(256), pixels: allWhite })).toBe(true);
  for (const change of [
    { pose: "x".repeat(33) },
    { pose: "<img>" },
    { pose: 3 },
    { pose: "" },
    { palette: "fff" },
    { palette: "" },
    { palette: "ae12zz" },
    { palette: "ffffff".repeat(257) },
    { palette: "ffffff" },
    { pixels: allWhite },
    { pixels: photo.pixels.slice(4) },
    { pixels: "=".repeat(photo.pixels.length) },
    { pixels: " " + photo.pixels.slice(1) },
  ])
    expect(isRoomPhoto({ ...photo, ...change })).toBe(false);
});

it("does not mutate the room for unauthorized, malformed or stale actions", async () => {
  await h.seat();
  await h.post("draw", { me: HER, cells });
  const original = (await h.view(HIM)).picture!;
  for (const me of [HER, STRANGER]) await h.post("act", { me, action: "photo", photo });
  expect((await read(STRANGER)).status).toBe(403);
  expect((await read(HIM, "wrong")).status).toBe(400);
  expect((await hang(STRANGER, original.id)).status).toBe(403);
  expect((await hang(HIM, "bad")).status).toBe(400);
  expect((await hang(HIM, "0000000000000000:" + crypto.randomUUID())).status).toBe(409);
  expect((await h.post("act", { me: HIM, action: "photo", photo: { ...photo, pixels: "bad" } })).status).toBe(
    400,
  );
  expect((await h.post("act", { me: HIM, action: "pet", photo })).status).toBe(400);
  expect((await page(HIM)).items).toEqual([original]);
  expect((await h.view(HER)).framed).toBe(false);
  await h.post("delete", { me: HIM, name: "Aiden" });
  expect((await read(HER)).status).toBe(410);
  expect((await hang(HER, original.id)).status).toBe(410);
});

it("saves a widened legacy drawing before a legacy camera replaces it, even after clearing", async () => {
  await h.seat();
  await runInDurableObject(stub(), async (_room, state) => {
    await state.storage.put("doodle", { cells: "1" + "0".repeat(34), by: HER, at: 100 });
  });
  await h.post("act", { me: HIM, action: "photo" });
  const saved = (await page(HIM)).items;
  expect(saved).toMatchObject([{ kind: "drawing", at: 100, cells: "0".repeat(34) + "1" + "0".repeat(100) }]);
  await hang(HIM, saved[0]!.id);
  await h.post("draw", { me: HER, cells: "0".repeat(135) });
  expect((await h.view(HIM)).picture).toBeNull();
  expect((await page(HIM)).items).toEqual(saved);
});

it("paginates both authors without duplicates when several pictures have the same timestamp", async () => {
  await h.seat();
  await runInDurableObject(stub(), async (_room, state) => {
    for (let i = 0; i < 16; i++) await draw(state.storage, i % 2 === 0 ? HIM : HER, cells);
  });
  const first = await page(HIM);
  expect(first.next).toBe(first.items.at(-1)!.id);
  const next = await page(HIM, first.next!);
  expect(next.next).toBeNull();
  const ids = [...first.items, ...next.items].map((i) => i.id);
  expect(new Set(ids).size).toBe(16);
  expect(ids).toEqual([...ids].sort().reverse());
});

it("moves the album through rotation, hides only her work on leave and restores its pin on undo", async () => {
  await h.seat();
  await h.post("draw", { me: HER, cells });
  const original = (await h.view(HER)).picture!;
  await h.post("act", { me: HIM, action: "photo", photo });
  const fresh = "catnewbrowser";
  expect((await h.post("rotate", { me: HER, next: fresh })).status).toBe(200);
  expect((await read(HER)).status).toBe(403);
  await hang(HIM, original.id);
  const before = (await h.view(HIM)).albumRevision;
  await h.post("leave", { me: fresh });
  const remaining = await h.view(HIM);
  expect(remaining.albumRevision).not.toEqual(before);
  expect(remaining.picture).toMatchObject({ kind: "photo", photo });
  expect((await page(HIM)).items).toHaveLength(1);
  expect((await hang(HIM, original.id)).status).toBe(409);
  await h.post("unleave", { me: fresh });
  expect((await h.view(fresh)).picture).toEqual(original);
  await h.post("release", { me: HIM });
  const replacement = await h.view(STRANGER);
  expect(replacement.doodle).toBeNull();
  expect((await page(STRANGER)).items).toEqual([{ ...remaining.picture, mine: false }]);
  expect((await hang(STRANGER, original.id)).status).toBe(409);
});

it.each(["expiry", "replacement"])(
  "erases her album on %s without losing his drawing that she hung",
  async (mode) => {
    await h.seat();
    await h.post("draw", { me: HIM, cells });
    const original = (await h.view(HIM)).picture!;
    await h.post("draw", { me: HER, cells: "3".repeat(135) });
    await hang(HER, original.id);
    await h.post("leave", { me: HER });
    if (mode === "replacement") await h.view(STRANGER);
    else {
      h.away(24 * 8);
      await runDurableObjectAlarm(stub());
    }
    expect((await page(HIM)).items).toEqual([original]);
    expect((await h.view(HIM)).picture).toEqual(original);
    await runInDurableObject(stub(), async (_room, state) => {
      expect((await state.storage.list({ prefix: "album:" })).size).toBe(1);
      expect(await state.storage.get("albumOwner:" + HER)).toBeUndefined();
    });
  },
);
