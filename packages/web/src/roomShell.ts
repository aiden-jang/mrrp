import { fade, mixHex, type Scene } from "./hours.js";
import { lightMode, shaft, type Paint } from "./roomLighting.js";
import type { WeatherFrame } from "./roomWeather.js";
import { seasonalPlantColors, type Season } from "./season.js";
import type { Sprite } from "./sprites.js";

export function catWarmth(scene: Scene, x: number, sprite: Sprite, beam: number, scale: number) {
  if (lightMode(scene.lightPhase) === "night") return 0;
  const half = (26 * scale) / 2;
  const span = Math.max(
    0,
    Math.min(x + sprite.ox + sprite.w, beam + half) - Math.max(x + sprite.ox, beam - half),
  );
  return (span / sprite.w) * scene.sun * 0.24;
}

const INK = "#4a3520";

export { books, keepsakes } from "./keepsakes.js";

export function shell(paint: Paint, scene: Scene) {
  const dawn = scene.lightPhase === "dawn";
  const plaster = dawn ? mixHex(scene.wallTop, "#ffd1ab", 0.22) : scene.wallTop;
  paint(-40, 0, 180, 39, plaster);
  paint(-40, 0, 180, 1, mixHex(plaster, INK, 0.16));
  paint(-40, 1, 180, 0.5, mixHex(plaster, scene.beamWarm, 0.42));
  const stripe = mixHex(plaster, scene.wallBottom, 0.16);
  for (let x = -39; x < 140; x += 6) paint(x, 1.5, 1, 37, stripe);
  paint(-40, 39, 180, 9, mixHex(scene.wallBottom, "#875736", 0.18));
}

const bands = [48, 51, 55, 61, 69, 79, 80];
const joints = [-90, -50, -10, 30, 70, 110, 150, 190];
const half = (value: number) => Math.round(2 * value) / 2;

export function floor(paint: Paint, scene: Scene, months: number) {
  const wood = mixHex(scene.floorNear, "#bc693f", 0.11 * scene.sun);
  const far = mixHex(scene.floorFar, wood, 0.12);
  const seam = mixHex(wood, "#542b27", 0.26);
  const edge = mixHex(wood, scene.beamWarm, 0.18);
  const jointEdge = mixHex(wood, scene.beamWarm, 0.11);
  const bleach = Math.min(1, months / 12) * 0.16;
  const dawn = scene.lightPhase === "dawn";
  const boards = [
    mixHex(far, dawn ? "#8b729d" : INK, dawn ? 0.24 : 0.14),
    far,
    mixHex(wood, far, 0.28),
    wood,
    mixHex(wood, far, 0.11),
    wood,
  ];
  for (const [band, color] of boards.entries()) {
    const top = bands[band]!;
    const bottom = bands[band + 1]!;
    paint(-40, top, 180, bottom - top, color);
    if (band && bleach > 0) paint(36, top, 26, bottom - top, mixHex(color, scene.beamWarm, bleach));
    paint(-40, top, 180, 0.5, band ? seam : mixHex(far, INK, 0.42));
    paint(-40, top + 0.5, 180, 0.5, band > 1 ? edge : mixHex(far, scene.beamWarm, 0.16));
    for (let y = top + 0.5; y < bottom; y += 0.5) {
      const depth = 0.62 + ((y - 48) / 32) * 0.55;
      for (const joint of joints) {
        const x = half(50 + (joint + (band % 2) * 20 - 50) * depth);
        if (x < -40 || x > 140) continue;
        paint(x, y, 0.5, 0.5, seam);
        paint(x + 0.5, y, 0.5, 0.5, jointEdge);
      }
    }
  }
  const grain = mixHex(wood, "#662b1d", 0.11);
  for (const [x, y, width] of [
    [-9, 57, 6],
    [17, 58, 8],
    [44, 56, 5],
    [69, 59, 11],
    [92, 57, 4],
    [-3, 64, 8],
    [18, 65, 6],
    [97, 63, 11],
    [3, 74, 8],
    [34, 77, 6],
    [86, 74, 9],
    [102, 71, 7],
  ] as const) {
    paint(x, y, width, 0.5, grain);
    paint(x + 1.5, y + 0.5, width - 3, 0.5, jointEdge);
    paint(x + width + 1, y, 1.5, 0.5, grain);
  }
}

export function joinery(paint: Paint, scene: Scene) {
  const oak = mixHex(scene.wallBottom, "#864737", 0.26);
  const seam = mixHex(oak, INK, 0.28);
  const edge = mixHex(oak, scene.beamWarm, 0.26);
  for (let x = -40; x < 140; x += 8) {
    paint(x, 40, 0.5, 7, seam);
    paint(x + 0.5, 40, 0.5, 7, edge);
  }
  paint(-40, 38.5, 180, 1.5, oak);
  paint(-40, 38.5, 180, 0.5, edge);
  paint(-40, 39.5, 180, 0.5, seam);
  paint(-40, 46.5, 180, 1.5, oak);
  paint(-40, 46.5, 180, 0.5, edge);
  paint(-40, 47.5, 180, 0.5, seam);
}

