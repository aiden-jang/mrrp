import { WINDOW_HEIGHT, WINDOW_WIDTH, type WindowStroke } from "./types.js";
import { project } from "./roomGeometry.js";
import type { Paint } from "./roomLighting.js";

type Ink = WindowStroke["ink"];
type Run = { x: number; y: number; width: number; ink: Ink };
const day = { ink: "#4a3520", rose: "#ae355b", leaf: "#234f35" };
const night = { ink: "#fff3d1", rose: "#ffadbb", leaf: "#c8fba2" };

// Give each quadrant its own pane so even a single dot at the keyboard cursor clears the sash.
function panePixel(value: number, size: number, pane: number) {
  const half = size / 2;
  const offset = value >= half ? pane + 3 : 0;
  return offset + Math.round(((value % half) * (pane - 1.5) * 2) / (half - 1)) / 2;
}

export function projectDrawing(strokes?: WindowStroke[]): Run[] {
  if (!strokes?.length) return [];
  // Collapse overlapping strokes once per drawing. The draw loop only visits visible runs.
  const grid = new Array<Ink | undefined>(WINDOW_WIDTH * WINDOW_HEIGHT);
  for (const { points, ink } of strokes) {
    for (const [index, [x, y]] of points.entries()) {
      const [a, b] = points[index - 1] ?? [x, y];
      const steps = Math.max(1, Math.abs(x - a), Math.abs(y - b));
      for (let i = 0; i <= steps; i++) {
        const sx = Math.round(a + ((x - a) * i) / steps);
        const sy = Math.round(b + ((y - b) * i) / steps);
        grid[sy * WINDOW_WIDTH + sx] = ink;
      }
    }
  }
  const runs: Run[] = [];
  for (let row = 0; row < WINDOW_HEIGHT; row++) {
    for (let col = 0; col < WINDOW_WIDTH; col++) {
      const ink = grid[row * WINDOW_WIDTH + col];
      if (!ink) continue;
      const x = panePixel(col, WINDOW_WIDTH, 21);
      while ((col + 1) % (WINDOW_WIDTH / 2) && grid[row * WINDOW_WIDTH + col + 1] === ink) col++;
      runs.push({
        x,
        y: panePixel(row, WINDOW_HEIGHT, 12),
        width: panePixel(col, WINDOW_WIDTH, 21) - x + 1.5,
        ink,
      });
    }
  }
  return runs;
}

export function paintWindowArt(rect: Paint, runs: Run[], wx: number, dark: boolean) {
  if (!runs.length) return;
  const { x, y } = project("window", wx + 1, 5);
  const palette = dark ? night : day;
  for (const run of runs) {
    rect(x + run.x, y + run.y + 1, run.width, 0.5, dark ? "#1e223ac0" : "#ffe8bcdd");
  }
  for (const run of runs) rect(x + run.x, y + run.y, run.width, 1, palette[run.ink]);
}
