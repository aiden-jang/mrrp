import type { roomPainter } from "./roomPainter.js";
import type { ConstellationKey } from "./constellation.js";

type Painter = ReturnType<typeof roomPainter>;
type Stars = {
  found: Set<ConstellationKey>;
  flight: { fromX: number; fromY: number; startedAt: number } | null;
  rewardUntil: number;
};
export const STAR_MS = 900;
export const STAR_FLIGHT_MS = 1300;
export const CONSTELLATION_REWARD_MS = 7200;
const WINDOW_LIGHT_SEND_MS = 1900;
const wy = (row: number) => 5 + row;

export function paintGlassEffects(
  { px }: Painter,
  wx: number,
  t: number,
  reduce: boolean,
  input: {
    night: boolean;
    starAge: number;
    constellationUntil: number;
    moon: number;
    auroraUntil: number;
    windowLight: boolean;
    lightTouchedAt: number;
    count: number;
    rainRemaining: number;
    rainbow: boolean;
    rainbowUntil: number;
  },
) {
  const { night, starAge, rainRemaining } = input;
  if (night) {
    if (!reduce && starAge >= 0 && starAge < STAR_MS) {
      const p = starAge / STAR_MS;
      const sx = Math.round(wx + 14 - p * 10);
      const sy = Math.round(wy(1) + p * 7);
      const a = 1 - p * 0.45;
      px(sx, sy, `rgba(255,246,202,${a})`);
      px(sx + 1, sy - 1, `rgba(255,235,170,${a * 0.8})`);
      px(sx + 2, sy - 2, `rgba(255,226,150,${a * 0.45})`);
      px(sx + 3, sy - 3, `rgba(255,226,150,${a * 0.2})`);
    }
    if (t < input.constellationUntil) {
      const fade = Math.min(1, (input.constellationUntil - t) / 800);
      const c = `rgba(255,239,180,${fade})`;
      // prettier-ignore
      const points = input.moon === 4
            ? [[7, 7], [6, 5], [8, 6], [10, 6], [12, 5], [11, 7], [9, 8]] as const
            : [[4, 7], [7, 5], [10, 7], [13, 3]] as const;
      for (const [sx, sy] of points) px(wx + sx, wy(sy), c);
      // prettier-ignore
      const joins = input.moon === 4
            ? [[7, 6], [9, 6], [11, 6], [8, 8], [10, 8]] as const
            : [[5, 7], [6, 6], [8, 5], [9, 6], [11, 6], [12, 4]] as const;
      for (const [sx, sy] of joins) {
        px(wx + sx, wy(sy), `rgba(255,226,150,${fade * 0.55})`);
      }
    }
    if (!reduce && t < input.auroraUntil) {
      const fade = Math.min(1, (input.auroraUntil - t) / 900);
      for (let row = 1; row < 9; row++) {
        const drift = Math.round(Math.sin(t / 520 + row * 0.85) * 3);
        const start = 3 + ((row + drift + 12) % 5);
        const color = row % 2 === 0 ? `rgba(126,216,180,${fade * 0.7})` : `rgba(173,141,230,${fade * 0.55})`;
        for (let col = start; col < 15; col += 3) px(wx + col, wy(row), color);
      }
    }
  }
  if (input.windowLight) {
    const pulse = reduce ? 0.9 : 0.72 + Math.sin(t / 520) * 0.2;
    const c = `rgba(255,226,139,${pulse})`;
    const lx = wx + 12;
    const ly = wy(5);
    px(lx, ly, "#fff8d8");
    px(lx - 1, ly, c);
    px(lx + 1, ly, c);
    px(lx, ly - 1, c);
    px(lx, ly + 1, c);
    if (reduce || Math.sin(t / 700) > 0.35) {
      px(lx - 2, ly, `rgba(255,226,139,${pulse * 0.42})`);
      px(lx + 2, ly, `rgba(255,226,139,${pulse * 0.42})`);
    }
  }
  const lightTouchAge = t - input.lightTouchedAt;
  if (!reduce && lightTouchAge >= 0 && lightTouchAge < WINDOW_LIGHT_SEND_MS) {
    const p = lightTouchAge / WINDOW_LIGHT_SEND_MS;
    const a = Math.sin(Math.min(1, p) * Math.PI) * 0.85;
    const lx = wx + 4 + Math.round(p * 8);
    const ly = wy(8) - Math.round(Math.sin(p * Math.PI) * 5);
    px(lx, ly, `rgba(255,248,211,${a})`);
    px(lx - 1, ly, `rgba(255,219,128,${a * 0.72})`);
    px(lx + 1, ly, `rgba(255,219,128,${a * 0.72})`);
    px(lx, ly - 1, `rgba(255,232,164,${a * 0.72})`);
    px(lx, ly + 1, `rgba(255,232,164,${a * 0.72})`);
  }

  // prettier-ignore
  const keptStars = [[3, 7], [6, 3], [9, 7], [12, 3], [14, 7], [8, 5]] as const;
  for (let index = 0; index < input.count; index++) {
    const [sx, sy] = keptStars[index]!;
    const glow = reduce ? 0.58 : 0.58 + Math.sin(t / 720 + index * 1.7) * 0.18;
    px(wx + sx, wy(sy), `rgba(255,232,166,${glow})`);
  }
  if (!reduce && rainRemaining > 0) {
    const a = Math.min(1, rainRemaining / 750);
    if (Math.floor(t / 1700) % 3 === 0 && t % 1700 < 90) {
      px(wx + 11, wy(2), `rgba(255,248,210,${a})`);
      px(wx + 10, wy(3), `rgba(255,248,210,${a})`);
      px(wx + 11, wy(4), `rgba(255,248,210,${a})`);
      px(wx + 10, wy(5), `rgba(255,248,210,${a})`);
      px(wx + 9, wy(6), `rgba(255,248,210,${a * 0.7})`);
      px(wx + 9, wy(7), `rgba(255,248,210,${a * 0.45})`);
      px(wx + 8, wy(8), `rgba(255,248,210,${a * 0.25})`);
    }
  }
  if (input.rainbow) {
    const a = Math.min(1, (input.rainbowUntil - t) / 500);
    const colors = [
      `rgba(232,137,122,${a})`,
      `rgba(238,184,91,${a})`,
      `rgba(125,181,119,${a})`,
      `rgba(128,155,213,${a})`,
    ];
    for (let x = 2; x < 15; x++) {
      const curve = Math.floor(Math.abs(x - 8) / 2);
      colors.forEach((color, band) => px(wx + x, wy(1 + band + curve), color));
    }
  }
}

