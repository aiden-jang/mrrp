import { DOODLE_H, DOODLE_INK, DOODLE_W, widen } from "./doodle.js";
import { FRAME_HOLE } from "./sprites.js";
import { PHOTO_HEIGHT, PHOTO_WIDTH, type AlbumItem, type RoomPhoto } from "./types.js";

const frames = new WeakMap<RoomPhoto, string[]>();

function unpack(photo: RoomPhoto) {
  const palette = photo.palette.match(/.{6}/g)!.map((hex) => "#" + hex);
  const pixels = atob(photo.pixels);
  return (index: number) => palette[pixels.charCodeAt(index)]!;
}

// The frame has half-cell detail. Sample once per snapshot, never decode during each animation tick.
function thumbnail(photo: RoomPhoto) {
  const read = unpack(photo);
  const width = FRAME_HOLE.w * 2;
  const height = FRAME_HOLE.h * 2;
  const colors = Array.from({ length: width * height }, (_, i) => {
    const x = Math.floor((((i % width) + 0.5) * PHOTO_WIDTH) / width);
    const y = Math.floor(((Math.floor(i / width) + 0.5) * PHOTO_HEIGHT) / height);
    return read(y * PHOTO_WIDTH + x);
  });
  frames.set(photo, colors);
  return colors;
}

export function paintPhoto(
  px: (x: number, y: number, color: string, size: number) => void,
  frameX: number,
  photo: RoomPhoto,
) {
  const colors = frames.get(photo) ?? thumbnail(photo);
  let i = 0;
  for (let y = 0; y < FRAME_HOLE.h; y += 0.5) {
    for (let x = 0; x < FRAME_HOLE.w; x += 0.5) {
      px(frameX + FRAME_HOLE.x + x, 12 + FRAME_HOLE.y + y, colors[i++]!, 0.5);
    }
  }
}

export function albumImage(item: AlbumItem) {
  const canvas = document.createElement("canvas");
  canvas.width = item.kind === "photo" ? PHOTO_WIDTH : DOODLE_W;
  canvas.height = item.kind === "photo" ? PHOTO_HEIGHT : DOODLE_H;
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const cells = item.kind === "drawing" ? widen(item.cells) : "";
  const read =
    item.kind === "photo" ? unpack(item.photo) : (i: number) => DOODLE_INK[Number(cells[i])] || "#cfe0e4";
  for (let i = 0; i < canvas.width * canvas.height; i++) {
    pen.fillStyle = read(i);
    pen.fillRect(i % canvas.width, Math.floor(i / canvas.width), 1, 1);
  }
  return canvas.toDataURL("image/png");
}
