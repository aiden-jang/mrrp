import { RAIN_STREAKS, SNOW_FLAKES } from "./overlays.js";
import { mixHex } from "./hours.js";
import type { LightPhase, Scene } from "./hours.js";
import { moonPixelLit } from "./moon.js";

export type Paint = (x: number, y: number, w: number, h: number, color: string) => void;
type Stroke = Parameters<Paint>;

export function lightMode(phase: LightPhase) {
  if (phase === "night" || phase === "evening") return "night";
  return phase === "golden" || phase === "dawn" ? "amber" : "day";
}

// Build in projected pixels and clip against the four panes before converting to the window layer.
const skylines = new Map<string, Stroke[]>();

function skyline(phase: LightPhase, dull: boolean, lunar: number) {
  const mode = lightMode(phase);
  const dawn = phase === "dawn";
  const night = mode === "night";
  const warm = mode === "amber";
  const key = dawn ? "dawn" + dull : dull ? mode + "-cloud" : night ? mode + lunar : mode;
  const cached = skylines.get(key);
  if (cached) return cached;
  const strokes: Stroke[] = [];
  const p: Paint = (x, y, w, h, c) => {
    for (const a of [0, 24])
      for (const b of [0, 15]) {
        const x1 = Math.max(a, x),
          x2 = Math.min(a + 21, x + w);
        const y1 = Math.max(b, y),
          y2 = Math.min(b + 12, y + h);
        if (x1 < x2 && y1 < y2) strokes.push([1 + x1 / 3, 5 + y1 / 3, (x2 - x1) / 3, (y2 - y1) / 3, c]);
      }
  };
  const sky = night
    ? ["#222c55", "#303b6b", "#424b7f", "#615e90", "#8d789b", "#ad88a1"]
    : dawn
      ? ["#968ab4", "#b49bbc", "#dbacb8", "#ffbea0", "#ffd7a8", "#ffeac1"]
      : warm
        ? ["#bd8292", "#d98986", "#ef9a75", "#ffb56e", "#ffce85", "#ffe098"]
        : ["#84b8d2", "#91c4d7", "#a3ced9", "#b7dcdf", "#d9e6d6", "#ffecd0"];
  const bands = [0, 3, 7, 10, 15, 19, 27];
  sky.forEach((color, i) => p(0, bands[i]!, 45, bands[i + 1]! - bands[i]!, color));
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
    p(30, 3, 1, 3, "#ffeaac");
    p(29, 4, 3, 1, "#ffeaac");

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
  } else if (!night) {
    if (warm && !dull) {
      p(4, 3, 14, 9, "#ffe2791e");
      p(5, 4, 12, 8, "#ffe2792a");
      p(6, 5, 10, 8, "#ffe59042");
      for (const [i, w] of [4, 6, 8, 8, 8, 8, 6, 4].entries()) p(11 - w / 2, 6 + i, w, 1, "#fff1b0");
    }
    const bright = warm ? "#ffd395" : "#fff8df";
    const shade = warm ? "#f5b588" : "#e9f1e8";
    for (const [x, y, w] of [
      [0, 5, 6],
      [2, 4, 3],
      [0, 6, 8],
      [16, 8, 10],
      [30, 6, 15],
      [34, 4, 5],
      [32, 5, 9],
      [40, 3, 4],
      [41, 2, 2],
      [27, 8, 8],
    ] as const)
      p(x, y, w, 1, y === 8 || y === 6 ? shade : bright);
    p(2, 9, 5, 1, bright);
    p(28, 2, 3, 1, bright);
  }
  const ridge = night ? "#58567c" : warm ? "#d78569" : "#9fb8aa";
  const far = night ? "#3d4265" : warm ? "#b86d62" : "#839c90";
  const near = night ? "#262c4d" : warm ? "#875059" : "#5f8077";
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
  p(18, 16, 1, 3, far);
  p(5, 18, 2, 1, far);
  for (const [x, y, w] of [
    [0, 22, 4],
    [3, 23, 5],
    [8, 25, 8],
    [14, 23, 5],
    [19, 24, 7],
    [26, 23, 4],
    [30, 21, 7],
    [37, 24, 5],
    [42, 20, 3],
  ] as const)
    p(x, y, w, 27 - y, near);
  for (const [x, y, w] of [
    [0, 21, 3],
    [4, 22, 3],
    [5, 21, 1],
    [15, 22, 3],
    [16, 21, 1],
    [31, 20, 5],
    [32, 19, 3],
    [35, 18, 1],
    [43, 19, 2],
  ] as const)
    p(x, y, w, 1, near);
  for (const [x, y] of [
    [1, 23],
    [6, 24],
    [5, 20],
    [15, 24],
    [17, 24],
    [19, 19],
    [26, 22],
    [28, 24],
    [31, 23],
    [33, 23],
    [35, 25],
    [37, 20],
    [43, 22],
  ] as const)
    p(
      x,
      y,
      1,
      1,
      night
        ? x === 15 || x === 33
          ? "#ffc269"
          : (x + y) % 2
            ? "#dfaa69"
            : "#ebca8c"
        : warm
          ? "#efad74"
          : "#adc0a1",
    );
  for (const x of [0, 24])
    for (const y of [0, 15]) {
      p(x, y, 21, 0.5, "#141a3c36");
      p(x, y, 0.5, 12, "#141a3c29");
      p(x + 1, y + 11.5, 20, 0.5, "#fff2c435");
    }

  skylines.set(key, strokes);
  return strokes;
}