export function paintStarlight(
  { px, rect }: Painter,
  t: number,
  reduce: boolean,
  stars: Stars,
  target: number,
  windowCenter: number,
  sunCatcherUntil: number,
) {
  const starFlight = stars.flight;
  if (starFlight) {
    const age = t - starFlight.startedAt;
    if (age >= 0 && age < STAR_FLIGHT_MS) {
      const raw = reduce ? 1 : age / STAR_FLIGHT_MS;
      const p = 1 - Math.pow(1 - raw, 3);
      const targetX = target;
      const x = Math.round(starFlight.fromX + (targetX - starFlight.fromX) * p);
      const y = Math.round(starFlight.fromY + (9 - starFlight.fromY) * p - Math.sin(p * Math.PI) * 6);
      const c = `rgba(255,236,177,${Math.min(1, 0.45 + p)})`;
      px(x, y, "#fff9dc");
      px(x - 1, y, c);
      px(x + 1, y, c);
      px(x, y - 1, c);
      px(x, y + 1, c);
    }
  }

  if (t < stars.rewardUntil) {
    const remaining = stars.rewardUntil - t;
    const fade = Math.min(1, (CONSTELLATION_REWARD_MS - remaining) / 700, remaining / 900);
    const cx = Math.round(target);
    const cy = 10;
    // prettier-ignore
    const points = [[-8, 0], [-7, -4], [-3, -2], [0, -3], [3, -2], [7, -4], [8, 0], [6, 3], [3, 5], [0, 6], [-3, 5], [-6, 3], [-3, 1], [3, 1]] as const;
    // prettier-ignore
    const joins = [[-7, -1], [-6, -2], [-5, -2], [-4, -2], [-2, -2], [-1, -3], [1, -3], [2, -2], [4, -2], [5, -2], [6, -2], [7, -1], [7, 1], [5, 4], [4, 4], [2, 5], [1, 5], [-1, 5], [-2, 5], [-4, 4], [-5, 4], [-7, 1]] as const;
    for (const [dx, dy] of joins) px(cx + dx, cy + dy, `rgba(255,222,145,${fade * 0.38})`);
    for (const [dx, dy] of points) px(cx + dx, cy + dy, `rgba(255,246,205,${fade})`);
    px(cx - 2, cy + 1, `rgba(255,246,205,${fade})`);
    px(cx + 2, cy + 1, `rgba(255,246,205,${fade})`);
  }
  if (sunCatcherUntil > t) {
    const remaining = sunCatcherUntil - t;
    const a = Math.min(1, remaining / 550) * 0.62;
    const colors = [
      `rgba(232,150,144,${a})`,
      `rgba(236,191,104,${a})`,
      `rgba(139,187,139,${a})`,
      `rgba(137,164,215,${a})`,
    ];
    for (let i = 0; i < colors.length; i++) {
      const x = windowCenter - 8 + i * 5 + Math.round(Math.sin(t / 480 + i) * 1);
      rect(x, 25 + i, 3, 1, colors[i]!);
      px(x + 1, 56 + i * 2, colors[i]!);
    }
  }
}
