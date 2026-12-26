import { CAT_HEAD, paintRoundEye, type catPalette } from "./catArt.js";
import { catTouchBounds } from "./catComfort.js";
import { half, ramp, type CatMoment } from "./catMoments.js";
import { COLLAR, eyeHighlights } from "./overlays.js";
import { roomArt } from "./roomArt.js";
import type { Paint } from "./roomLighting.js";
import { POSES } from "./sprites.js";

type Coat = ReturnType<typeof catPalette>;
interface Style {
  band: string | null;
  tag: string;
  rim: string | null;
  left: boolean;
  tabby: boolean;
}

function body(p: Paint, m: CatMoment, x: number, y: number, coat: Coat, style: Style) {
  const { pose, paw, shoulder = 0, hip = 0, square = 0 } = m;
  const sprite = POSES[pose];
  const left = x + sprite.ox;
  const top = y + sprite.oy + CAT_HEAD.length / 2;
  const rows = roomArt(sprite).rows;
  const loaf = pose === "loaf";

  // Pin the paw rows to the rug. Only the back and the shoulder above them shift.
  for (let j = 0; j < 16; j++) {
    const row = rows[j + CAT_HEAD.length]!;
    const edge = style.left ? row.search(/[^.]/) : row.search(/[^.]\.*$/);
    const back = half(hip * (1 - ramp(j, 3, 10)) - shoulder * (1 - ramp(j, 1, 11)));
    for (let i = 0; i < row.length; i++) {
      let key = row[i]!;
      if (key === ".") continue;
      const side = i < 16 ? -1 : 1;
      let dx = back;
      if (loaf && j >= 10 && j <= 13 && i >= 7 && i <= 26 && m.tuck) {
        const tucked = m.tuck[side === -1 ? 0 : 1];
        if (tucked > 0) {
          // The white toes slip under the chest, leaving its shadow visible.
          const source = j - Math.round(4 * tucked);
          key = source < 10 ? (j === 13 ? "d" : "f") : rows[source + CAT_HEAD.length]![i]!;
        }
      } else if (!loaf && j >= 11 && i >= 7 && i <= 25) {
        if (paw?.side === side) {
          if (j === 15) continue;
          key = j === 14 ? "w" : j === 13 ? "d" : "f";
        } else if (square) {
          dx = half(side * square);
          if (i === 16 && j < 15) p(left + 7, top + j / 2, 2.5, 0.5, j === 14 ? coat.w : coat.d);
        }
      }
      const color = i === edge && style.rim ? style.rim : coat[key as keyof Coat];
      p(left + i / 2 + dx, top + j / 2, 0.5, 0.5, color);
    }
  }
  // Keep the neck connected when the chin lifts to meet the hand.
  const neck = left + 8 + half(m.dx / 2);
  p(neck - 4, top - 2, 8, 2, coat.w);
  p(neck - 3.5, top - 2, 7, 2.5, coat.f);
  p(neck - 2, top - 2, 4, 3, coat.b);
}

function gesturePaw(p: Paint, x: number, y: number, paw: NonNullable<CatMoment["paw"]>, c: Coat) {
  const px = x + half(paw.x);
  const py = y + half(paw.y);
  const elbowX = x - 0.5 + paw.side * 3.5;
  const elbowY = y - 4;
  // Join the visible paw to the near shoulder, also at the top of a nose wipe.
  for (const border of [true, false]) {
    const r = border ? 1.5 : 1;
    for (let i = 0; i <= 16; i++) {
      const a = i / 16;
      const jointX = half(elbowX + (px - elbowX) * a + Math.sin(Math.PI * a) * paw.side);
      const jointY = half(elbowY + (py - elbowY) * a);
      p(jointX - r, jointY - r, 2 * r, 2 * r, border ? c.w : c.f);
    }
  }
  p(px - 2, py - 1, 4, 2, c.w);
  p(px - 1.5, py - 1.5, 3, 3, c.w);
  p(px - 1.5, py - 0.5, 3, 1, c.b);
  p(px - 1, py - 1, 2, 2, c.b);
  for (const dx of [-1, 0.5]) p(px + dx, py, 0.5, 0.5, c.d);
}

