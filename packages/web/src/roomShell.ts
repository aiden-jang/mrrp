import { mixHex, type Scene } from "./hours.js";
import { lightMode, type Paint } from "./roomLighting.js";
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

export function shell(paint: Paint, scene: Scene) {
  const dawn = scene.lightPhase === "dawn";
  paint(-40, 0, 180, 48, dawn ? mixHex(scene.wallTop, "#ffd1ab", 0.22) : scene.wallTop);
  paint(-40, 39, 180, 9, mixHex(scene.wallBottom, "#896c57", 0.14));
  paint(-40, 39, 180, 0.5, mixHex(scene.wallBottom, scene.beamWarm, 0.23));
  for (const x of [-38, -17, 4, 25, 46, 67, 88, 109, 130]) {
    paint(x, 40, 0.5, 7, mixHex(scene.wallBottom, INK, 0.1));
    paint(x + 0.5, 40, 0.5, 7, mixHex(scene.wallBottom, scene.beamWarm, 0.08));
  }
  paint(-40, 47, 180, 1, mixHex(scene.wallBottom, INK, 0.22));
  paint(-40, 47, 180, 0.5, mixHex(scene.wallBottom, scene.beamWarm, 0.28));
  paint(-40, 48, 180, 32, scene.floorNear);
  paint(-40, 48, 180, 6, mixHex(scene.floorFar, dawn ? "#8b729d" : INK, dawn ? 0.24 : 0.08));
  paint(-40, 48, 180, 0.5, mixHex(scene.floorFar, INK, 0.2));
  const plaster = mixHex(scene.wallTop, scene.wallBottom, 0.14);
  for (const [x, y, width] of [
    [8, 9, 3],
    [38, 5, 2],
    [41, 30, 4],
    [19, 32, 2],
    [80, 7, 3],
  ] as const) {
    paint(x, y, width, 0.5, plaster);
    paint(x + 1, y + 0.5, width - 1, 0.5, plaster);
  }
}

export function floor(paint: Paint, scene: Scene) {
  const seam = mixHex(scene.floorNear, INK, 0.095);
  const edge = mixHex(scene.floorNear, scene.beamWarm, 0.05);
  const jointEdge = mixHex(scene.floorNear, scene.beamWarm, 0.03);
  const bands = [48, 51, 55, 61, 69, 79, 80];
  for (let band = 1; band < bands.length - 1; band++) {
    const y = bands[band]!;
    paint(-40, y, 180, 0.5, seam);
    paint(-40, y + 0.5, 180, 0.5, edge);
  }
  for (let band = 0; band < bands.length - 1; band++) {
    for (let y = bands[band]!; y < bands[band + 1]!; y += 0.5) {
      const depth = 0.62 + ((y - 48) / 32) * 0.55;
      for (const joint of [-90, -50, -10, 30, 70, 110, 150, 190]) {
        const x = Math.round((50 + (joint + (band % 2) * 20 - 50) * depth) * 2) / 2;
        if (x < -40 || x > 140) continue;
        paint(x, y, 0.5, 0.5, seam);
        paint(x + 0.5, y, 0.5, 0.5, jointEdge);
      }
    }
  }
  const grain = mixHex(scene.floorNear, INK, 0.032);
  for (const [x, y, width] of [
    [7, 53, 4],
    [35, 57, 6],
    [70, 58, 5],
    [13, 65, 7],
    [57, 66, 5],
    [86, 73, 8],
    [22, 75, 7],
    [46, 77, 5],
  ] as const) {
    paint(x, y, width, 0.5, grain);
    paint(x + 1, y + 0.5, Math.max(1, width - 3), 0.5, grain);
  }
}

export function joinery(paint: Paint, scene: Scene) {
  const seam = mixHex(scene.wallBottom, INK, 0.12);
  for (const x of [-38, -17, 4, 25, 46, 67, 88, 109, 130]) paint(x, 40, 0.5, 7, seam);
  paint(-40, 39, 180, 0.5, mixHex(scene.wallBottom, scene.beamWarm, 0.28));
  paint(-40, 47, 180, 1, mixHex(scene.wallBottom, INK, 0.22));
  paint(-40, 47, 180, 0.5, mixHex(scene.wallBottom, scene.beamWarm, 0.24));
}

export const poolScale = (scene: Scene) =>
  scene.lightPhase === "golden" ? 1.14 : scene.lightPhase === "dawn" ? 0.72 : 1;

const half = (value: number) => Math.round(2 * value) / 2;

