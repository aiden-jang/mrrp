import { RAIN_STREAKS, SNOW_FLAKES } from "./overlays.js";
import { fade, mixHex } from "./hours.js";
import type { WeatherFrame } from "./roomWeather.js";
import type { LightPhase, Scene } from "./hours.js";
import { moonPixelLit } from "./moon.js";
export { curtains, windowSill } from "./windowTrim.js";

export type Paint = (x: number, y: number, w: number, h: number, color: string) => void;
type Stroke = Parameters<Paint>;

export function lightMode(phase: LightPhase) {
  if (phase === "night" || phase === "evening") return "night";
  return phase === "golden" || phase === "dawn" ? "amber" : "day";
}

// Clip the view and weather in room pixels before converting to the window layer.
function panes(rect: Paint, wx: number): Paint {
  return (x, y, w, h, c) => {
    for (const a of [0, 24])
      for (const b of [0, 15]) {
        const x1 = Math.max(a, x),
          x2 = Math.min(a + 21, x + w);
        const y1 = Math.max(b, y),
          y2 = Math.min(b + 12, y + h);
        if (x1 < x2 && y1 < y2) rect(wx + 1 + x1 / 3, 5 + y1 / 3, (x2 - x1) / 3, (y2 - y1) / 3, c);
      }
  };
}

const skylines = new Map<string, { strokes: Stroke[]; skyStart: number; skyEnd: number }>();

