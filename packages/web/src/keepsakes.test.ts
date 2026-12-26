import { describe, expect, it } from "vitest";
import { sceneFor } from "./hours.js";
import { books, keepsakes, newLeaves } from "./roomShell.js";
import { project, propBounds } from "./roomGeometry.js";
import type { Paint } from "./roomLighting.js";
import { seasonalPlantColors, type Season } from "./season.js";

const scene = sceneFor({ tz: "UTC", homeHour: 18 }, Date.UTC(2026, 3, 2, 10));

function collect(draw: (paint: Paint) => void) {
  const strokes: Parameters<Paint>[] = [];
  draw((...stroke) => strokes.push(stroke));
  return strokes;
}

const memories = (months: number, named: boolean, season: Season = "spring") =>
  collect((p) => keepsakes(p, scene, season, months, named));

describe("small changes as the room ages", () => {
  it("adds a postcard for each of the first months and keeps the picture frame free", () => {
    const gallery = (months: number) => memories(months, false).filter(([, y]) => y >= 12 && y < 32);
    expect(gallery(0)).toEqual([]);
    for (const month of [1, 2, 3]) {
      const strokes = gallery(month);
      expect(strokes.length).toBeGreaterThan(gallery(month - 1).length);
      for (const [x, , w] of strokes) expect(x + w).toBeLessThan(16);
    }
    expect(gallery(12)).toEqual(gallery(3));
  });

  it("stitches the bear only when both have called her", () => {
    const original = memories(0, false);
    const named = memories(0, true);
    const additions = named.slice(original.length);
    expect(additions.length).toBeGreaterThan(0);
    for (const [x, y, w, h] of additions) {
      expect(x >= 85 && x + w <= 96 && y >= 64 && y + h <= 70).toBe(true);
    }
  });

  it("keeps the books on the cabinet and clear of the mug", () => {
    const shelf = propBounds("shelf", 80, 24, 16, 4);
    const strokes = collect((p) => books(p, scene, 0));
    expect(strokes.length).toBeGreaterThan(0);
    for (const [x, y, w, h] of strokes) {
      const point = project("shelf", x, y);
      expect(point.x).toBeGreaterThanOrEqual(34);
      expect(point.x + w).toBeLessThanOrEqual(shelf.x + shelf.w);
      expect(point.y).toBeGreaterThanOrEqual(shelf.y);
      expect(point.y + h).toBeLessThanOrEqual(40);
    }
  });

  it.each(["spring", "summer", "autumn", "winter"] as const)("keeps %s growth in reach", (season) => {
    const plant = propBounds("plant", 87, 35, 10, 13);
    const { leaf } = seasonalPlantColors(season);
    const growth = (months: number) => collect((p) => newLeaves(p, scene, leaf, months, 0, season));
    expect(growth(3).length).toBeGreaterThan(growth(0).length);
    expect(growth(8).length).toBeGreaterThan(growth(3).length);
    for (const [x, y, w, h] of growth(8)) {
      expect(x >= plant.x && x + w <= plant.x + plant.w).toBe(true);
      expect(y >= plant.y && y + h <= plant.y + plant.h).toBe(true);
    }
  });
});
