import type { Paint } from "./roomLighting.js";
import type { PixelArt } from "./pixelArt.js";
import type { Pose } from "./sprites.js";
import type { catPalette } from "./catArt.js";
import { EAR } from "./overlays.js";

type Coat = ReturnType<typeof catPalette>;

export function paintRim(p: Paint, art: PixelArt, x: number, y: number, color: string, left: boolean) {
  const { ox, oy, step, rows } = art;
  for (const [j, row] of rows.entries()) {
    const edge = left ? row.search(/[^.]/) : row.search(/[^.]\.*$/);
    if (edge >= 0) p(x + ox + edge * step, y + oy + j * step, step, step, color);
  }
}

export function listeningEar(p: Paint, x: number, y: number, side: number, coat: Coat) {
  const at = x + (side > 0 ? EAR.right : EAR.left);
  p(at - 0.5, y - 1, 1, 1, coat.w);
  p(at - 1, y - 0.5, 2, 1, coat.w);
  p(at - 0.5, y, 1, 1, coat.f);
  p(at - 0.5, y + 1, 1, 0.5, coat.p);
}

export function boxEntry(age: number, reduced: boolean) {
  if (reduced || age >= 680) return { offset: -4, ears: 0 };
  if (age < 340) return { offset: 0, ears: age < 180 ? 1 : 2 };
  return {
    offset: -Math.round(4 * Math.sin((((age - 340) / 340) * Math.PI) / 2)),
    ears: 0,
  };
}

export function boxEars(p: Paint, x: number, rim: number, ears: number, coat: Coat) {
  for (let i = 0; i < ears; i++) {
    const left = x + (i ? 4 : -7);
    p(left, rim - 2, 3, 2, coat.w);
    p(left + (i ? 1 : 0), rim - 3, 2, 1, coat.w);
    p(left + 0.5, rim - 2, 2, 2, coat.f);
    p(left + 1, rim - 1.5, 1, 1, coat.p);
  }
}

export function curledTail(
  p: Paint,
  pose: Pose,
  x: number,
  y: number,
  curl: number,
  wag: number,
  coat: Coat,
) {
  if (pose !== "sit" && pose !== "loaf" && pose !== "perk") return false;
  const bend = x + (pose === "loaf" ? 12 : 9) + wag / 2;
  const tip = x + 4 - curl;
  // Keep the upper arc behind the haunch and tuck the cream tip under the paws.
  p(x + 4, y - 5, bend - x - 3, 5, coat.w);
  p(bend, y - 4, 2, 3, coat.w);
  p(tip, y - 2, bend - tip + 1, 2.5, coat.w);
  p(tip - 0.5, y - 1.5, 1, 1.5, coat.w);
  p(x + 4, y - 4.5, bend - x - 3.5, 2, coat.f);
  p(bend - 1, y - 3.5, 2.5, 2, coat.f);
  p(tip, y - 1.5, bend - tip + 0.5, 1.5, coat.f);
  p(bend - 0.5, y - 3, 2, 0.5, coat.d);
  p(bend - 1, y - 1.5, 0.5, 1.5, coat.d);
  p(tip, y - 1.5, 2, 1.5, coat.b);
  return true;
}
