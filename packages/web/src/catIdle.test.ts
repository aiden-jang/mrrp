import { describe, expect, it } from "vitest";
import { createCatIdle } from "./catIdle.js";
import { contactShadow, glassSeasons, pawDust } from "./roomLife.js";
import type { Paint } from "./roomLighting.js";

const alone = {
  mood: null,
  company: false,
  returning: false,
  greeting: false,
  gift: null,
  kept: null,
  receiving: false,
  sleepy: 0.1,
  busy: false,
  reduced: false,
};

describe("between visits", () => {
  it("greets a return once and settles back into the same seat", () => {
    const sample = createCatIdle();
    const back = { ...alone, returning: true };
    sample(0, alone);
    expect(sample(200, back)?.action).toBe("hello");
    expect(sample(1040, back)?.heart).toBeGreaterThan(0.7);
    expect(sample(1850, back)).toBeNull();
    expect(sample(3010, back)).toBeNull();
  });

  it("looks at a new present, hops, closes her eyes and settles without replaying on refresh", () => {
    const sample = createCatIdle();
    const old = { ...alone, gift: "leaf-1" };
    expect(sample(0, old)).toBeNull();
    const fresh = { ...old, gift: "leaf-2" };
    expect(sample(90, fresh)?.gaze).toBe(-1);
    expect(sample(660, fresh)?.lift).toBe(2.5);
    expect(sample(1120, fresh)?.blink).toBe(true);
    expect(sample(2030, fresh)).toBeNull();
    expect(sample(2090, { ...fresh, kept: 8 })?.action).toBe("treasure");
  });

  it("waits for a treat to finish and gives up the moment if a game takes over", () => {
    const sample = createCatIdle();
    sample(0, { ...alone, busy: true, receiving: true });
    expect(sample(1800, { ...alone, busy: true })).toBeNull();
    expect(sample(1900, alone)?.action).toBe("treasure");
    expect(sample(2200, { ...alone, busy: true })).toBeNull();
    expect(sample(2500, alone)).toBeNull();
    sample(3200, { ...alone, busy: true, greeting: true });
    expect(sample(6500, alone)?.action).toBe("listen");
  });

  it("times the sleepy yawn from the mood change with the lids closing first", () => {
    const sample = createCatIdle();
    const tired = { ...alone, mood: "tired" as const };
    sample(0, alone);
    sample(8500, tired);
    expect(sample(10300, tired)?.action).toBe("yawn");
    expect(sample(10550, tired)).toMatchObject({ blink: true, jaw: 0 });
    expect(sample(11260, tired)).toMatchObject({ blink: true, jaw: 3 });
    expect(sample(12000, tired)).toMatchObject({ blink: true, jaw: 0 });
    expect(sample(12300, tired)).toMatchObject({ blink: false, jaw: 0 });
  });

  it("flips one ear twice, then nestles with company", () => {
    const sample = createCatIdle();
    const here = { ...alone, company: true };
    sample(0, here);
    expect([5100, 5250, 5400, 5550, 5740].map((t) => sample(t, here)?.ear || 0)).toEqual([0, -2, 0, -1, 0]);
    expect(sample(13400, here)?.action).toBe("nestle");
    expect(sample(14200, here)?.curl).toBeGreaterThan(0);
  });

  it("chooses a loaf tuck, pauses between paws and skips its last two choices", () => {
    const sample = createCatIdle(() => 0.4);
    const here = { ...alone, loaf: true, hour: 12 };
    sample(0, here);
    expect(sample(5100, here)?.action).toBe("listen");
    expect(sample(13400, here)?.action).toBe("tuck");
    expect(sample(24400, here)?.action).toBe("groom");
    expect(sample(35400, here)?.action).toBe("listen");
  });

  it("leaves time for doing nothing and only turns an ear in deep sleep", () => {
    const sample = createCatIdle(() => 0.99);
    const night = { ...alone, sleepy: 1, nearby: 8, loaf: true };
    sample(0, night);
    sample(5100, night);
    expect(sample(5750, night)).toMatchObject({ action: "sleepEar", ear: 2, blink: true, lift: 0 });
    expect(sample(13400, night)).toBeNull();
    expect(sample(26800, night)).toBeNull();
    expect(sample(40800, { ...night, resuming: true })).toBeNull();
  });

  it("keeps the room still under reduced motion", () => {
    const sample = createCatIdle();
    for (const t of [0, 80, 980, 6200, 31100]) {
      expect(
        sample(t, { ...alone, reduced: true, returning: true, greeting: true, gift: String(t) }),
      ).toBeNull();
    }
  });
});

describe("light on the floor and sill", () => {
  function record() {
    const marks: Parameters<Paint>[] = [];
    const paint: Paint = (...mark) => marks.push(mark);
    return { paint, marks };
  }
  it("keeps the contact edge beneath the paws only while grounded", () => {
    const grounded = record();
    const jumping = record();
    contactShadow(grounded.paint, 50, 67, 18, 0, -2);
    contactShadow(jumping.paint, 50, 67, 18, 3, -2);
    const above = ([, y]: Parameters<Paint>) => y < 67;
    expect(grounded.marks.filter(above)).toHaveLength(2);
    expect(jumping.marks.some(above)).toBe(false);
    expect(jumping.marks.length).toBeGreaterThan(0);
  });
  it("lets dust settle and leaves the edges of the rug alone", () => {
    const { paint, marks } = record();
    pawDust(paint, 50, 67, 300, 0.8);
    pawDust(paint, 50, 67, 900, 0.8);
    pawDust(paint, 14, 67, 300, 0.8);
    pawDust(paint, 55, 67, 300, 0);
    expect(marks).toHaveLength(2);
    expect(marks.every(([, y]) => y < 67)).toBe(true);
  });
  it("freezes petals on reduced motion and leaves the sash clear", () => {
    for (const t of [0, 300, 2400, 7400, 11000]) {
      const a = record(),
        b = record();
      glassSeasons(a.paint, 60, "spring", t, true);
      glassSeasons(b.paint, 60, "spring", 0, true);
      expect(a.marks).toEqual(b.marks);
      expect(a.marks.length).toBeGreaterThan(0);
      const live = record();
      glassSeasons(live.paint, 60, "autumn", t, false);
      for (const [x, y, w, h] of live.marks) {
        expect(x + w <= 68 || x >= 69).toBe(true);
        expect(y + h <= 9 || y >= 10).toBe(true);
      }
    }
  });
});
