import type { catPalette } from "./catArt.js";
import type { CatIdle } from "./catIdle.js";
import { EAR, faceShift, GROOM, YAWN } from "./overlays.js";
import type { Paint } from "./roomLighting.js";
import { POSES, type Pose } from "./sprites.js";

type Coat = ReturnType<typeof catPalette>;

function flick(p: Paint, x: number, y: number, tilt: number, pal: Coat) {
  const side = Math.sign(tilt);
  const tip = x + (side === 1 ? EAR.right - 1 : EAR.left);
  const dx = Math.abs(tilt) === 2 ? 1 : 0.5;
  p(tip - 1 + side * dx, y - dx, 2, 1.5, pal.w);
  p(tip - 1.5 + side * dx, y + 1 - dx, 3, 1.5, pal.w);
  p(tip - 0.5 + side * dx, y + 0.5 - dx, 1, 1, pal.f);
  p(tip - 1 + side * dx, y + 1.5 - dx, 2, 1.5, pal.f);
  p(tip - 0.5 + side * dx, y + 2 - dx, 1, 1.5, pal.p);
}

function jaw(p: Paint, x: number, y: number, open: number, pal: Coat) {
  const mid = x + YAWN.x + YAWN.w / 2 - 0.5;
  p(mid - 2, y, 4, 1, pal.b);
  const width = 1 + open;
  p(mid - width / 2 + 0.5, y, width - 1, open + 0.5, pal.w);
  p(mid - width / 2, y + 0.5, width, Math.max(0.5, open - 0.5), pal.w);
  if (open < 1.5) return;
  p(mid - 0.75, y + open - 1, 1.5, 1, "#c6737a");
  p(mid - 0.5, y + open - 1, 1, 0.5, pal.p);
}

function heart(p: Paint, x: number, y: number, age: number, alpha: number) {
  const top = y + 4 - (age - 490) / 190;
  const rose = "rgba(198,85,106," + alpha.toFixed(3) + ")";
  p(x + 0.5, top, 1.5, 0.5, rose);
  p(x + 2.5, top, 1.5, 0.5, rose);
  p(x, top + 0.5, 4.5, 1.5, rose);
  for (let row = 0; row < 4; row++) p(x + 0.5 + row / 2, top + 2 + row / 2, 3.5 - row, 0.5, rose);
  p(x + 0.5, top + 0.5, 1, 0.5, "rgba(255,224,196," + alpha.toFixed(3) + ")");
}

export function paintIdle(p: Paint, pose: Pose, x: number, y: number, pal: Coat, idle: CatIdle) {
  if (!idle) return;
  const sp = POSES[pose];
  const left = x + sp.ox;
  const top = y + sp.oy;
  const face = top + faceShift(pose);
  if (idle.ear) flick(p, left, top, idle.ear, pal);
  if (idle.jaw) jaw(p, left, face + YAWN.y, idle.jaw, pal);
  if (idle.heart) heart(p, x - 12.5, top, idle.age, idle.heart);
  if (idle.action === "groom") {
    const lift = Math.min(1, idle.age / 300, (1900 - idle.age) / 300);
    const px = left + GROOM.pawX + 2 * (1 - lift);
    const py = face + GROOM.pawY + 4 * (1 - lift);
    p(px - 0.5, py, 3, 3.5, pal.w);
    p(px, py - 0.5, 2, 1, pal.w);
    p(px, py, 2, 3, pal.f);
    p(px, py, 2, 1.5, pal.b);
    p(px + 0.5, py, 0.5, 0.5, pal.d);
    if (lift === 1 && idle.age % 440 < 220) p(left + GROOM.tongueX, face + GROOM.tongueY, 1.5, 1, pal.p);
  }
  if (idle.paw) {
    const pawX = x - 5 - idle.paw * 1.5;
    p(pawX, y - 3 - idle.paw, 4.5, 2.5, pal.w);
    p(pawX - 0.5, y - 2.5 - idle.paw, 1.5, 1.5, pal.w);
    p(pawX, y - 2.5 - idle.paw, 4, 1.5, pal.f);
    p(pawX, y - 2.5 - idle.paw, 1.5, 1.5, pal.b);
    p(pawX + 0.5, y - 2 - idle.paw, 0.5, 1, pal.d);
  }
}
