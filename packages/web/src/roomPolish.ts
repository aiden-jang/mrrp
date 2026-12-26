import { mixHex, type Scene } from "./hours.js";
import type { Paint } from "./roomLighting.js";
import type { WeatherFrame } from "./roomWeather.js";
import type { Mood } from "./types.js";

export function rugSurface(p: Paint, scene: Scene, body: string, edge: string) {
  const binding = mixHex(edge, "#4b3523", 0.25);
  const cream = mixHex(body, scene.beamWarm, 0.58);
  const rose = mixHex(body, "#b76054", 0.47);
  const thread = mixHex(body, cream, 0.4);
  p(31, 75.5, 48, 1, "#341a2528");
  p(29.5, 73.5, 51, 2, "#341a2528");
  for (const side of [29, 79]) {
    for (let y = 61; y < 75; y += 1.5) {
      p(side, y, 2, 1, edge);
      p(side + (side < 50 ? -0.5 : 0.5), y, 2, 0.5, cream);
    }
  }
  p(32, 59, 46, 17, binding);
  p(30.5, 60, 49, 15, binding);
  p(30, 61, 50, 13, binding);
  p(32, 59.5, 46, 15, edge);
  p(32, 74.5, 46, 0.5, thread);
  p(31, 60.5, 48, 14, edge);
  p(30.5, 61, 49, 12.5, edge);
  p(32.5, 61, 45, 12.5, body);
  p(34, 60.5, 42, 14, body);
  for (const top of [60, 73.5]) {
    p(33, top + 0.5, 44, 0.5, cream);
    for (let x = 35; x < 77; x += 5) {
      p(x, top, 1, 1.5, cream);
      p(x - 0.5, top + 0.5, 2, 0.5, rose);
    }
  }
  for (const left of [31.5, 78]) {
    p(left, 61, 0.5, 12.5, cream);
    for (const y of [63, 67, 71]) {
      p(left - 0.5, y, 1.5, 1, cream);
      p(left, y, 0.5, 1, rose);
    }
  }
  for (const x of [34, 74.5]) {
    p(x, 62, 1.5, 0.5, thread);
    p(x + 0.5, 61.5, 0.5, 1.5, thread);
    p(x, 72, 1.5, 0.5, thread);
    p(x + 0.5, 71.5, 0.5, 1.5, thread);
  }
}

export function doorPalette(scene: Scene) {
  const shade = mixHex("#613627", scene.wallBottom, 0.22);
  const wood = mixHex("#a56844", scene.wallBottom, 0.22);
  return {
    w: "#4a3520",
    d: wood,
    f: mixHex(wood, scene.beamWarm, 0.36),
    s: shade,
    b: mixHex(wood, shade, 0.45),
    h: "#ffe9a8",
    o: mixHex("#ffd68e", "#fff8e8", scene.sun),
  };
}

export function shelfPalette(scene: Scene) {
  return {
    w: "#4a3520",
    d: "#8a6a48",
    f: mixHex("#a05f3d", scene.beamWarm, 0.22 + scene.sun * 0.12),
    c: mixHex("#8a6a48", "#4a3520", 0.34),
    b: "#c5a36c",
    p: "#bc7363",
    g: "#76947c",
    h: "#e9d5b5",
  };
}

export function mugPalette(glaze: { c: string; d: string }) {
  return {
    w: "#4a3520",
    ...glaze,
    b: mixHex(glaze.c, "#fff1cf", 0.16),
    h: mixHex(glaze.c, "#fffdf6", 0.32),
  };
}

export function bedPalette(palette: Record<string, string>, scene: Scene, weather?: WeatherFrame) {
  const shade = (1 - scene.sun) ** 2 * 0.48;
  const tint = (color: string) => mixHex(color, scene.floorNear, shade);
  const snow = scene.lightPhase === "evening" || scene.lightPhase === "night" ? (weather?.snow ?? 0) : 0;
  const rim = (color: string) => (snow ? mixHex(tint(color), "#ffc276", 0.57 * snow) : tint(color));
  return {
    d: tint(palette.d!),
    f: tint(palette.f!),
    b: tint(palette.b!),
    w: tint(mixHex(palette.d!, "#562d2d", 0.54)),
    c: tint(mixHex(palette.f!, "#fff6e1", 0.84)),
    t: rim(mixHex(palette.f!, "#fff1cf", 0.54)),
    h: rim(mixHex(palette.f!, "#fff1cf", 0.3)),
  };
}

