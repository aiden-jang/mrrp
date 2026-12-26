import { eraseAlbum, transferAlbum } from "./albumStorage.js";
import type { GiftKeepsake, KeepsakePage } from "./types.js";
import type { KeptGift } from "./gifts.js";

type Storage = Pick<DurableObjectTransaction, "get" | "put" | "list" | "delete">;
export const prefixFor = (owner: string) => `keepsake:${owner}:`;
export const keepsKey = (owner: string) => `roomKeeps:${owner}`;
type GiftRef = Pick<GiftKeepsake, "id" | "at">;
const suffixFor = (item: GiftRef) => `${String(item.at).padStart(16, "0")}:${item.id}`;
export const isKeepsakeCursor = (value: string) => /^\d{16}:[a-z0-9:-]{1,50}$/.test(value);

function publicGift({ id, gift, at, text }: GiftKeepsake): GiftKeepsake {
  return { id, gift, at, text };
}

export async function recordKeepsake(storage: Storage, kept: KeptGift) {
  await storage.put(prefixFor(kept.from) + suffixFor(kept), publicGift(kept));
}

export function latestGift(kept: KeptGift | undefined, owner: string) {
  return kept?.id && kept.from === owner ? publicGift(kept) : null;
}

export async function findGift(storage: Storage, owner: string, ref: GiftRef) {
  const item = await storage.get<GiftKeepsake>(prefixFor(owner) + suffixFor(ref));
  if (item) return publicGift(item);
  const latest = await storage.get<KeptGift>("giftKept");
  if (!latest || latest.from !== owner || latest.id !== ref.id || latest.at !== ref.at) return null;
  await recordKeepsake(storage, latest);
  return publicGift(latest);
}

export async function readKeepsakes(
  storage: Storage,
  owner: string | null,
  before?: string,
): Promise<KeepsakePage> {
  if (!owner) return { items: [], next: null };
  const latest = await storage.get<KeptGift>("giftKept");
  // Older versions retained one verifiable receipt, without a reliable link to its message.
  if (latest?.id && latest.from === owner && !(await storage.get(prefixFor(owner) + suffixFor(latest))))
    await recordKeepsake(storage, latest);
  const prefix = prefixFor(owner);
  const entries = [
    ...(await storage.list<GiftKeepsake>({
      prefix,
      reverse: true,
      limit: 21,
      end: before ? prefix + before : undefined,
    })),
  ];
  const page = entries.slice(0, 20);
  return {
    items: page.map(([, item]) => item),
    next: entries.length > 20 ? page.at(-1)![0].slice(prefix.length) : null,
  };
}

export async function allKeepsakes(storage: Storage, owner: string | null): Promise<GiftKeepsake[]> {
  const items: GiftKeepsake[] = [];
  let before: string | undefined;
  do {
    const page = await readKeepsakes(storage, owner, before);
    items.push(...page.items);
    before = page.next ?? undefined;
  } while (before);
  return items;
}

export async function eraseKeepsakes(storage: Storage, owner: string) {
  await eraseAlbum(storage, owner);
  await storage.delete(keepsKey(owner));
  if ((await storage.get<KeptGift>("giftKept"))?.from === owner) await storage.delete("giftKept");
  const prefix = prefixFor(owner);
  let entries = await storage.list({ prefix, limit: 100 });
  while (entries.size) {
    await storage.delete([...entries.keys()]);
    entries = await storage.list({ prefix, limit: 100 });
  }
}

export async function transferKeepsakes(storage: Storage, from: string, to: string) {
  await transferAlbum(storage, from, to);
  const saved = await storage.get(keepsKey(from));
  if (saved) {
    await storage.put(keepsKey(to), saved);
    await storage.delete(keepsKey(from));
  }
  const prefix = prefixFor(from);
  let entries = await storage.list<GiftKeepsake>({ prefix, limit: 100 });
  while (entries.size) {
    await storage.put(
      Object.fromEntries([...entries].map(([key, item]) => [prefixFor(to) + key.slice(prefix.length), item])),
    );
    await storage.delete([...entries.keys()]);
    entries = await storage.list<GiftKeepsake>({ prefix, limit: 100 });
  }
}

export async function discardLeftKeepsakes(storage: Storage) {
  const kept = await storage.get<{ token: string }>("leftSide");
  if (kept) await eraseKeepsakes(storage, kept.token);
}