export const poolScale = (scene: Scene) =>
  scene.lightPhase === "golden" ? 1.14 : scene.lightPhase === "dawn" ? 0.72 : 1;

// Transparent panes let the same patch of light cross the rug, its stitching and the floorboards.
function reflectedLight(p: Paint, weather: WeatherFrame, night: boolean, beam: number) {
  const { cloud, wet, snow, time } = weather;
  if (cloud && !night) {
    const diffuse = fade("#ffedb619", cloud);
    for (let band = 0; band < 4; band++) {
      const inset = band * 4;
      p(half(beam * 0.36) + 14 + inset, 51 + band, 62 - 2 * inset, 20 - 2 * band, diffuse);
    }
    p(49, 36, 42, 12, fade("#ecece714", cloud));
  }
  if (wet) {
    const cool = fade(night ? "#7697de49" : "#92c5ec63", wet);
    const gleam = fade(night ? "#bdddf78c" : "#d4f7ffa8", wet);
    for (const [x, y, width] of [
      [58, 49, 16],
      [76, 49, 12],
      [62, 51, 6],
      [71, 52, 13],
      [52, 54.5, 14],
      [73, 55, 12],
      [61, 57, 10],
      [82, 58, 6],
      [83, 62, 7],
    ] as const) {
      p(x, y, width, 1, cool);
      const shimmer = half((0.5 + 0.4 * Math.sin(time / 1650 + y)) * (width - 3));
      p(x + shimmer, y, 3, 0.5, gleam);
    }
  }
  if (snow) {
    const bounce = fade(night ? "#abcaff2c" : "#eafaff55", snow);
    for (let i = 0; i < 5; i++) p(52 - i, 48 + 2 * i, 44 + i, 2, bounce);
    p(55, 48, 40, 0.5, fade("#e3f7ffbd", snow));
    p(53, 57, 18, 0.5, fade("#f6fdffc0", snow));
  }
}

export function sunlight(
  p: Paint,
  scene: Scene,
  beam: number,
  window: number,
  dull: boolean,
  weather?: WeatherFrame,
) {
  const mode = lightMode(scene.lightPhase);
  const night = mode === "night";
  const amber = mode === "amber";
  const clear = weather?.clear ?? Number(!dull);
  if (weather) reflectedLight(p, weather, night, beam);
  p(-40, 0, 180, 4, night ? "#130d3017" : "#5b37240a");
  p(-40, 0, 180, 1.5, "#270e2411");
  const source = clear * (night ? (weather?.moonlight ?? 1) : 1);
  if (source) {
    const spill = fade(night ? "#7eb6ff15" : amber ? "#ffd08739" : "#fcf8ca24", source);
    const sun = fade(night ? "#87b4ff26" : amber ? "#ffcf7099" : "#fff2af60", source);
    const edge = fade(night ? "#bedfff21" : amber ? "#ffe39774" : "#fff4d751", source);
    const fringe = fade(night ? "#838add0b" : amber ? "#ffc0681d" : "#ffefb81a", source);
    const ray = fade(night ? "#7898f710" : amber ? "#ffcd7340" : "#ffeaad26", source);
    for (let i = 0; i < 34; i++) {
      const y = 15 + i;
      const x = shaft(window, amber, i);
      const width = 22 + half(i * 0.12);
      p(x - 2, y, width + 4, 1, fringe);
      p(x, y, width, 1, ray);
      p(x + 2, y, 2, 1, ray);
      p(x + 7, y, 0.5, 1, ray);
    }
    const rows = amber ? 54 : 44;
    const startX = night ? 73 : Math.min(beam + 20, amber ? 68 : 73);
    const endX = night ? 55 : Math.min(beam, 55) - (amber ? 14 : 0);
    for (let i = 0; i < rows; i++) {
      const progress = i / rows;
      const y = 50 + i / 2;
      const centre = half(startX + (endX - startX) * progress);
      const reach = half((scene.lightPhase === "golden" ? 22 : amber ? 18 : 17) + 7 * progress);
      const post = progress < 0.56 ? 1 : 1.5;
      p(centre - reach - 1.5, y, reach * 2 + 3, 0.5, fringe);
      p(centre - reach - 0.5, y, reach * 2 + 1, 0.5, spill);
      if (progress >= 0.4 && progress < 0.49) continue;
      const width = reach - post;
      const rim = i === 0 || i === Math.ceil(rows * 0.49) || i === rows - 1;
      for (let pane = 0; pane < 2; pane++) {
        const start = pane === 0 ? centre - reach : centre + post;
        p(start, y, width, 0.5, sun);
        p(start, y, 0.5, 0.5, edge);
        if (rim) p(start, y, width, 0.5, edge);
      }
    }
    for (const [x, y, w] of [
      [38, 60, 9],
      [57, 60, 9],
      [38, 74, 6],
      [64, 55, 7],
      [70, 51, 6],
      [49, 69, 4],
      [27, 69, 5],
    ] as const)
      p(x, y, w, 0.5, edge);
  }
  if (night) {
    for (const [x, y, w] of [
      [21, 48, 28],
      [20, 49, 32],
      [18, 51, 36],
      [19, 53, 34],
      [22, 55, 28],
      [27, 57, 18],
    ] as const) {
      p(x, y, w, 2, "#ff985726");
      p(x + 5, y, w - 10, 2, "#ffb54c24");
    }
  }
  p(25, 48, 18, 1, "#2f18353c");
  p(23, 49, 19, 0.5, "#2f183518");
  p(83, 48, 13, 1, "#2f183539");
  p(82, 49, 13, 1, "#2f18351e");
}

