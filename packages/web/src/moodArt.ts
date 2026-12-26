import { mixHex, type Scene } from "./hours.js";
import type { roomPainter } from "./roomPainter.js";

type Brush = ReturnType<typeof roomPainter>;

export function restingSpot({ rect, px, dither }: Brush, sc: Scene, kx: number, floor: number, ink: string) {
  const ky = floor + 19 + (sc.inBed ? 6 : 0);
  const right = kx + 11;
  if (sc.moodVisual === "warm-pool") {
    const warmth = mixHex(sc.floorNear, "#f3c985", 0.62);
    // prettier-ignore
    for (const [dy, width] of [[-1, 16], [0, 24], [1, 28], [2, 24], [3, 16]] as const) {
      rect(kx - (width >> 1), ky + dy, width, 1, warmth);
    }
    rect(right, floor + 17, 8, 1, mixHex(sc.floorNear, ink, 0.2));
    rect(right - 1, floor + 14, 10, 3, "#c99291");
    rect(right + 1, floor + 13, 6, 1, "#ddb0a8");
    px(right + 1, floor + 15, "#b77b7d");
    px(right + 6, floor + 15, "#b77b7d");
  } else if (sc.moodVisual === "quilt") {
    const left = kx - 14;
    rect(left + 1, ky - 2, 26, 5, "#b68486");
    rect(left, ky - 1, 28, 3, "#b68486");
    dither(left + 2, ky + 1, 24, 1, "#d5aaa0");
    for (const x of [left + 2, left + 7, left + 20, left + 25]) px(x, ky + 3, "#9d7077");
  } else if (sc.moodVisual === "blanket") {
    const cloth = mixHex(sc.floorNear, "#9c7799", 0.72);
    rect(kx - 8, ky - 2, 16, 3, mixHex(cloth, ink, 0.22));
    rect(kx - 7, ky - 2, 14, 2, cloth);
  } else if (sc.moodVisual === "throw") {
    const edge = mixHex(sc.floorNear, "#765d82", 0.7);
    const cloth = mixHex(sc.floorNear, "#b58ca4", 0.72);
    rect(kx + 5, ky - 3, 11, 5, edge);
    rect(kx + 4, ky - 2, 13, 3, cloth);
    px(kx + 6, ky - 1, mixHex(cloth, sc.beamWarm, 0.25));
    px(kx + 14, ky + 2, edge);
    rect(right, ky - 3, 9, 2, "#d3aaa0");
    rect(right + 1, ky - 5, 7, 4, "#e2c0b4");
    px(right + 1, ky - 4, "#bc8d8b");
    px(right + 7, ky - 3, "#bc8d8b");
  }
}

export function cover({ rect, px }: Brush, sc: Scene, kx: number, y: number, ink: string) {
  if (sc.moodVisual === "blanket") {
    const blanket = mixHex(sc.floorNear, "#9c7799", 0.72);
    const hem = mixHex(blanket, ink, 0.22);
    rect(kx - 7, y - 6, 15, 5, hem);
    rect(kx - 6, y - 6, 13, 4, blanket);
    for (const x0 of [kx - 5, kx - 1, kx + 3]) px(x0, y - 3, mixHex(blanket, sc.beamWarm, 0.24));
  } else if (sc.moodVisual === "quilt") {
    const rose = mixHex(sc.floorNear, "#c78591", 0.7);
    const sage = mixHex(sc.floorNear, "#83966f", 0.68);
    rect(kx - 7, y - 6, 15, 5, ink);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 13; col++) {
        px(kx - 6 + col, y - 6 + row, (Math.floor(col / 3) + Math.floor(row / 2)) % 2 === 0 ? rose : sage);
      }
    }
    px(kx - 7, y - 1, rose);
    px(kx + 7, y - 1, sage);
  }
}