function face(p: Paint, m: CatMoment, x: number, y: number, coat: Coat, style: Style) {
  const sprite = POSES[m.pose];
  const left = x + sprite.ox + m.dx;
  const top = y + sprite.oy + m.dy;
  const rise = (col: number) => half((m.tilt * (col - 16)) / 16);

  for (const [j, row] of CAT_HEAD.entries()) {
    const edge = style.left ? row.search(/[^.]/) : row.search(/[^.]\.*$/);
    for (let i = 0; i < row.length; i++) {
      const key = row[i]!;
      if (key === ".") continue;
      const ear = Math.sign(i - 16) === m.ear && j < 5 ? half(m.ear * (1 - j / 5)) : 0;
      const color = i === edge && style.rim ? style.rim : coat[key as keyof Coat];
      p(left + i / 2 + ear, top + j / 2 + rise(i), 0.5, 0.5, color);
    }
  }
  const spot = eyeHighlights(m.pose);
  for (const col of [spot.l, spot.r]) {
    const eyeX = x + col + m.dx - 1.5;
    const eyeY = top + spot.row - 1.5 + rise((col - sprite.ox) * 2) + (m.gazeY ?? 0);
    paintRoundEye(p, eyeX, eyeY, coat, !m.closed, m.gaze);
    if (m.shine && !m.closed) {
      p(eyeX + 0.5, eyeY + 1, 1, 1, "#ffd391");
      p(eyeX + 2, eyeY + 1.5, 1, 1, "#b7e8ff");
    }
  }
  if (m.fan) {
    const side = Math.sign(m.fan);
    for (const row of [-1, 0, 1]) {
      const whiskerX = left + 8 + side * 7;
      const whiskerY = top + 8 + row * 0.5 + rise(16 + side * 14);
      for (let i = 0; i < Math.round(9 * Math.abs(m.fan)); i++) {
        p(whiskerX + (i * side) / 2, whiskerY + half((i * row) / 7), 0.5, 0.5, coat.w);
      }
    }
  }
}

function tailWrap(p: Paint, x: number, y: number, wrap: number, c: Coat, tabby: boolean) {
  const tip = x + 8 - half(12 * wrap);
  p(tip, y - 1, x + 9 - tip, 2.5, c.w);
  p(tip - 0.5, y - 0.5, 1, 1.5, c.w);
  p(tip + 0.5, y - 0.5, x + 8.5 - tip, 1.5, c.f);
  p(tip, y, 2.5, 0.5, c.b);
  p(tip + 0.5, y - 0.5, 1.5, 1.5, c.b);
  if (tabby) for (let i = tip + 3; i < x + 8; i += 3) p(i, y - 0.5, 1, 1, c.d);
}

export function paintCatMoment(p: Paint, m: CatMoment, x: number, y: number, coat: Coat, style: Style) {
  const box = catTouchBounds(m.pose, x, y);
  box.noseX += m.dx;
  box.noseY += m.dy;
  box.x0 += Math.min(0, m.dx);
  box.x1 += Math.max(0, m.dx);
  box.y0 += m.dy - Math.abs(m.tilt);
  body(p, m, x, y, coat, style);
  face(p, m, x, y, coat, style);
  if (style.band) {
    const c = COLLAR[m.pose];
    const dx = x + half(m.dx / 2);
    const dy = y + c.dy + m.dy;
    p(dx + c.dx, dy, c.w, 1, style.band);
    p(dx + c.tag, dy, 1, 1, style.tag);
  }
  if (m.wrap) tailWrap(p, x, y, m.wrap, coat, style.tabby);
  if (m.paw) gesturePaw(p, x, y, m.paw, coat);
  if (m.petal) {
    const { age, color } = m.petal;
    const fly = Math.max(0, age / 900);
    const px = box.noseX + half(fly * 11);
    const py = half(box.noseY + 13 * fly * fly - Math.sin(fly * Math.PI) * 5);
    p(px, py + 0.5, 2, 1, "#905453");
    p(px, py, 2, 1, color);
    p(px + 1, py - 0.5, 1, 0.5, "#fff1da");
  }
  return box;
}
