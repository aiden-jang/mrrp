import type { Paint } from "./roomLighting.js";
import type { Season } from "./season.js";

// The window layer is magnified threefold. A petal should still be smaller than an eye.
export function glassSeasons(p: Paint, wx: number, season: Season, time: number, still: boolean) {
  if (season === "winter") {
    for (const x of [wx + 1, wx + 9]) {
      p(x, 13 + 2 / 3, 7, 1 / 3, "#edf0e8");
      p(x + 1, 13.5, 1.5, 1 / 6, "#fbfcff");
      p(x + 6, 13.5, 2 / 3, 1 / 6, "#fbfcff");
    }
    return;
  }
  const spring = season === "spring";
  const summer = season === "summer";
  const stem = spring ? "#ca727e" : summer ? "#477554" : "#ac593d";
  const leaf = spring ? "#ffd4cf" : summer ? "#b7cf75" : "#f6b153";
  const t = still ? 0 : time;
  for (const [i, start] of [6, 37, 13].entries()) {
    const phase = t / 1300 + i * 3;
    const offset = i === 1 ? 5 : i === 0 ? 15 : 25;
    const row = (offset + t / (600 + i * 78)) % 30;
    if (row > 25 || (row > 10 && row < 15)) continue;
    const x = wx + 1 + (start + Math.sin(phase) * 3) / 3;
    const y = 5 + row / 3;
    const left = Math.cos(phase) < 0;
    p(x, y + 1 / 3, 2 / 3, 1 / 3, stem);
    p(x + (left ? 1 / 3 : 0), y, 1 / 3, 1 / 3, leaf);
    p(x + (left ? 0 : 1 / 3), y + 1 / 6, 1 / 3, 1 / 3, leaf);
    if (spring) p(x + 1 / 3, y + 1 / 3, 1 / 3, 1 / 3, "#efa8aa");
  }
}

export function contactShadow(p: Paint, x: number, floor: number, width: number, lift: number, cast: number) {
  const contact = Math.max(0, 1 - Math.max(0, lift) / 3);
  const span = Math.max(5, Math.round(width / 2) - 1);
  const shade = (alpha: number) => "rgba(67,38,39," + alpha.toFixed(3) + ")";
  const length = span + 1 - Math.round(contact);
  p(x - length + cast / 2, floor, length * 2, 1.5, shade(0.11));
  p(x - length + 2 + cast, floor + 1.5, length * 2 - 4, 0.5, shade(0.07));
  p(x - length + 4 + cast, floor + 2, length * 2 - 8, 0.5, shade(0.04));
  if (!contact) return;
  p(x - span + 1, floor - 1, span * 2 - 2, 2, shade(0.15 * contact));
  p(x - span + 2, floor - 0.5, span * 2 - 4, 1, shade(0.21 * contact));
}

// Lift two flecks from the rug in the wake of a moving paw.
export function pawDust(p: Paint, x: number, y: number, age: number, sun: number) {
  if (age < 0 || age >= 850 || sun < 0.15 || x < 33 || x > 77) return;
  const phase = age / 850;
  const alpha = Math.sin(Math.PI * phase) * sun;
  for (const side of [-1, 1]) {
    p(
      x + side * (2 + phase * 3),
      y - phase * (side < 0 ? 4 : 6),
      0.5,
      0.5,
      "rgba(255,241,185," + alpha.toFixed(3) + ")",
    );
  }
}

export function parcel(p: Paint, x: number, y: number) {
  const seam = "#ac7046";
  const tape = "#f6d492";
  const ink = "#895538";
  p(x + 1, y, 26, 0.5, "#f5cc85");
  p(x + 1, y + 6.5, 26, 0.5, seam);
  p(x + 1, y + 0.5, 0.5, 6, "#e7bb7c");
  p(x + 25, y + 0.5, 2, 6, "#c08a56");
  p(x + 24.5, y + 0.5, 0.5, 6, seam);
  p(x + 10, y, 4, 3.5, tape);
  p(x + 10.5, y + 3.5, 1, 0.5, tape);
  p(x + 12.5, y + 3.5, 1, 0.5, tape);
  p(x + 12, y + 4, 0.5, 2.5, seam);
  p(x + 3, y + 4, 3, 0.5, seam);
  p(x + 3, y + 5, 4.5, 0.5, seam);
  p(x + 17, y + 1.5, 6, 4.5, "#f7dfb4");
  p(x + 19, y + 3.5, 2, 1.5, ink);
  p(x + 18.5, y + 4, 3, 1, ink);
  for (const dx of [18, 19, 20, 21]) p(x + dx, y + (dx === 18 || dx === 21 ? 3 : 2), 0.5, 1, ink);
}

export function yarnBall(p: Paint, x: number, y: number, side: number) {
  const edge = "#8e5366",
    rose = "#d78aa0",
    gleam = "#ffccba";
  p(x - 2, y + 2.5, 5, 0.5, "#482a343d");
  p(x - 2.5, y - 1.5, 5, 3, edge);
  p(x - 2, y - 2, 4, 4, edge);
  p(x - 1.5, y - 2.5, 3, 5, edge);
  p(x - 2, y - 1.5, 4, 3, rose);
  p(x - 1.5, y - 2, 3, 4, rose);
  for (let i = 0; i < 4; i++) {
    p(x - 1.5 + i * 0.5, y - i * 0.5, 1, 0.5, gleam);
    p(x - 1 + i * 0.5, y + 1 - i * 0.5, 1, 0.5, edge);
  }
  p(x + 0.5, y + 1, 1, 0.5, gleam);
  for (const [i, drop] of [1, 1.5, 2, 2, 1.5, 1].entries())
    p(x + side * (1.5 + i) - 0.5, y + drop, 1, 0.5, edge);
}