export function plantPalette(scene: Scene, seasonal: string) {
  const leaf = mixHex(seasonal, "#507853", 0.66);
  return {
    g: leaf,
    l: mixHex(leaf, scene.beamWarm, 0.34),
    s: mixHex(leaf, "#293f32", 0.5),
    d: mixHex("#c67148", scene.wallBottom, 0.2),
    f: mixHex("#edaa68", scene.wallBottom, 0.24),
    h: mixHex("#ffe6b9", scene.wallBottom, 0.24),
    c: "#88503c",
    w: "#653e32",
  };
}

function sprig(p: Paint, colors: ReturnType<typeof plantPalette>, x: number, y: number, reverse: boolean) {
  p(x + 0.5, y, 2, 0.5, colors.g);
  p(x, y + 0.5, 3, 1.5, colors.s);
  p(x + 0.5, y + 2, 2, 0.5, colors.s);
  p(x + (reverse ? 0 : 0.5), y + 0.5, 2.5, 1, colors.g);
  p(x + (reverse ? 0.5 : 1.5), y + 0.5, 1, 0.5, colors.l);
  p(x + (reverse ? 0 : 2.5), y + 1.5, 0.5, 1.5, colors.g);
}

export function hangingPlant(p: Paint, scene: Scene, x: number, seasonal: string) {
  const colors = plantPalette(scene, seasonal);
  p(x, 0, 0.5, 4.5, colors.w);
  for (let i = 0; i < 7; i++) {
    p(x - i * 0.5, 4 + i, 0.5, 1, colors.c);
    p(x + i * 0.5, 4 + i, 0.5, 1, colors.c);
  }
  p(x - 4, 10.5, 8, 2, colors.c);
  p(x - 3.5, 11, 7, 1, colors.f);
  p(x - 3, 12.5, 6, 2.5, colors.d);
  p(x - 3, 13.5, 6, 0.5, colors.h);
  p(x - 2.5, 15, 5, 0.5, colors.c);
  p(x - 2, 15.5, 4, 0.5, colors.w);
  p(x - 4, 10, 0.5, 13, colors.s);
  p(x + 4, 10, 0.5, 9, colors.s);
  for (const [dx, y] of [
    [-3, 7.5],
    [0, 8],
    [-5.5, 9],
    [2, 8.5],
    [-2, 9.5],
    [0.5, 10],
    [-6, 11.5],
    [3, 11],
    [-4, 13.5],
    [2, 14],
    [-6, 16],
    [3.5, 17],
    [-4, 18.5],
    [-6, 21],
    [-4, 23],
  ] as const)
    sprig(p, colors, x + dx, y, dx < 0);
}

export function newLeaves(
  p: Paint,
  scene: Scene,
  leaf: string,
  months: number,
  shake: number,
  season: Season,
) {
  const colors = plantPalette(scene, leaf);
  if (months >= 3) {
    sprig(p, colors, 86.5 + shake, 29, true);
    sprig(p, colors, 94 + shake, 28.5, false);
  }
  if (months >= 8) {
    sprig(p, colors, 84 + shake, 28.5, true);
    sprig(p, colors, 91 + shake, 28, false);
    sprig(p, colors, 96.5 + shake, 29.5, false);
  }
  if (season === "spring" || season === "winter") {
    const petals = seasonalPlantColors(season).detail;
    for (const [x, y] of [
      [90, 29.5],
      [95.5, 31],
    ] as const) {
      p(x + shake, y - 0.5, 1, 2, petals);
      p(x + shake - 0.5, y, 2, 1, petals);
      p(x + shake, y + 0.5, 1, 0.5, colors.f);
    }
  }
}
