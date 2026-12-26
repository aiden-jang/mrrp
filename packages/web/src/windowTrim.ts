import { fade, mixHex, type Scene } from "./hours.js";
import type { Paint } from "./roomLighting.js";
import type { WeatherFrame } from "./roomWeather.js";
import type { Season } from "./season.js";

// Work in room pixels from the left jamb, keeping the same projection as the shaking window.
function casing(rect: Paint, wx: number): Paint {
  return (x, y, w, h, color) => rect(wx + x / 3, 4 + (y - 4) / 3, w / 3, h / 3, color);
}

const half = (n: number) => Math.round(n * 2) / 2;

function stitch(p: Paint, season: Season) {
  if (season === "winter") {
    p(-10, 23.5, 7, 2, "#f4dfb5");
    p(-9, 25.5, 5, 0.5, "#bc9b83");
    for (const x of [-8, -6]) {
      p(x, 23, 1, 1, "#4e7097");
      p(x, 25, 1, 1, "#4e7097");
    }
    p(-7, 24, 1, 1, "#324b76");
  } else if (season === "spring") {
    for (const x of [-9, -5]) {
      p(x, 22.5, 2.5, 3, "#b74961");
      p(x + 0.5, 22.5, 1.5, 2.5, "#ffafbc");
      p(x, 23, 1, 1, "#ffe4cc");
    }
    p(-7, 24, 2, 1.5, "#f48091");
    p(-6.5, 24, 1, 0.5, "#fff0d9");
  } else if (season === "summer") {
    p(-6.5, 22, 1, 5, "#ffdb6d");
    p(-8.5, 24, 5, 1, "#ffdb6d");
    p(-7.5, 23, 3, 3, "#e89139");
    p(-7, 23.5, 2, 2, "#fff1a6");
  } else {
    p(-9, 25.5, 2, 1, "#93502b");
    p(-8, 23.5, 4, 2.5, "#d56d28");
    p(-6, 22.5, 3, 2, "#faba49");
    p(-7, 24, 2, 1, "#ffe090");
    p(-5, 23.5, 1, 1, "#ffe090");
  }
}

export function curtains(
  rect: Paint,
  sc: Scene,
  wx: number,
  t: number,
  reduce: boolean,
  weather?: WeatherFrame,
) {
  const p = casing(rect, wx);
  const wood = mixHex(sc.wallBottom, "#583c30", 0.68);
  const brass = mixHex(wood, sc.beamWarm, 0.51);
  const cloth = mixHex(sc.wallTop, "#b4c6a4", 0.24 + sc.sun * 0.56);
  const shade = mixHex(cloth, "#465746", 0.31);
  const depth = mixHex(cloth, shade, 0.48);
  const fold = mixHex(cloth, sc.beamWarm, 0.21 + sc.sun * 0.15);
  const trim = mixHex(fold, sc.beamWarm, 0.58);
  const ribbon = mixHex(sc.wallBottom, "#cb8261", 0.43);
  const knot = mixHex(ribbon, wood, 0.44);
  p(-1.5, 3, 54, 35, mixHex(sc.wallBottom, wood, 0.42));
  p(-16, 1.5, 83, 1.5, wood);
  p(-16, 1.5, 83, 0.5, brass);
  for (const side of [-1, 1]) {
    const drape: Paint = (x, y, w, h, c) => p(side === -1 ? x : 51 - x - w, y, w, h, c);
    drape(-17.5, 1.5, 2.5, 1.5, wood);
    drape(-17, 1, 1.5, 2.5, brass);
    drape(-17, 1.5, 1, 0.5, trim);
    const air = reduce ? 0 : Math.sin(t / 2100 + side) + 0.32 * Math.sin(t / 1150);
    // Each length gathers into the tie. Only the loose ends catch the breeze.
    for (const [y, h, inset, weight] of [
      [2, 7, 0, 0],
      [9, 6, 1, 0],
      [15, 4, 2, 0],
      [19, 3, 3, 0],
      [22, 5, 4, 0],
      [27, 4, 3, 0.25],
      [31, 4, 2, 0.5],
      [35, 4, 1, 0.75],
      [39, 4, 0, 1],
    ] as const) {
      const edge = -14.5 + inset / 2 + half(air * weight);
      const w = 15 - inset * 1.5;
      drape(edge - 0.5, y, w, h, shade);
      drape(edge, y, w, h, cloth);
      for (let i = 0; i < 3; i++) {
        const x = edge + half((w * i) / 3);
        drape(x, y, 1, h, depth);
        drape(x + 1, y, w / 3 - 1.5, h, fold);
        drape(x + w / 3 - 0.5, y, 0.5, h, shade);
      }
      drape(edge + w - 0.5, y, 0.5, h, trim);
    }
    for (const x of [-14, -9, -4]) {
      drape(x, 0.5, 2.5, 2, cloth);
      drape(x + 0.5, 0.5, 1.5, 2, fold);
      drape(x + 0.5, 3.5, 2, 0.5, trim);
      const hem = x + half(air);
      drape(hem, 41, 4, 0.5, trim);
      drape(hem, 43, 4, 1, cloth);
      drape(hem + 0.5, 43, 3, 0.5, trim);
      drape(hem + 1, 44, 2, 0.5, shade);
      if (weather?.snow) drape(hem, 43, 4, 1, fade("#e4f6ffce", weather.snow));
    }
    drape(-13.5, 24, 10.5, 2, knot);
    drape(-13.5, 24, 10.5, 1.5, brass);
    drape(-13, 24, 9.5, 0.5, trim);
    drape(-7, 25.5, 1.5, 3, knot);
    drape(-4.5, 26, 1, 3.5, ribbon);
    drape(-8.5, 23.5, 6.5, 2.5, knot);
    for (const x of [-8.5, -4.5]) {
      drape(x, 23, 2.5, 2.5, ribbon);
      drape(x + 0.5, 23, 1.5, 0.5, trim);
    }
    drape(-6, 24, 1.5, 1.5, brass);
    if (weather) stitch(drape, weather.season);
  }
}

