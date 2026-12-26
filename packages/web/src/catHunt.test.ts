import { describe, expect, it } from "vitest";
import { createLaserHunt, toyAt } from "./catToys.js";

describe("the last stride", () => {
  it.each([
    ["yarn", 23, 1210],
    ["catnip", 46, 840],
    ["mouse", 23, 1630],
  ] as const)("freezes, ticks, rocks twice and springs within reach of the %s", (kind, x, leap) => {
    const frame = (offset: number) => toyAt({ kind, start: 0 }, leap + offset, x)!;
    expect(frame(-530).moment?.hip).toBe(0);
    expect(frame(-420).moment?.curl).toBeGreaterThan(0);
    expect(Math.sign(frame(-260).moment!.hip!)).toBe(-Math.sign(frame(-80).moment!.hip!));
    expect(frame(100).pose).toBe("pounce");
    expect(frame(100).lift).toBeGreaterThan(0);
    expect(toyAt({ kind, start: 0 }, leap + 100, 78)?.pose).not.toBe("pounce");
  });

  it("checks under a paw as the mouse escapes, without pouncing across the gap", () => {
    const sample = toyAt({ kind: "mouse", start: 0 }, 6230, 80)!;
    expect(sample.pose).not.toBe("pounce");
    expect(sample.moment?.paw?.y).toBeLessThan(-3);
    expect(sample.moment?.gazeY).toBeGreaterThan(0);
  });

  it("changes direction immediately during a drag and commits only to a stopped, reachable light", () => {
    const track = createLaserHunt();
    const dot = { x: 85, y: 64 };
    expect(track(0, dot, 50)?.goal).toBeGreaterThan(65);
    expect(track(400, { ...dot, x: 19 }, 70)?.goal).toBeLessThan(30);
    expect(track(700, dot, 55)?.pose).not.toBe("pounce");
    expect(track(900, dot, 78)?.pose).not.toBe("pounce");
    expect(track(1550, dot, 78)?.pose).toBe("pounce");
    expect(track(1590, { ...dot, x: 11 }, 78)?.pose).not.toBe("pounce");
    expect(track(1600, null, 78)).toBeNull();
    track(1700, { ...dot, y: 51 }, 78);
    expect(track(2330, { ...dot, y: 51 }, 78)?.pose).not.toBe("pounce");
  });
});
