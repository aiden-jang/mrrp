import { describe, expect, it } from "vitest";
import { createCatMoments, type CatCue } from "./catMoments.js";

const room = { x: 45, asleep: false, loaf: false, busy: false, reduced: false, side: null };
const welcome: CatCue = { at: 0, kind: "welcome" };

describe("small things Bean notices", () => {
  it("starts with the ear, remembers the habit at arrival, then settles", () => {
    const sample = createCatMoments();
    const greeting = { ...welcome, trait: "petted" as const };
    const first = sample(150, greeting, room)!;
    expect(first.ear).toBe(-1);
    expect(Math.abs(first.dx)).toBe(0);
    expect(sample(900, { ...welcome, trait: "fed" }, room)?.fan).toBeLessThan(0);
    expect(sample(1900, greeting, room)).toBeNull();
  });

  it("gives each welcome a distinct silhouette", () => {
    const at = (trait: CatCue["trait"], t: number) => createCatMoments()(t, { ...welcome, trait }, room);
    expect(at(null, 1000)?.dy).toBeLessThan(0);
    expect(at("brushed", 990)?.shoulder).toBeGreaterThan(1);
    expect(at("accompanied", 990)?.paw?.x).toBeLessThan(-7);
    expect(at("photographed", 990)).toMatchObject({ closed: true, square: 1, gaze: 0 });
    expect([490, 680, 870, 1400].map((t) => at("fed", t)?.dy)).toEqual([1, 0, 1, -1]);
  });

  it("leaves a pause after a sustained pet, turns the opposite cheek once, and yields on contact", () => {
    const sample = createCatMoments();
    const held = { ...room, side: 1 };
    sample(0, null, held);
    expect(sample(250, null, room)).toBeNull();
    expect(sample(720, null, room)).toBeNull();
    sample(800, null, { ...held, side: -1 });
    sample(2100, null, held);
    sample(2200, null, room);
    expect(sample(2390, null, room)).toBeNull();
    expect(sample(2600, null, room)?.dx).toBeGreaterThan(0);
    expect(sample(3040, null, room)).toMatchObject({ closed: true, tilt: -1 });
    expect(sample(3050, null, held)).toBeNull();
    expect(sample(3110, null, room)).toBeNull();
    expect(sample(3600, null, room)).toBeNull();
  });

  it("looks down after the bead, then wipes her nose unless the lights take over", () => {
    const sample = createCatMoments();
    const drop: CatCue = { at: 0, kind: "drop", x: 57, y: 12 };
    expect(sample(150, drop, room)).toMatchObject({ gaze: 1, tilt: 0 });
    expect(sample(900, { ...drop, y: 31 }, room)?.tilt).toBeGreaterThan(0);
    expect(createCatMoments()(2310, drop, room)?.paw?.y).toBeLessThan(-9);
    const lights: CatCue = { at: 1250, kind: "lights" };
    expect(sample(1500, lights, room)?.shine).toBe(true);
    expect(sample(2240, lights, room)).toMatchObject({ closed: true, pose: "loaf" });
    expect(sample(2530, lights, room)).toMatchObject({ tuck: [1, 0] });
    expect(sample(3020, lights, room)).toMatchObject({ tuck: [1, 1] });
    expect(sample(3250, lights, room)).toBeNull();
    expect(createCatMoments()(1500, lights, { ...room, asleep: true })).toBeNull();
  });

  it("cancels a missed opportunity for good, including live preference and visibility changes", () => {
    for (const state of [{ busy: true }, { reduced: true }, { resuming: true }, { side: 0 }]) {
      const sample = createCatMoments();
      sample(0, welcome, room);
      expect(sample(300, welcome, { ...room, ...state })).toBeNull();
      expect(sample(1100, welcome, room)).toBeNull();
      expect(sample(1250, { ...welcome, at: 1200 }, room)).not.toBeNull();
    }
  });

  it("lets the firefly have just one ear when she's curled up", () => {
    const visitor: CatCue = { at: 0, kind: "firefly", x: 60 };
    const cat = { ...room, loaf: true, asleep: true };
    expect(createCatMoments()(430, visitor, cat)).toMatchObject({
      pose: "loaf",
      closed: true,
      ear: 1,
      dx: 0,
    });
  });
});