export function windowSill(
  rect: Paint,
  sc: Scene,
  wx: number,
  glass: string,
  rain: boolean,
  snow: boolean,
  weather?: WeatherFrame,
) {
  const p = casing(rect, wx);
  const oak = mixHex(sc.wallBottom, "#8f5e3d", 0.48);
  const shade = mixHex(oak, "#35232a", 0.46);
  const top = mixHex(oak, sc.beamWarm, 0.21 + sc.sun * 0.23);
  const rim = mixHex(top, sc.beamWarm, 0.56);
  p(-1, 38, 53, 5, "#45283034");
  p(-2, 37, 55, 4, shade);
  p(-2, 38.5, 55, 2, oak);
  p(-4, 37, 59, 2, shade);
  p(-4, 36.5, 59, 1.5, top);
  p(-4, 36.5, 59, 0.5, rim);
  for (const x of [1, 46]) {
    p(x, 41, 4, 1.5, oak);
    p(x + 0.5, 42.5, 3, 1, shade);
  }
  p(7, 39, 9, 0.5, top);
  p(31, 39.5, 5, 0.5, top);
  const night = sc.lightPhase === "night" || sc.lightPhase === "evening";
  const moisture = weather?.wet ?? Number(rain);
  const depth = weather?.frost ?? Number(snow);
  if (night && weather) {
    const moon = weather.clear * weather.moonlight;
    p(5, 36.5, 14, 0.5, fade("#cfdeff", moon));
    p(7, 37, 8, 0.5, fade("#8cb7fcaa", moon));
  }
  if (moisture) {
    const wet = fade(mixHex(glass, "#dce7e6", 0.58), moisture);
    for (const x of [6, 17, 40]) {
      p(x, 36.5, 4, 0.5, wet);
      p(x + 1, 37, 1, x === 17 ? 2 : 1, wet);
      p(x + 1, 37, 0.5, 0.5, fade(night ? "#ffcf77" : "#fff9de", moisture));
      p(x + 1, 35.5, 1, 1, wet);
    }
    if (night) {
      p(5, 37, 9, 0.5, fade("#ffa543ad", moisture));
      if (weather?.paired) {
        for (const x of [29, 34]) {
          p(x, 36.5, 3, 0.5, fade("#fff5af", moisture));
          p(x + 1, 37, 1, 1.5, fade("#ffd05bcc", moisture));
        }
      }
    }
  }
  if (depth) {
    const white = fade(mixHex(glass, "#ffffff", night ? 0.6 : 0.86), depth);
    const height = Math.max(0.5, half(2.5 * depth));
    p(0, 36.5 - height * 0.4, 51, height * 0.4, white);
    for (const x of [1, 12, 36, 44]) {
      p(x, 36.5 - height, 6, height, white);
      p(x + 1, 36.5 - height, 3, 0.5, fade("#effdff", depth));
    }
    if (night) p(1, 36.5, 50, 0.5, fade("#88bcff", depth));
  }
  // A small stoneware vase, just outside the drawable panes.
  const glaze = mixHex(sc.wallTop, "#82a5a0", 0.59);
  const petal = mixHex(sc.wallTop, "#fff5e1", 0.28 + sc.sun * 0.66);
  p(-3, 37.5, 5.5, 0.5, oak);
  p(-2, 34, 4, 3.5, shade);
  p(-1.5, 33.5, 3, 3.5, glaze);
  p(-1.5, 32.5, 3, 1, top);
  p(-1, 34, 0.5, 2, rim);
  p(-0.5, 29, 0.5, 4, shade);
  p(0, 31, 1.5, 1, shade);
  p(1, 30.5, 1, 1, shade);
  p(-1, 27.5, 1.5, 3.5, petal);
  p(-2, 28.5, 3.5, 1.5, petal);
  p(-1, 28.5, 1.5, 1.5, mixHex(sc.wallBottom, "#eda552", 0.67));
}