function skyline(phase: LightPhase, dull: boolean, lunar: number) {
  const mode = lightMode(phase);
  const dawn = phase === "dawn";
  const night = mode === "night";
  const warm = mode === "amber";
  const key = dull ? phase + "-cloud" : night ? phase + lunar : phase;
  const cached = skylines.get(key);
  if (cached) return cached;
  const strokes: Stroke[] = [];
  const p = panes((...stroke) => strokes.push(stroke), 0);
  const sky = night
    ? phase === "evening"
      ? ["#424774", "#505a8f", "#72699c", "#966fa0", "#e0a09f", "#ffbe98"]
      : ["#222c55", "#303b6b", "#424b7f", "#615e90", "#8d789b", "#ad88a1"]
    : dawn
      ? ["#968ab4", "#b49bbc", "#dbacb8", "#ffbea0", "#ffd7a8", "#ffeac1"]
      : warm
        ? ["#bd8292", "#d98986", "#ef9a75", "#ffb56e", "#ffce85", "#ffe098"]
        : ["#84b8d2", "#91c4d7", "#a3ced9", "#b7dcdf", "#d9e6d6", "#ffecd0"];
  const bands = [0, 3, 7, 10, 15, 19, 27];
  sky.forEach((color, i) => p(0, bands[i]!, 45, bands[i + 1]! - bands[i]!, color));
  const skyStart = strokes.length;
  if (night && !dull) {
    for (const [x, y] of [
      [3, 3],
      [16, 2],
      [4, 10],
      [17, 10],
      [18, 5],
      [25, 2],
      [33, 9],
      [39, 7],
      [42, 2],
      [27, 7],
      [7, 16],
      [19, 17],
      [41, 15],
    ] as const)
      p(x, y, 1, 1, (x + y) % 3 ? "#ffefba" : "#afb9dd");

    if (lunar !== 0) {
      p(6, 1, 10, 10, "#f5eab508");
      p(7, 2, 8, 8, "#f5eab512");
      // Fit the illuminated fraction to each chord so a crescent follows the rim.
      for (const [row, radius] of [1, 2, 3, 3, 3, 2, 1].entries()) {
        for (let dx = -radius; dx <= radius; dx++) {
          const phaseColumn = Math.round(2 + (2 * dx) / radius);
          if (moonPixelLit(lunar, phaseColumn)) p(10.5 + dx, 2.5 + row, 1, 1, "#f4e6b8");
        }
      }
    }
  } else if (!night && !dull) {
    const cx = dawn ? 8 : warm ? 13 : 34;
    const top = dawn ? 6 : warm ? 4 : 1;
    p(cx - 8, top - 3, 16, 13, "#ffe89215");
    p(cx - 6, top - 2, 12, 11, "#ffe19126");
    p(cx - 5, top - 1, 10, 9, "#ffeda62b");
    const widths = warm ? [4, 6, 8, 8, 8, 8, 6, 4] : [3, 5, 6, 6, 5, 3];
    for (const [i, w] of widths.entries())
      p(cx - w / 2, top + i, w, 1, dawn ? "#fff3cf" : warm ? "#fff1b0" : "#fff7cc");
  }
  const skyEnd = strokes.length;
  const ridge = night ? "#58567c" : dawn ? "#bd93a3" : warm ? "#d78569" : "#a6c2b5";
  const far = night ? "#3d4265" : dawn ? "#947c94" : warm ? "#b86d62" : "#83a494";
  const near = night ? "#262c4d" : dawn ? "#75647c" : warm ? "#875059" : "#5c8274";
  for (const [x, y, w] of [
    [0, 17, 6],
    [5, 18, 4],
    [8, 19, 4],
    [12, 20, 8],
    [17, 19, 9],
    [25, 18, 7],
    [29, 17, 4],
    [33, 16, 6],
    [39, 15, 6],
  ] as const)
    p(x, y, w, 27 - y, ridge);
  for (const [x, y, w] of [
    [0, 20, 5],
    [4, 19, 4],
    [8, 22, 6],
    [14, 21, 3],
    [17, 18, 4],
    [25, 21, 3],
    [28, 20, 6],
    [36, 18, 3],
    [39, 20, 5],
    [44, 18, 1],
  ] as const)
    p(x, y, w, 27 - y, far);
  const roof = night ? "#30334f" : dawn ? "#a86f79" : warm ? "#9c5252" : "#ac7460";
  const cottage = night ? "#494466" : dawn ? "#dbad9c" : warm ? "#e28c69" : "#ecc69b";
  for (const [x, y] of [
    [4, 21],
    [14, 20],
    [26.5, 20],
  ] as const) {
    p(x, y, 5, 5, cottage);
    p(x + 3.5, y - 3.5, 1, 3, roof);
    p(x + 1.5, y - 2.5, 2, 1, roof);
    p(x + 0.5, y - 1.5, 4, 1, roof);
    p(x - 0.5, y - 0.5, 6, 1, roof);
    p(x + 1, y + 1, 1, 1.5, night ? "#ffc269" : far);
    p(x + 3, y + 1, 1, 1.5, night ? "#ffde98" : far);
  }
  for (const [x, y, w] of [
    [0, 22, 4],
    [3, 24, 5],
    [8, 25, 8],
    [14, 23, 5],
    [19, 24, 7],
    [26, 23, 4],
    [30, 23, 7],
    [37, 24, 5],
    [42, 20, 3],
  ] as const)
    p(x, y, w, 27 - y, near);
  for (const [x, y, w] of [
    [0, 21, 3],
    [1, 20, 2],
    [1.5, 19, 1],
    [8, 24, 3],
    [31, 22, 6],
    [32, 21, 4],
    [33, 20, 2],
    [38, 23, 3],
    [43, 19, 2],
  ] as const)
    p(x, y, w, 1, near);
  for (const [x, y] of [
    [1, 23],
    [28, 24],
    [31, 23],
    [43, 22],
  ] as const)
    p(x, y, 1, 1, night ? "#d4a475" : dawn ? "#ac8696" : warm ? "#efad74" : "#adc0a1");
  const image = { strokes, skyStart, skyEnd };
  skylines.set(key, image);
  return image;
}

const half = (n: number) => Math.round(n * 2) / 2;

export const shaft = (centre: number, amber: boolean, row: number) =>
  half(centre - 20 - row * (amber ? 0.92 : 0.46));

