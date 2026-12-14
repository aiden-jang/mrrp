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

export type MemoryCommand =
  | { kind: "display"; id: string; at: number }
  | { kind: "water" }
  | { kind: "duet"; round: string }
  | { kind: "hang"; id: string };
