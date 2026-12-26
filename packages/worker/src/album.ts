import { archive, touchArchive } from "./albumStorage.js";
import { DOODLE_CELLS, widenDoodle } from "./doodle.js";
import { seatRoles, type SeatPerson } from "./seatAccess.js";
import {
  PHOTO_HEIGHT,
  PHOTO_WIDTH,
  type AlbumItem,
  type AlbumPage,
  type Doodle,
  type RoomPhoto,
  type RoomView,
} from "./types.js";

const PIXELS = PHOTO_HEIGHT * PHOTO_WIDTH;
const PAGE_SIZE = 12;
export type StoredItem = { id: string; at: number } & (
  { kind: "drawing"; cells: string } | { kind: "photo"; photo: RoomPhoto }
);
type Pinned = Doodle & { id: string };
type Frame = Pick<RoomView, "picture" | "doodle" | "framed" | "albumRevision">;

export function isRoomPhoto(value: unknown): value is RoomPhoto {
  if (!value || typeof value !== "object") return false;
  const { pose, palette, pixels } = value as Partial<RoomPhoto>;
  if (
    typeof pose !== "string" ||
    !/^[a-zA-Z0-9_-]{1,32}$/.test(pose) ||
    typeof palette !== "string" ||
    !/^(?:[0-9a-f]{6}){1,256}$/.test(palette) ||
    typeof pixels !== "string" ||
    pixels.length !== (PIXELS * 4) / 3 ||
    !/^[A-Za-z0-9+/]+$/.test(pixels)
  )
    return false;
  const bytes = atob(pixels);
  for (let i = 0; i < bytes.length; i++) if (bytes.charCodeAt(i) >= palette.length / 6) return false;
  return true;
}

const newId = (at: number) => String(at).padStart(16, "0") + ":" + crypto.randomUUID();

export function isAlbumId(value: unknown): value is string {
  return typeof value === "string" && /^\d{16}:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
}

async function store(txn: DurableObjectTransaction, owner: string, item: StoredItem) {
  const prefix = await touchArchive(txn, owner);
  await txn.put(prefix + item.id, item);
}

async function context(txn: DurableObjectTransaction, me: string) {
  const { him, her } = seatRoles((await txn.get<Record<string, SeatPerson>>("people")) ?? {});
  if (!him || (me !== him && me !== her) || (await txn.get("deleted"))) return null;
  const owners = her ? [him, her] : [him];
  const drawing = await txn.get<Doodle & { id?: string }>("doodle");
  let pinned: Pinned | null = null;
  if (drawing && owners.includes(drawing.by)) {
    const { by, at } = drawing;
    const cells = widenDoodle(drawing.cells);
    const id = drawing.id ?? newId(at);
    pinned = { id, by, cells, at };
    // Preserve a pre-album drawing even if the first action after upgrading replaces it.
    if (!drawing.id) {
      await store(txn, by, { kind: "drawing", cells, id, at });
      await txn.put("doodle", pinned);
    }
  }
  return { him, owners, pinned };
}

async function pinPhoto(txn: DurableObjectTransaction, id?: string) {
  await txn.delete("doodle");
  await txn.put("framed", true);
  if (id) await txn.put("photoId", id);
  else await txn.delete("photoId");
}

export function takePhoto(storage: DurableObjectStorage, me: string, photo?: RoomPhoto) {
  return storage.transaction(async (txn) => {
    const room = await context(txn, me);
    if (room?.him !== me || (await txn.get("hideSeek"))) return false;
    if (photo !== undefined) {
      if (!isRoomPhoto(photo)) return false;
      const { pose, palette, pixels } = photo;
      const at = Date.now(),
        id = newId(at);
      await store(txn, me, { id, at, kind: "photo", photo: { pose, palette, pixels } });
      await pinPhoto(txn, id);
    } else await pinPhoto(txn);
    if (room.pinned) await txn.put("undrawn", { by: room.pinned.by, at: Date.now() });
    return true;
  });
}

export function draw(storage: DurableObjectStorage, me: string, cells: string) {
  return storage.transaction(async (txn) => {
    if (cells.length !== DOODLE_CELLS || !/^[0-4]+$/.test(cells) || !(await context(txn, me))) return false;
    if (/[1-4]/.test(cells)) {
      const at = Date.now(),
        id = newId(at);
      await store(txn, me, { id, at, kind: "drawing", cells });
      await txn.put<Pinned>("doodle", { id, by: me, cells, at });
    } else await txn.delete("doodle");
    return true;
  });
}

export async function hang(txn: DurableObjectTransaction, me: string, id: string) {
  const room = await context(txn, me);
  if (!room || !isAlbumId(id)) return false;
  for (const by of room.owners) {
    const saved = await archive(txn, by);
    if (!saved) continue;
    const item = await txn.get<StoredItem>(saved.prefix + id);
    if (!item) continue;
    if (item.kind === "photo") await pinPhoto(txn, id);
    else await txn.put<Pinned>("doodle", { id, by, cells: item.cells, at: item.at });
    return true;
  }
  return false;
}

export function view(storage: DurableObjectStorage, me: string): Promise<Frame> {
  return storage.transaction(async (txn) => {
    const room = await context(txn, me);
    if (!room) return { framed: false, doodle: null, picture: null, albumRevision: null };
    const [his, hers] = await Promise.all(room.owners.map((owner) => archive(txn, owner)));
    const albumRevision = [his?.revision, hers?.revision].filter(Boolean).join(".") || null;
    const framed = (await txn.get<boolean>("framed")) ?? false;
    if (room.pinned) {
      const { id, cells, at, by } = room.pinned;
      const doodle = { cells, at, mine: by === me };
      return { framed, doodle, albumRevision, picture: { kind: "drawing", id, ...doodle } };
    }
    const id = framed && his && (await txn.get<string>("photoId"));
    const item = id && his ? await txn.get<StoredItem>(his.prefix + id) : null;
    const picture = item ? { ...item, mine: room.him === me } : null;
    return { framed, doodle: null, picture, albumRevision };
  });
}

async function read(
  txn: DurableObjectTransaction,
  owners: string[],
  me: string,
  before?: string,
): Promise<AlbumPage> {
  const results: AlbumItem[] = [];
  for (const owner of owners) {
    const saved = await archive(txn, owner);
    if (!saved) continue;
    const { prefix } = saved;
    const entries = await txn.list<StoredItem>({
      prefix,
      end: before ? prefix + before : undefined,
      reverse: true,
      limit: PAGE_SIZE + 1,
    });
    for (const item of entries.values()) results.push({ ...item, mine: me === owner });
  }
  results.sort((a, b) => (a.id < b.id ? 1 : a.id > b.id ? -1 : 0));
  const items = results.slice(0, PAGE_SIZE);
  return { items, next: results.length > PAGE_SIZE ? items.at(-1)!.id : null };
}

export function page(storage: DurableObjectStorage, me: string, before?: string) {
  return storage.transaction(async (txn) => {
    const room = await context(txn, me);
    if (!room || (before !== undefined && !isAlbumId(before))) return null;
    return read(txn, room.owners, me, before);
  });
}

export function all(storage: DurableObjectStorage, me: string) {
  return storage.transaction(async (txn) => {
    const room = await context(txn, me);
    const items: AlbumItem[] = [];
    if (!room) return items;
    let before: string | undefined;
    do {
      const batch = await read(txn, room.owners, me, before);
      items.push(...batch.items);
      before = batch.next ?? undefined;
    } while (before);
    return items;
  });
}