// Transparent panes let the same patch of light cross the rug, its stitching and the floorboards.
export function sunlight(p: Paint, scene: Scene, beam: number, window: number, dull: boolean) {
  const mode = lightMode(scene.lightPhase);
  const night = mode === "night";
  const amber = mode === "amber";
  if (dull) {
    p(-40, 0, 180, 48, "#67789915");
    p(-40, 48, 180, 32, "#475a7417");
  } else if (amber) {
    p(-40, 0, 180, 48, "#ec7c3e22");
    p(-40, 48, 180, 32, "#892f281d");
  }
  p(-40, 0, 180, 4, night ? "#130d3017" : "#5b37240a");
  p(-40, 0, 180, 1.5, "#270e2411");
  if (!dull) {
    const spill = night ? "#7eb6ff15" : amber ? "#ffd08739" : "#fcf8ca24";
    const sun = night ? "#87b4ff26" : amber ? "#ffcf7099" : "#fff2af60";
    const edge = night ? "#bedfff21" : amber ? "#ffe39774" : "#fff4d751";
    const fade = night ? "#838add0b" : amber ? "#ffc0681d" : "#ffefb81a";
    const ray = night ? "#7898f710" : amber ? "#ffcd7340" : "#ffeaad26";
    for (let i = 0; i < 34; i++) {
      const y = 15 + i;
      const x = half(window - 20 - i * (amber ? 0.92 : 0.46));
      const width = 22 + half(i * 0.12);
      p(x - 2, y, width + 4, 1, fade);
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
      p(centre - reach - 1.5, y, reach * 2 + 3, 0.5, fade);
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
  p(32, 75, 45, 0.5, "#2a1c3225");
  p(31, 74, 3, 1, "#2a1c321f");
}

export function curtains(paint: Paint, scene: Scene, x: number, hem: number) {
  const cloth = mixHex(scene.wallTop, "#cbd2b7", scene.lightPhase === "night" ? 0.3 : 0.78);
  const shadow = mixHex(cloth, "#8f7655", 0.23);
  const fold = mixHex(cloth, scene.beamWarm, 0.15 + scene.sun * 0.12);
  const casing = mixHex("#806044", scene.wallBottom, 0.18);
  paint(x - 1, 3, 19, 13, mixHex(scene.wallBottom, INK, 0.22));
  paint(x - 5, 2, 27, 1 / 3, INK);
  paint(x - 5.5, 5 / 3, 2 / 3, 1, casing);
  paint(x + 21.5, 5 / 3, 2 / 3, 1, casing);
  for (const left of [x - 5, x + 17]) {
    paint(left, 3, 5, 14, cloth);
    paint(left, 3, 1 / 3, 13, shadow);
    paint(left + 1, 3, 2 / 3, 13, fold);
    paint(left + 3, 3, 1 / 3, 14, shadow);
    paint(left + 4, 3, 1 / 3, 13, fold);
    paint(left + 1 / 3, 17, 4, 1 / 3, shadow);
    paint(left + 1 + hem / 3, 17 + 1 / 3, 1, 1 / 3, cloth);
    paint(left + 3 - hem / 3, 17 + 1 / 3, 1, 1 / 3, cloth);
    paint(left, 13, 5, 1 / 3, mixHex(cloth, "#d2ad74", 0.45));
  }
  paint(x - 1, 15, 19, 1, casing);
  paint(x - 2, 16, 21, 1 / 3, mixHex(casing, scene.beamWarm, 0.3));
}

export function hangingPlant(paint: Paint, scene: Scene, x: number, seasonal: string) {
  const leaf = mixHex(seasonal, "#6e865f", 0.72);
  const light = mixHex(leaf, scene.beamWarm, 0.2);
  const dark = mixHex(leaf, "#3b4e38", 0.3);
  paint(x, 4, 0.5, 6, INK);
  paint(x - 2, 8, 0.5, 5, "#806044");
  paint(x + 2, 8, 0.5, 5, "#806044");
  paint(x - 3, 12, 6, 3, "#a9754e");
  paint(x - 2.5, 12, 5, 0.5, "#d6aa77");
  paint(x - 2, 15, 4, 1, "#6e4c38");
  for (const [dx, dy, width] of [
    [-6, -1, 4],
    [-3, -4, 5],
    [1, -5, 4],
    [3, -2, 5],
    [-5, 2, 4],
    [2, 1, 5],
    [-6, 6, 3],
    [3, 5, 4],
    [-5, 10, 3],
  ] as const) {
    paint(x + dx + 0.5, 11 + dy, width - 1, 0.5, leaf);
    paint(x + dx, 11.5 + dy, width, 1, leaf);
    paint(x + dx + 0.5, 12.5 + dy, width - 1, 0.5, dark);
    paint(x + dx + 1, 11.5 + dy, 1, 0.5, light);
    paint(x + dx + (dx < 0 ? 0 : width - 1), 11 + dy, 1, 0.5, light);
  }
  paint(x - 4, 13, 0.5, 9, dark);
  paint(x + 4, 12, 0.5, 6, dark);
}

export function plantPalette(scene: Scene, seasonal: string) {
  const leaf = mixHex(seasonal, "#6f865f", 0.72);
  return {
    g: leaf,
    l: mixHex(leaf, scene.beamWarm, 0.2),
    s: mixHex(leaf, "#344332", 0.3),
    d: "#ad774f",
    f: "#d3a16f",
    c: "#79513b",
    w: INK,
  };
}