function passingSky(p: Paint, phase: LightPhase, dull: boolean, t: number, weather?: WeatherFrame) {
  const mode = lightMode(phase);
  if (mode === "night" && !dull) {
    const gleam = Math.sin(t / 1900) > 0.66 ? "#ffeaac" : "#c1c5d8";
    p(30, 3, 1, 3, gleam);
    p(29, 4, 3, 1, gleam);
    p(30, 4, 1, 1, "#fff3c6");
    return;
  }
  const highlight = dull
    ? "#dce4f758"
    : phase === "dawn"
      ? "#ffdbc7"
      : mode === "amber"
        ? "#ffcf91"
        : "#fff9e8";
  const shade = dull ? "#58658866" : phase === "dawn" ? "#f3b6ad" : mode === "amber" ? "#f6ae80" : "#d9eaec";
  for (const [start, y, speed] of [
    [15, 5, 1900],
    [42, 9, 2500],
    [62, 3, 1550],
  ] as const) {
    const x = half(((start + t / speed) % 66) - 16);
    p(x + 5, y - 2.5, 3, 1, highlight);
    p(x + 3, y - 1.5, 6, 1, highlight);
    p(x + 10, y - 1, 2, 1, highlight);
    p(x + 1.5, y - 0.5, 11, 1, highlight);
    p(x, y + 0.5, 14, 1, shade);
    p(x - 4, y + 2, 5, 0.5, highlight);
  }
  // A brief pair of distant swallows leaves most of the view still.
  const flight = (t % 49000) - 14000;
  if (dull || weather?.visiting || flight < 0 || flight >= 7000) return;
  const summer = weather?.season === "summer";
  const wing = mode === "day" ? "#597680" : "#905a64";
  for (const delay of [0, 550]) {
    const x = half((flight - delay) / (summer && delay ? 105 : 120)) - 4;
    const y = 4 + (delay ? 2 : 0) + half(Math.sin(x / 6));
    const lift = Math.floor((flight + delay) / 270) % 3 === 1 ? 0 : 0.5;
    const span = summer && delay ? 1.5 : 1;
    p(x + 1 - span, y - lift, span, 0.5, wing);
    p(x + 1, y, 1, 0.5, wing);
    p(x + 2, y - lift, span, 0.5, summer && delay && x >= 10 && x < 13 ? "#fff3ac" : wing);
  }
}

function translucent(p: Paint, strength: number): Paint {
  return strength >= 1 ? p : (x, y, w, h, color) => p(x, y, w, h, fade(color, strength));
}

export function windowSky(
  rect: Paint,
  sc: Scene,
  x: number,
  glass: string,
  dull: boolean,
  lunar: number,
  t: number,
  reduce: boolean,
  weather?: WeatherFrame,
) {
  const mode = lightMode(sc.lightPhase);
  const clear = weather?.clear ?? Number(!dull);
  const { strokes, skyStart, skyEnd } = skyline(sc.lightPhase, !clear, lunar);
  for (let i = 0; i < strokes.length; i++) {
    const [dx, y, width, height, color] = strokes[i]!;
    rect(x + dx, y, width, height, i >= skyStart && i < skyEnd ? fade(color, clear) : color);
  }
  const p = panes(rect, x);
  if (clear) passingSky(translucent(p, clear), sc.lightPhase, false, reduce ? 0 : t, weather);
  if (clear < 1) {
    passingSky(translucent(p, 1 - clear), sc.lightPhase, true, reduce ? 0 : t, weather);
    const haze = fade(glass + "88", 1 - clear);
    for (const dx of [1, 9]) for (const y of [5, 10]) rect(x + dx, y, 7, 4, haze);
  }
  for (const dx of [0, 24])
    for (const y of [0, 15]) {
      p(dx, y, 21, 0.5, "#141a3c36");
      p(dx, y, 0.5, 12, "#141a3c29");
      p(dx + 1, y + 11.5, 20, 0.5, "#fff2c435");
    }
  const wood = mode === "night" ? ["#725347", "#583f37", "#45322e"] : ["#a77958", "#8e6042", "#734a37"];
  for (const [i, color] of wood.entries()) {
    rect(x + 8 + i / 3, 5, 1 / 3, 9, color);
    rect(x + 1, 9 + i / 3, 15, 1 / 3, color);
  }
}

