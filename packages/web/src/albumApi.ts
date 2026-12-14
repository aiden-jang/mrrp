import { myToken } from "./api.js";
import type { AlbumPage } from "./types.js";

export async function fetchAlbum(id: string, before?: string): Promise<AlbumPage> {
  const query = new URLSearchParams({ me: myToken(id) });
  if (before) query.set("before", before);
  const response = await fetch(`/api/room/${id}/album?${query}`, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error("Couldn’t open the album. Try again.");
  return response.json() as Promise<AlbumPage>;
}
