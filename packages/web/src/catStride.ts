import { CAT_HEAD, type catPalette, paintRoundEye } from "./catArt.js";
import { STRIDE, type createWalk } from "./catMovement.js";
import { DOOR_X, mixHex } from "./hours.js";

type Paint = (x: number, y: number, w: number, h: number, c: string) => void;
type Palette = ReturnType<typeof catPalette>;

type Stride = ReturnType<ReturnType<typeof createWalk>>;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
const snap = (n: number) => Math.round(n * 2) / 2;

// Leave the muzzle and cheek marks free to track her gaze.
const headRows = CAT_HEAD.map((row, y) => {
  const cells = y < 14 ? row : row.replaceAll("p", "f").replace(/[nm]/g, "b");
  return Array.from(cells.matchAll(/([a-z])\1*/g), (run) => ({
    x: run.index / 2,
    width: run[0].length / 2,
    role: run[1] as keyof Palette,
  }));
});

// Lower the haunches toward the seated pose as she turns to face us.
const outlines = Array.from({ length: 5 }, (_, extra) => [
  4,
  2.5,
  1.5,
  1,
  0.5,
  0.5,
  ...Array<number>(8 + extra).fill(0),
  0.5,
  0.5,
  1,
  1.5,
  2.5,
  3.5,
  5,
]);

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
    const bob = snap(Math.cos(2 * p) * 0.34 * pace);
    const offset = (walk.x - kx) * facing;
    const middle = -0.75 * facing * (1 - side);
    const profile = side >= 0.5;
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
      for (let row = Math.max(0, y0); row < Math.min(height, y1); row++)
        pixels.fill(color, row * width + Math.max(0, x0), row * width + x1);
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
    // A lifted tail curves forward at the tip. Its root follows the hips,
    // while the tip trails the step and sways more slowly.
    const tail: number[][] = [];
    const door = 1 - smooth(Math.abs(walk.x - DOOR_X * 100) / 5);
    const rest = (1 - smooth(side / 0.65)) * space;
    const sway = Math.sin(t / 450) + 0.55 * Math.cos(p - 0.6) * pace;
    for (let i = 0; i <= 20; i++) {
      const u = i / 20;
      const hook = smooth((u - 0.72) / 0.28);
      const x = -side * (7 + 8 * Math.sin(u * 1.97) - 1.5 * hook + sway * u * u);
      const y = -8.5 - bob * (1 - u) - (2 + 8.5 * side) * smooth(u) + 1.9 * hook;
      const curl = 5 + Math.sin(u * Math.PI) * 5;
      const settledX = (1 - door) * curl - door * (5 + 5 * u);
      const settledY = -4.5 + 4 * smooth(u) - door * (1 + 5 * u);
      tail.push([x + rest * facing * settledX, y + rest * (settledY - y)]);
    }
    chain(tail, 1.5, fur);
    if (tabby) for (const i of [5, 9, 13]) stroke(tail.slice(i, i + 2), 1, dark);
    stroke(tail.slice(-4), 1, cream);

    // The back foot leads the front foot on the same side by a quarter beat.
    // Resolve each planted toe against the unsnapped room position just once.
    function limb(front: boolean, near: boolean) {
      const phase = (step + (front ? 0.75 : 0) + (near ? 0 : 0.5)) % 1;
      const stance = 0.55;
      const swing = clamp((phase - stance) / (1 - stance));
      const reach = STRIDE * (phase < stance ? stance / 2 - phase : stance * (smooth(swing) - 0.5));
      const air = Math.sin(Math.PI * swing) * pace * (0.45 + 0.55 * side);
      const spread = (near ? -1 : 1) * (front ? 2.5 : 3.5);
      const joint = middle + spread * (1 - side) + (front ? 4.5 : -5) * side;
      const toe = snap(joint + (reach + (front ? 0.5 : 0)) * side + offset);
      const ground = snap(-(near ? 0 : 0.5) * side - (front ? 0 : 3) * (1 - side) - air * 1.8);
      const knee =
        joint + (front ? spread * 0.25 * (1 - side) : 0) + side * ((front ? -0.5 : 1) + reach * 0.32);
      const heel = toe - side * (front ? 0.5 + air : 1.25);
      const points = [
        [joint + (front ? spread * 0.6 * (1 - side) : 0), -8 - bob],
        [knee, -5 - bob - air * 0.5],
        [heel, ground - 2.5],
        [toe, ground - 1.5],
      ];
      const shaded = !near && profile;
      const color = shaded ? dark : fur;
      chain(points, 1.5, color);
      if (!shaded) {
        stroke(points.slice(0, 2), front ? 1.5 : 2, fur);
        if (!front && tabby && profile) {
          put(joint - 3, -9 - bob, 2, 0.5, dark);
          put(joint - 3.5, -8.5 - bob, 2, 0.5, dark);
          put(joint - 3, -7 - bob, 1.5, 0.5, dark);
        }
      }
      put(toe - 1.5, ground - 2.5, 3, 2.5, outline);
      put(toe - 2, ground - 2, 4, 1.5, outline);
      put(toe - 1.5, ground - 2, 3, 1.5, shaded ? pawShade : cream);
      put(toe - 1, ground - 2.5, 2, 0.5, color);
      put(toe + 0.5, ground - 1, 0.5, 0.5, shaded ? dark : pawShade);
    }
    limb(false, false);
    if (profile) limb(true, false);
    else limb(false, true);

    // Round the haunches and tuck the white bib under the chin.
    const rump = 7 + 2.5 * side;
    const chest = 7 + side;
    const inset = outlines[Math.round(4 * (1 - side))]!;
    inset.forEach((edge, i) => {
      const l = snap(middle - rump + edge),
        r = snap(middle + chest - edge);
      const y = -13.5 + i / 2 - bob;
      put(l, y, r - l, 0.5, outline);
      if (!i || i === inset.length - 1) return;
      const trim = Math.max(0.5, inset[i - 1]! - edge, inset[i + 1]! - edge);
      const a = l + trim,
        b = r - trim;
      put(a, y, b - a, 0.5, i < 3 ? light : i >= inset.length - 4 ? dark : fur);
      if (i >= 10) {
        const bib = (1 - side) * (3 - smooth((i - 10) / 10) * 2.5);
        const left = Math.max(a, snap(middle + (1.5 - smooth((i - 10) / 7) * 5) * side - bib));
        const right = Math.min(b, snap(middle + bib + 8 * side));
        if (right > left) put(left, y, right - left, 0.5, i === inset.length - 2 ? pawShade : cream);
      }
    });
    if (tabby && !profile) {
      for (const x of [-6, 4]) {
        put(middle + x, -7 - bob, 2, 1, dark);
        put(middle + x, -5.5 - bob, 1.5, 0.5, dark);
      }
    }
    if (tabby && profile) {
      for (const [x, length] of [
        [-6, 2],
        [-3.5, 3],
        [-1, 2],
      ]) {
        put(x * side, -13 - bob, 1.5, length, dark);
        put(x * side + 0.5, -13 - bob + length, 0.5, 0.5, dark);
      }
    }
    if (profile) limb(false, true);
    else limb(true, false);
    limb(true, true);

    // Reuse her seated ears, crown and cheek silhouette through the turn.
    // The muzzle and eyes lead the head a little as she looks ahead.
    const nose = snap(offset + middle + 7.25 * side - 0.25);
    const left = nose - 8 - snap(1.5 * side);
    const cy =
      -19 + snap(side * (0.75 - 0.2 * Math.cos(2 * p - 0.8) * pace) - lift * 0.5 + 1.5 * door * (1 - side));
    for (const [row, runs] of headRows.entries()) {
      for (const run of runs) {
        put(left + run.x, cy + row / 2, run.width, 0.5, pal[run.role]);
      }
    }
    if (style.band) {
      put(left + 3, cy + 10.5, 10 - snap(5 * side), 1, style.band);
      put(left + 7, cy + 11.5, 1, 1, style.tag);
    }
    for (const sign of [-1, 1]) {
      const eye = nose + (sign === 1 ? 1.5 - snap(0.5 * side) : -4.5);
      const gaze = style.crossed ? -sign : Math.round(side);
      put(eye + (sign === 1 ? 2.5 : -1.5), cy + 7, 1.5, 1, pal.p);
      paintRoundEye(put, eye, cy + 4.5, pal, awake, gaze);
    }
    put(nose - 0.5, cy + 8, 1.5, 0.5, pal.n);
    put(nose, cy + 8.5, 0.5, 0.5, outline);
    put(nose - 1, cy + 9, 1, 0.5, outline);
    put(nose + 0.5, cy + 9, 1, 0.5, outline);

    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    for (let row = 0; row < height; row++) {
      const index = row * width;
      const y = base + (row - groundRow) / 2;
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
    return { x0, y0, x1, y1, noseX: kx + facing * (nose + 0.25), noseY: base + cy + 8.25 };
  };
}
