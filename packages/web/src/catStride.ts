import type { catPalette } from "./catArt.js";
import type { createWalk } from "./catMovement.js";
import { mixHex } from "./hours.js";

type Paint = (x: number, y: number, w: number, h: number, c: string) => void;
type Palette = ReturnType<typeof catPalette>;

type Stride = ReturnType<ReturnType<typeof createWalk>>;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
const snap = (n: number) => Math.round(n * 2) / 2;

// Compose the coat on a half-cell grid. Its silhouette supplies the rim, touch bounds and visible pixels.
const width = 80,
  height = 48,
  center = 40,
  groundRow = 46;
export function createStridePainter() {
  const pixels = new Array<string>(width * height);
  return function paintStride(
    rect: Paint,
    kx: number,
    base: number,
    pal: Palette,
    walk: Stride,
    style: {
      t: number;
      awake: boolean;
      tabby: boolean;
      clearance: number;
      band: string | null;
      tag: string;
      rim: string | null;
      left: boolean;
      crossed: boolean;
    },
  ) {
    const { t, awake, tabby } = style;
    const { yaw, step, lift } = walk;
    const facing = yaw < 0 ? -1 : 1;
    // At a wall she angles toward the viewer before the tail would cross the edge.
    const space = clamp((style.clearance - 8) / 12);
    const side = Math.min(Math.abs(yaw), space);
    const pace = walk.pace * space;
    const p = step * 2 * Math.PI;
    const floor = base + 0.5;
    const bob = snap((0.1 + Math.cos(2 * p) * 0.55) * pace);
    const fur = pal.f,
      dark = pal.d,
      outline = pal.w,
      cream = pal.b;
    const light = mixHex(fur, cream, 0.32);
    const pawShade = mixHex(cream, dark, 0.42);
    pixels.fill("");
    const put = (x: number, y: number, w: number, h: number, color: string) => {
      const x0 = center + Math.round(2 * x);
      const x1 = Math.min(width, x0 + Math.round(w * 2));
      const y0 = groundRow + Math.round(2 * y),
        y1 = y0 + Math.round(2 * h);
      for (let row = y0; row < y1; row++) pixels.fill(color, row * width + Math.max(0, x0), row * width + x1);
    };
    // Paint the silhouette of each joint chain first, then its coat.
    const stroke = (points: number[][], r: number, c: string) => {
      for (let i = 1; i < points.length; i++) {
        const [x, y] = points[i - 1]!,
          [xx, yy] = points[i]!;
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(xx - x), Math.abs(yy - y)) * 2));
        for (let a = 0; a <= n; a++) {
          const cx = x + ((xx - x) * a) / n,
            cy = y + ((yy - y) * a) / n;
          put(cx - r + 0.5, cy - r, 2 * r - 1, 2 * r, c);
          put(cx - r, cy - r + 0.5, 2 * r, 2 * r - 1, c);
        }
      }
    };
    const chain = (points: number[][], radius: number, color: string) => {
      stroke(points, radius, outline);
      stroke(points, radius - 0.5, color);
    };
    const tail: number[][] = [];
    const sway = 1.25 * Math.sin(t / 430) + Math.cos(p) * pace * 0.7;
    for (let i = 0; i <= 18; i++) {
      const u = i / 18;
      const x =
        -side * (8 + 8 * Math.sin(u * 2.09) + sway * u) - Math.cos(t / 500) * (1 - side) * u * 3 * facing;
      const y =
        -9.5 -
        bob -
        (2.5 + 7 * side) * smooth(u) +
        2.1 * Math.sin(u * Math.PI) +
        smooth((u - 0.73) / 0.27) * 1.35;
      tail.push([x, y]);
    }
    chain(tail, 1.5, fur);
    if (tabby) for (const i of [5, 9, 13]) stroke(tail.slice(i, i + 2), 1, dark);
    stroke(tail.slice(-4), 1, cream);

    // Each foot travels backwards at the room speed until toe-off, then swings clear.
    const shoulder = (front: boolean, near: boolean) =>
      ((front ? 5.5 : -6) + (near ? -0.5 : 1)) * side + (near ? -1 : 1) * (front ? 3.5 : 5) * (1 - side);
    function limb(front: boolean, near: boolean) {
      const phase = (step + (front ? 0.75 : 0) + (near ? 0 : 0.5)) % 1;
      const r = clamp((phase - 0.57) / 0.43);
      const air = Math.sin(Math.PI * r) * pace;
      const travel = pace * (phase < 0.57 ? (0.285 - phase) * 12 : (smooth(r) - 0.5) * 6.84);
      const joint = shoulder(front, near);
      const ankle = joint + travel + (front ? 0.4 : -0.5) * side;
      const ground = snap((near ? 0 : -1) * side - (front ? 0 : 1) * (1 - side) - air * 2.35);
      const knee = joint + travel * 0.28 + (front ? -1.4 : 1.4) * side;
      const heel = ankle + (front ? -0.25 : -1.05) * side;
      const color = near || side < 0.25 ? fur : dark;
      const points = [
        [joint, -8.5 - bob],
        [knee, -5.5 - bob - air * 0.6],
        [heel, ground - 2.6],
        [ankle, ground - 1.5],
      ];
      chain(points, 1.85, color);
      if (near) stroke(points.slice(0, 2), 1.5, fur);
      put(ankle - 1.5, ground - 2.5, 3.5, 2.5, outline);
      put(ankle - 2, ground - 2, 4.5, 1.5, outline);
      put(ankle - 1.5, ground - 2, 3.5, 1.5, near || side < 0.25 ? cream : pawShade);
      put(ankle + 1, ground - 1, 0.5, 0.5, near ? pawShade : dark);
      if (air > 0.7) put(ankle - 0.5, ground - 1, 1, 0.5, pal.p);
    }
    limb(true, false);
    limb(false, false);
    const rump = 6 + 4.5 * side;
    const chest = 6 + 1.5 * side;
    const rows = [
      [4, 6],
      [2.5, 3],
      [1.5, 1.5],
      [1, 1],
      [0.5, 0.5],
      [0, 0.5],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [0.5, 0],
      [0.5, 0],
      [1, 0.5],
      [1, 1],
      [2, 1.5],
      [3, 2],
      [4.5, 3.5],
    ];
    const span = (i: number) => [-snap(rump - rows[i]![0]), snap(chest - rows[i]![1])];
    rows.forEach((_, i) => {
      const [l, r] = span(i);
      const y = -14.5 + i / 2 - bob;
      if (r <= l) return;
      put(l, y, r - l, 0.5, outline);
      if (!i || i === rows.length - 1) return;
      const a = Math.max(l + 0.5, span(i - 1)[0], span(i + 1)[0]);
      const b = Math.min(r - 0.5, span(i - 1)[1], span(i + 1)[1]);
      if (b <= a) return;
      put(a, y, b - a, 0.5, i < 3 ? light : i > 16 ? dark : fur);
      if (i >= 13) {
        const edge = Math.max(a, -5 * side + 1);
        if (b > edge) put(edge, y, b - edge, 0.5, i === 19 ? pawShade : cream);
      }
    });
    if (tabby && side > 0.5) {
      for (const [x, length] of [
        [-7, 2.5],
        [-4.5, 3.5],
        [-2, 2.5],
      ]) {
        put(x * side, -13.5 - bob, 1.5, length, dark);
        put(x * side + 0.5, -13.5 - bob + length, 1, 0.5, dark);
      }
    }
    // The paws on the near side cover the belly outline, but their shoulders blend into it.
    limb(false, true);
    limb(true, true);
    for (const x of [shoulder(false, true), shoulder(true, true)]) {
      put(x - 1.5, -10 - bob, 3, 3, fur);
    }

    // Near ear, crown, far ear and muzzle are separately stepped for the three-quarter view.
    const cx = snap(6.5 * side),
      cy = -19.5 - snap(lift + bob * 0.5 + pace * 0.4 * Math.sin(2 * p + 0.6));
    const head = (x: number, y: number, w: number, h: number, c: string) => put(cx + x, cy + y, w, h, c);
    const ear = (x: number, far: boolean) => {
      const dy = far ? snap(side * 0.5) : snap(lift * 0.3);
      const bounds = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
      bounds.forEach((width, i) => {
        const left = far ? x - width : x;
        head(left, dy + i * 0.5, width, 0.5, outline);
        if (i > 0) head(left + 0.5, dy + i * 0.5, width - 1, 0.5, far ? dark : fur);
        if (i > 2 && i < 8) head(left + 1, dy + i * 0.5, width - 2, 0.5, pal.p);
      });
    };
    ear(-6.5, false);
    ear(6.5 - side, true);
    const widths = [5, 6.5, 7, 7, 7.5, 7.5, 7.5, 7.5, 7.5, 7.5, 7.5, 7, 7, 6.5, 6, 5, 3.5];
    widths.forEach((r, i) => {
      const y = 3.5 + i * 0.5;
      head(-r, y, r * 2, 0.5, outline);
      if (i === widths.length - 1) return;
      const inner = Math.min(r - 0.5, widths[i + 1]!);
      if (i === 0) {
        head(-5, y, 2, 0.5, fur);
        head(3, y, 2, 0.5, fur);
        return;
      }
      head(-inner, y, inner * 2, 0.5, fur);
      if (i >= 9) {
        const start = Math.max(-inner, -5.5 + side + Math.abs(i - 11) * 0.5);
        const end = Math.min(inner, 5.5 + side - Math.abs(i - 11) * 0.5);
        head(start, y, end - start, 0.5, cream);
      }
    });
    if (style.band) {
      head(-5, 11.5, 5.5, 1, style.band);
      head(-1.5, 12, 1, 1, style.tag);
    }
    const nose = snap(side * 1.5);
    if (tabby) for (const dx of [-2.5, 0, 2.5]) head(nose + dx - 0.5, 4, 1, dx === 0 ? 2 : 1.5, dark);
    for (const x of [-6.5, 5.5]) head(x, 7.5, 1.5, 0.5, dark);
    for (const sign of [-1, 1]) {
      const ex = snap(nose + (sign === 1 ? 3.4 - side * 0.5 : -3.5)),
        ey = 6;
      if (!awake) {
        head(ex - 1, ey + 1, 2, 0.5, outline);
        head(ex - 1.5, ey + 1.5, 0.5, 0.5, outline);
        head(ex + 1, ey + 1.5, 0.5, 0.5, outline);
      } else {
        head(ex - 1, ey, 2, 3, outline);
        head(ex - 1.5, ey + 0.5, 3, 2, outline);
        head(ex - 1, ey + 0.5, 2, 2, pal.e);
        head(ex - 0.5 + (style.crossed ? -sign * 0.5 : snap(side * 0.5)), ey, 1.5, 2.5, outline);
        head(ex - 0.5, ey + 0.5, 1, 0.5, "#fffbf3");
        head(ex - 0.5, ey + 1, 0.5, 0.5, "#fffbf3");
      }
      head(ex - 1, ey + 3, 1.5, 0.5, pal.p);
    }
    head(nose - 0.5, 8.5, 1.5, 0.5, pal.n);
    head(nose, 9, 0.5, 0.5, outline);
    head(nose - 0.5, 9.5, 1.5, 0.5, outline);

    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    for (let row = 0; row < height; row++) {
      const index = row * width;
      const y = floor + (row - groundRow) / 2;
      let left = width,
        right = 0;
      for (let col = 0; col < width;) {
        const color = pixels[index + col]!;
        let end = col + 1;
        while (end < width && pixels[index + end] === color) end++;
        if (color) {
          rect(kx + (facing === 1 ? col - center : center - end) / 2, y, (end - col) / 2, 0.5, color);
          left = Math.min(left, col);
          right = end;
        }
        col = end;
      }
      if (right === 0) continue;
      const start = kx + (facing === 1 ? left - center : center - right) / 2;
      const finish = start + (right - left) / 2;
      x0 = Math.min(x0, start);
      x1 = Math.max(x1, finish);
      y0 = Math.min(y0, y);
      y1 = y + 0.5;
      if (style.rim) rect(style.left ? start : finish - 0.5, y, 0.5, 0.5, style.rim);
    }
    return { x0, y0, x1, y1, noseX: kx + facing * (cx + nose + 0.25), noseY: floor + cy + 8.75 };
  };
}
