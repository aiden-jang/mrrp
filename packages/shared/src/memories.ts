export const PHOTO_WIDTH = 75;
export const PHOTO_HEIGHT = 45;

// One palette index per pixel. No arbitrary image formats are sent to the room.
export interface RoomPhoto {
  pose: string;
  palette: string;
  pixels: string;
}

export type AlbumItem = { id: string; at: number; mine: boolean } & (
  { kind: "photo"; photo: RoomPhoto } | { kind: "drawing"; cells: string }
);

export interface AlbumPage {
  items: AlbumItem[];
  next: string | null;
}

export const RUG_MOTIFS = ["moon", "star", "leaf", "paw"] as const;
export type RugMotif = (typeof RUG_MOTIFS)[number];

export interface RugStitches {
  companion: RugMotif | null;
  cat: RugMotif | null;
  pair: string;
  revision: number;
}

export interface MemoryHint {
  ref: string;
  kind: AlbumItem["kind"] | "gift" | "duet";
  at?: number;
}

export type MemoryCommand =
  | { kind: "stitch"; motif: RugMotif | null; pair: string; revision: number }
  | { kind: "display"; id: string; at: number }
  | { kind: "water" }
  | { kind: "duet"; round: string }
  | { kind: "hang"; id: string };
