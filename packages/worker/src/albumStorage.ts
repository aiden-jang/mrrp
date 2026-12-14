type Storage = Pick<DurableObjectTransaction, "get" | "put" | "list" | "delete">;
type Archive = { prefix: string; revision: string };
const key = (owner: string) => `albumOwner:${owner}`;

export function archive(storage: Storage, owner: string) {
  return storage.get<Archive>(key(owner));
}

export async function touchArchive(storage: Storage, owner: string) {
  const saved = await archive(storage, owner);
  const prefix = saved?.prefix ?? `album:${crypto.randomUUID()}:`;
  await storage.put<Archive>(key(owner), { prefix, revision: crypto.randomUUID() });
  return prefix;
}

export async function eraseAlbum(storage: Storage, owner: string) {
  const saved = await archive(storage, owner);
  if (!saved) return;
  for (;;) {
    const entries = await storage.list({ prefix: saved.prefix, limit: 100 });
    if (!entries.size) break;
    await storage.delete([...entries.keys()]);
  }
  await storage.delete(key(owner));
}

export async function transferAlbum(storage: Storage, from: string, to: string) {
  const saved = await archive(storage, from);
  if (saved) {
    await storage.put(key(to), saved);
    await storage.delete(key(from));
  }
}
