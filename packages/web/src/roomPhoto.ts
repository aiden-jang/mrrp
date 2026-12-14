import { PHOTO_HEIGHT, PHOTO_WIDTH, type RoomPhoto } from "./types.js";

function nearest(palette: number[], rgb: number) {
  let best = 0,
    distance = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const c = palette[i];
    const dr = (c >> 16) - (rgb >> 16);
    const dg = ((c >> 8) & 255) - ((rgb >> 8) & 255);
    const db = (c & 255) - (rgb & 255);
    const d = dr * dr + dg * dg + db * db;
    if (d < distance) {
      distance = d;
      best = i;
    }
  }
  return best;
}

export function encodeRoomPhoto(data: Uint8ClampedArray, pose: string): RoomPhoto {
  const palette: number[] = [];
  const colors = new Map<number, number>();
  let pixels = "";
  for (let i = 0; i < data.length; i += 4) {
    const rgb = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    let index = colors.get(rgb);
    if (index === undefined) {
      index = palette.length < 256 ? palette.push(rgb) - 1 : nearest(palette, rgb);
      colors.set(rgb, index);
    }
    pixels += String.fromCharCode(index);
  }
  return {
    pose,
    palette: palette.map((c) => c.toString(16).padStart(6, "0")).join(""),
    pixels: btoa(pixels),
  };
}

export function capturePortrait(source: HTMLCanvasElement): RoomPhoto | null {
  const { catX, catY, catPose } = source.dataset;
  const x = Number(catX),
    y = Number(catY);
  if (!catPose || !Number.isFinite(x) || !Number.isFinite(y) || !source.height || !source.width) return null;
  const photo = document.createElement("canvas");
  photo.width = PHOTO_WIDTH;
  photo.height = PHOTO_HEIGHT;
  const ctx = photo.getContext("2d");
  if (!ctx) return null;
  const scale = source.height / 80;
  const width = Math.round(45 * scale),
    height = Math.round(27 * scale);
  const left = Math.max(0, Math.min(source.width - width, Math.round(x * scale - width / 2)));
  const top = Math.max(0, Math.min(source.height - height, Math.round((y - 23) * scale)));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, left, top, width, height, 0, 0, PHOTO_WIDTH, PHOTO_HEIGHT);
  return encodeRoomPhoto(ctx.getImageData(0, 0, PHOTO_WIDTH, PHOTO_HEIGHT).data, catPose);
}