export function windowSky(rect: Paint, sc: Scene, x: number, glass: string, dull: boolean, lunar: number) {
  const mode = lightMode(sc.lightPhase);
  for (const [dx, y, w, h, color] of skyline(sc.lightPhase, dull, lunar)) rect(x + dx, y, w, h, color);
  if (dull) {
    const haze = glass + "88";
    for (const dx of [1, 9]) for (const y of [5, 10]) rect(x + dx, y, 7, 4, haze);
  }
  const wood = mode === "night" ? ["#725347", "#583f37", "#45322e"] : ["#a77958", "#8e6042", "#734a37"];
  for (const [i, color] of wood.entries()) {
    rect(x + 8 + i / 3, 5, 1 / 3, 9, color);
    rect(x + 1, 9 + i / 3, 15, 1 / 3, color);
  }
}

export function lightFinish(p: Paint, sc: Scene, dull: boolean) {
  const mode = lightMode(sc.lightPhase);
  const warm = mode === "amber" && !dull;
  if (mode === "night") {
    // Draw after the shelf projection so light can spill over the cabinet and wall.
    for (const [width, height, color] of [
      [38, 24, "#ff935409"],
      [30, 20, "#ff894418"],
      [24, 15, "#ff9e4821"],
      [16, 11, "#ffae5325"],
      [10, 7, "#ffbc642b"],
    ] as const) {
      p(34 - width / 2, 36 - height / 2 + 2, width, height - 4, color);
      p(36 - width / 2, 36 - height / 2, width - 4, 2, color);
      p(36 - width / 2, 36 + height / 2 - 2, width - 4, 2, color);
    }
    p(32, 34, 4, 0.5, "#ffe795");
    p(32, 34.5, 4, 1, "#eda05c");
    p(31.5, 35.5, 5, 1, "#ffc770");
    p(31, 36.5, 6, 0.5, "#ffe8a0");
    p(32, 37, 4, 0.5, "#ffda7d");
    p(33.5, 37.5, 1, 2, "#875542");
    p(32, 39.5, 4, 0.5, "#673c37");
    p(31.5, 40, 6, 0.5, "#ffc16b");
    p(29, 40.5, 10, 0.5, "#ffb75c7c");
    p(35, 42, 0.5, 3, "#f9a66288");
    p(26, 48, 13, 0.5, "#ffd17865");
    p(54, 37, 51, 0.5, "#bccdff5a");
    p(54, 38, 51, 0.5, "#14172941");
  } else {
    p(24, 40, 17, 0.5, "#ffe7a68e");
    p(39.5, 40, 1, 5.5, "#ffe29e4a");
    p(30, 35.5, 1.5, 0.5, "#fff8cb");
    p(54, 37, 51, 0.5, warm ? "#ffdb82ce" : "#fff6bd99");
    p(54, 38, 51, 0.5, "#76433236");
    p(57, 41, 24, 0.5, "#ffe5ab48");
    if (dull) return;
    const motes = warm ? "#ffe29dcf" : "#fffce3ab";
    for (const [x, y] of [
      [37, 38],
      [47, 34],
      [49, 27],
      [52, 36],
      [44, 42],
      [50, 46],
      [60, 46],
      [63, 41],
      [59, 50],
      [45, 53],
      [72, 45],
      [35, 55],
      [43, 51],
    ] as const)
      p(x, y, 0.5, 0.5, motes);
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
) {
  if (raining) {
    const wet = mixHex(glass, "#e8f1f4", 0.55);
    for (const [sx, phase] of RAIN_STREAKS) {
      const height = reduce ? phase : (t / 3900 + phase) % 1;
      const y = 5 + Math.round(height * 24) / 3;
      if (y > 8 && y < 10) continue;
      rect(wx + sx, y, 1 / 3, reduce ? 1 / 3 : 1, wet);
      rect(wx + sx + 1 / 3, y + (reduce ? 0 : 2 / 3), 1 / 3, 1 / 3, wet);
    }
  }
  if (snowing) {
    const flake = mixHex(glass, "#ffffff", 0.8);
    for (const [sx, phase] of SNOW_FLAKES) {
      const y = reduce ? 4 + phase * 6 : ((t / 1500 + phase) % 1) * 10;
      const drift = reduce ? 0 : Math.round(Math.sin(t / 1100 + phase * 6) * 2) / 3;
      rect(wx + sx + drift, 5 + Math.round(y * 3) / 3, 1 / 3, 1 / 3, flake);
    }
  }
}
