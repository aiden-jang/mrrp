import { describe, expect, it } from "vitest";
import { sceneFor } from "./hours.js";
import { project } from "./roomGeometry.js";
import { curtains, glassWeather, lightFinish, windowSill, windowSky, type Paint } from "./roomLighting.js";
import { sunlight } from "./roomShell.js";

const scene = (hour: number) => sceneFor({ tz: "UTC", homeHour: 18 }, Date.UTC(2026, 3, 2, hour));

function capture(draw: (paint: Paint) => void) {
  const strokes: Parameters<Paint>[] = [];
  draw((...stroke) => strokes.push(stroke));
  return strokes;
}

const sky = (hour: number, lunar = 4, dull = false, x = 60, t = 0, reduce = false) =>
  capture((p) => windowSky(p, scene(hour), x, "#708293", dull, lunar, t, reduce));

describe("light through the four panes", () => {
  it.each([6, 12, 18, 21, 23])("keeps the view inside the moving frame at %i:00", (hour) => {
    for (const x of [58, 60, 62]) {
      const strokes = sky(hour, 4, false, x);
      expect(strokes.length).toBeGreaterThan(6);
      for (const [px, py, w, h] of strokes) {
        const left = Math.round((px - x - 1) * 6);
        const top = Math.round((py - 5) * 6);
        const right = left + Math.round(w * 6);
        const bottom = top + Math.round(h * 6);
        expect(left >= 0 && right <= 90 && top >= 0 && bottom <= 54).toBe(true);
        const post = left >= 42 && right <= 48;
        const rail = top >= 24 && bottom <= 30;
        const pane = (right <= 42 || left >= 48) && (bottom <= 24 || top >= 30);
        expect(post || rail || pane).toBe(true);
      }
    }
  });

  it("keeps the full lunar cycle visible when the sleeping cat brings the camera left", () => {
    const moon = (lunar: number) => sky(23, lunar).filter((s) => s[4] === "#f4e6b8");
    expect(moon(0)).toHaveLength(0);
    expect(moon(1).length).toBeGreaterThan(0);
    expect(moon(1)).toHaveLength(moon(7).length);
    for (const phase of [1, 7]) {
      const arc = moon(phase);
      expect(new Set(arc.map(([x]) => x)).size).toBeGreaterThan(1);
      expect(arc[0]![0]).toEqual(arc.at(-1)![0]);
    }
    expect(moon(4).length).toBeGreaterThan(moon(1).length);
    for (const [x, y, w] of moon(4)) expect(project("window", x + w, y).x).toBeLessThanOrEqual(80);
  });

  it("dims all four panes under cloud without hiding the lit buildings or the lamp", () => {
    const night = sky(23, 4, true);
    expect(night.filter((s) => s[4] === "#70829388")).toHaveLength(4);
    expect(night.some((s) => s[4] === "#ffc269")).toBe(true);
    expect(night.some((s) => s[4] === "#f4e6b8")).toBe(false);
    const light = (hour: number) => capture((p) => lightFinish(p, scene(hour), true, 0, false));
    expect(light(23).some((s) => s[4] === "#ffe8a0")).toBe(true);
    expect(light(12).some((s) => s[4] === "#ffe8a0")).toBe(false);
  });

  it("clips drifting snow and falling rain at the woodwork", () => {
    for (const rain of [false, true]) {
      for (let t = 0; t < 18000; t += 183) {
        const strokes = capture((p) => glassWeather(p, 62, "#708293", rain, !rain, t, false));
        expect(strokes.length).toBeGreaterThan(0);
        for (const [x, y, w, h] of strokes) {
          const left = Math.round((x - 63) * 6);
          const top = Math.round((y - 5) * 6);
          const right = left + Math.round(w * 6);
          const bottom = top + Math.round(h * 6);
          expect((left >= 0 && right <= 42) || (left >= 48 && right <= 90)).toBe(true);
          expect((top >= 0 && bottom <= 24) || (top >= 30 && bottom <= 54)).toBe(true);
        }
      }
    }
  });

  it("keeps the lamp on the moving cabinet and the motes in the beam", () => {
    const strokes = (hour: number, shift: number) =>
      capture((p) => lightFinish(p, scene(hour), false, 3200, false, shift));
    const lampBase = (hour: number, shift: number) => strokes(hour, shift).find((s) => s[4] === "#693e35");
    const base = lampBase(12, 0);
    expect(base).toBeDefined();
    expect(lampBase(23, 0)).toEqual(base);
    expect(lampBase(23, 2)![0]).toBe(base![0] + 2);
    const motes = (shift: number) => strokes(12, shift).filter(([, y]) => y > 41);
    expect(motes(0).length).toBeGreaterThan(0);
    expect(motes(0)).toEqual(motes(2));
  });

  it("lets swallows cross occasionally in clear daylight", () => {
    const birds = (dull: boolean, reduce = false) => {
      let sightings = 0;
      for (let t = 0; t < 49000; t += 1000) {
        if (sky(12, 4, dull, 60, t, reduce).some((s) => s[4] === "#597680")) sightings++;
      }
      return sightings;
    };
    const sightings = birds(false);
    expect(sightings).toBeGreaterThan(2);
    expect(sightings).toBeLessThan(8);
    expect(birds(true)).toBe(0);
    expect(birds(false, true)).toBe(0);
  });

  it("holds each moving layer still when motion is reduced, including weather on a tapped window", () => {
    const sc = scene(12);
    const layers = (t: number, reduce: boolean) => [
      sky(12, 4, false, 60, t, reduce),
      sky(23, 4, false, 60, t, reduce),
      capture((p) => curtains(p, sc, 60, t, reduce)),
      capture((p) => lightFinish(p, sc, false, t, reduce)),
      capture((p) => glassWeather(p, 60, "#708293", true, false, t, reduce)),
      capture((p) => glassWeather(p, 60, "#708293", false, true, t, reduce)),
    ];
    expect(layers(0, true)).toEqual(layers(15200, true));
    const start = layers(0, false);
    layers(2800, false).forEach((layer, i) => expect(layer).not.toEqual(start[i]));
  });

  it("keeps sill details out of the drawing space in each weather state", () => {
    const sc = scene(12);
    for (const [rain, snow] of [
      [false, false],
      [true, false],
      [false, true],
    ] as const) {
      const sill = capture((p) => windowSill(p, sc, 60, "#708293", rain, snow));
      expect(sill.some(([, y]) => y < 14)).toBe(true);
      for (const [x, y, w] of sill) expect(x + w <= 61 || y >= 14).toBe(true);
    }
  });

  it("casts a translucent split beam that moves across the rug and fades out in rain", () => {
    const panes = (hour: number, dull = false) => {
      const sc = scene(hour);
      return capture((p) => sunlight(p, sc, Math.round(sc.beam * 100), 79.5, dull)).filter(
        ([, y, w, h]) => y === 65 && h === 0.5 && w > 6 && w < 30,
      );
    };
    const morning = panes(9);
    expect(morning).toHaveLength(2);
    expect(morning[0]![0] + morning[0]![2]).toBeLessThan(morning[1]![0]);
    expect(morning[0]![0]).toBeLessThan(panes(15)[0]![0]);
    const golden = panes(18);
    expect(golden).toHaveLength(2);
    expect(golden[0]![4]).toMatch(/^#[a-f0-9]{8}$/);
    expect(golden[0]![4]).not.toBe(morning[0]![4]);
    expect(panes(18, true)).toHaveLength(0);
  });
});