function tableLamp(p: Paint, lit: boolean) {
  if (lit) {
    for (const [r, color] of [
      [14, "#ff93540c"],
      [11, "#ff894419"],
      [8, "#ff9e4825"],
      [5, "#ffae5333"],
    ] as const) {
      p(26 - r, 35 - r / 2, r * 2, r, color);
      for (const side of [-1, 1]) {
        p(26 - r + 2, 35 + (side < 0 ? -r / 2 - 2 : r / 2), 2 * r - 4, 2, color);
        p(26 - r + 4, 35 + (side < 0 ? -r / 2 - 4 : r / 2 + 2), 2 * r - 8, 2, color);
      }
    }
    p(24, 40, 11, 0.5, "#ffb75c7c");
    p(25, 48, 13, 0.5, "#ffd17865");
  } else {
    p(24, 40, 17, 0.5, "#ffe7a68e");
    p(39.5, 40, 1, 5.5, "#ffe29e4a");
  }
  p(25.5, 36, 1, 3.5, "#744739");
  p(24.5, 39, 3, 1, "#693e35");
  p(24.5, 39, 3, 0.5, lit ? "#e5a364" : "#ae7957");
  p(24.5, 32, 3, 1.5, lit ? "#f4ac69" : "#b17968");
  p(25, 32, 2, 0.5, lit ? "#ffe595" : "#dfb884");
  p(24, 33, 4, 1.5, lit ? "#ffbf68" : "#d99977");
  p(23.5, 34.5, 5, 1.5, lit ? "#ffdb80" : "#e5a982");
  p(25, 33, 1, 2, lit ? "#ffe8a0" : "#f4c38a");
  p(23.5, 36, 5, 0.5, lit ? "#bc7350" : "#975c47");
  p(24, 36, 4, 0.5, lit ? "#fff1ac" : "#c8825f");
  p(27.5, 36.5, 0.5, 1.5, "#b66d4b");
  p(27.5, 38, 0.5, 0.5, lit ? "#ffd67f" : "#9f6750");
}

export function lightFinish(
  rect: Paint,
  sc: Scene,
  dull: boolean,
  t: number,
  reduce: boolean,
  shelfShift = 0,
  weather?: WeatherFrame,
) {
  const mode = lightMode(sc.lightPhase);
  tableLamp(shelfShift ? (x, y, w, h, c) => rect(x + shelfShift, y, w, h, c) : rect, mode === "night");
  const clear = weather?.clear ?? Number(!dull);
  if (!clear || mode === "night") return;
  const time = reduce ? 0 : t;
  const motes = mode === "amber" ? ["#ffdfa367", "#ffedaac7"] : ["#fff9c960", "#fffce3ac"];
  for (let i = 0; i < 12; i++) {
    const progress = (time / (11000 + i * 440) + i * 0.37) % 1;
    const y = 47 - half(progress * 15);
    const x = shaft(78, mode === "amber", y - 15) + 2 + ((i * 11) % 20) + half(Math.sin(i + time / 2100));
    rect(x, y, 0.5, 0.5, fade(motes[progress < 0.18 || progress > 0.8 ? 0 : 1]!, clear));
  }
}

export function glassWeather(
  rect: Paint,
  wx: number,
  glass: string,
  raining: boolean,
  snowing: boolean,
  t: number,
  reduce: boolean,
  weather?: WeatherFrame,
) {
  const glassPane = panes(rect, wx);
  const time = reduce ? 0 : t;
  const rain = weather?.rain ?? Number(raining);
  const snow = weather?.snow ?? Number(snowing);
  if (weather?.wet) {
    for (const dx of [7, 17, 35]) {
      glassPane(dx, 26, 1.5, 1, fade("#4e7599", weather.wet));
      glassPane(dx, 25.5, 1, 1, fade("#c9edf9", weather.wet));
    }
  }
  if (rain) {
    const p = translucent(glassPane, rain);
    const wet = mixHex(glass, "#fcfeff", 0.7);
    const trail = wet + "b0";
    const reflection = mixHex(glass, "#435d7b", 0.56) + "a0";
    for (const [sx, phase] of RAIN_STREAKS) {
      const x = (sx - 1) * 3;
      const y = half(((time / (2650 + 1800 * phase) + phase) % 1) * 31) - 2;
      p(x + 0.5, y - 1, 0.5, 1.5, trail);
      p(x, y + 0.5, 0.5, 1.5, wet);
      p(x - 0.5, y + 1.5, 0.5, 0.5, trail);
      const bead = half(((time / (13000 + sx * 610) + phase + 0.55) % 1) * 28);
      p(x + 3, bead - 1.5, 0.5, 1.5, trail);
      p(x + 3, bead + 0.5, 1, 0.5, reflection);
      p(x + 3, bead, 1, 0.5, wet);
    }
  }
  if (snow) {
    const p = translucent(glassPane, snow);
    const flake = mixHex(glass, "#ffffff", 0.8);
    for (const [sx, phase] of SNOW_FLAKES) {
      const y = half(((time / (6700 + 3100 * phase) + phase) % 1) * 28);
      const drift = half(Math.sin(time / 1600 + phase * 6) * 1.5);
      const x = (sx - 1) * 3 + drift;
      p(x, y, 1, 1, flake);
      p(x - 3, (y + 9) % 28, 0.5, 0.5, flake);
    }
  }
}