export function printPalette(scene: Scene) {
  const tint = (color: string) => mixHex(color, scene.wallTop, (1 - scene.sun) ** 2 * 0.38);
  return {
    w: "#4a3520",
    f: tint("#c69a63"),
    h: tint("#cfe0e4"),
    g: tint("#e2926f"),
    c: tint("#fff4d4"),
    k: tint("#636788"),
    y: tint("#fac56d"),
    p: tint("#d87577"),
    v: tint("#657953"),
  };
}

export function windowPalette(scene: Scene, glass: string) {
  const wood = mixHex("#765136", scene.wallBottom, 0.12 + (1 - scene.sun) * 0.18);
  return {
    w: "#4a3520",
    b: mixHex(wood, scene.beamWarm, 0.08 + scene.sun * 0.14),
    f: wood,
    c: mixHex(wood, "#4a3520", 0.16),
    d: mixHex(wood, "#4a3520", 0.22),
    h: glass,
  };
}

export function facialMoment(time: number, mood: Mood | null) {
  const cycle = time % 5200;
  const sleepy = mood === "tired" || mood === "done";
  return {
    blink: (cycle > 3400 && cycle < (sleepy ? 3820 : 3520)) || (cycle > 4100 && cycle < 4200),
    wink: mood === "horny" && time % 11000 > 2600 && time % 11000 < 2980,
  };
}

export function cozyLight(paint: Paint, scene: Scene, x: number, floor: number) {
  if (scene.snug <= 0.35) return;
  const strength = 0.025 + scene.snug * 0.1;
  const tint = (alpha: number) => `rgba(244,197,133,${alpha.toFixed(3)})`;
  for (let row = 0; row < 9; row++) {
    const distance = Math.abs(row - 4) / 4;
    const width = 27 - Math.round(distance * distance * 13);
    const alpha = strength * (1 - distance * 0.65);
    const y = floor + 0.5 + row * 0.5;
    paint(x - width / 2, y, width, 0.5, tint(alpha * 0.35));
    paint(x - width / 2 + 1, y, width - 2, 0.5, tint(alpha * 0.65));
  }
}

export function companionCushion(p: Paint, scene: Scene, here: boolean, depth: number) {
  const ink = "#58333b";
  const plum = mixHex(scene.floorNear, "#ad7880", 0.73);
  const cloth = mixHex(plum, scene.beamWarm, 0.38);
  const seam = mixHex(plum, ink, 0.46);
  const top = 64 + Math.round(depth * 4) / 2;
  const thread = mixHex(cloth, scene.beamWarm, here ? 0.74 : 0.5);
  p(65, 72, 20, 1, "#47243a30");
  p(66.5, 73, 17, 0.5, "#47243a26");
  p(66, top, 18, 72.5 - top, seam);
  p(65, top + 0.5, 20, 71.5 - top, seam);
  p(64.5, top + 1.5, 21, 69.5 - top, seam);
  p(66, top + 0.5, 18, 71 - top, plum);
  p(65.5, top + 1, 19, 70 - top, plum);
  p(65, top + 1.5, 20, 69 - top, plum);
  p(66, top + 0.5, 18, 69 - top, cloth);
  p(65.5, top + 1, 19, 67.5 - top, cloth);
  p(65, top + 2, 20, 66.5 - top, cloth);
  const patch = mixHex(cloth, "#ae5960", 0.52);
  const sage = mixHex(cloth, "#7b8e6a", 0.64);
  const colors = [patch, thread, sage, thread, patch];
  const mid = 67 + Math.round(depth * 2) / 2;
  for (const [i, color] of colors.entries()) {
    const x = 66.5 + i * 3.5;
    p(x, top + 0.5, 3, mid - top - 0.5, color);
    p(x, mid + 0.5, 3, 69 - mid, colors[(i + 1) % colors.length]!);
    p(x + 0.5, 70.5, 1, 0.5, cloth);
  }
  p(66.5, top + 0.5, 17, 0.5, thread);
  p(65.5, 69, 19, 0.5, thread);
  p(66, 71.5, 18, 0.5, mixHex(plum, ink, 0.22));
  if (depth > 0) {
    const dent = mixHex(cloth, ink, depth * 0.24);
    p(70, mid - 1, 10, 1.5, dent);
    p(71, mid + 0.5, 8, 0.5, dent);
  }
}
