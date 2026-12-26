import { describe, expect, it } from "vitest";
import { sceneFor } from "./hours.js";
import { project } from "./roomGeometry.js";
import { curtains, glassWeather, lightFinish, windowSill, windowSky, type Paint } from "./roomLighting.js";
import { bedPalette } from "./roomPolish.js";
import { sunlight } from "./roomShell.js";
import { RoomWeather, paintBead, paintVisitor, rainBead, type WeatherFrame } from "./roomWeather.js";
import type { Season } from "./season.js";
import type { Sky } from "./types.js";
import { windowGlass } from "./windowGlass.js";

const input = { season: "spring" as Season, reduce: false, magic: false, resuming: false, moon: 4 };
const clock = { tz: "UTC", homeHour: 18 };
const noon = Date.UTC(2028, 2, 2, 12);
const scene = (hour: number) => sceneFor(clock, Date.UTC(2028, 2, 2, hour));

function record(paint: (rect: Paint) => void) {
  const strokes: Parameters<Paint>[] = [];
  paint((...row) => {
    if (row[4]) strokes.push(row);
  });
  return strokes;
}

function render(weather: WeatherFrame, hour: number, sky: Sky, reduce = false) {
  const sc = scene(hour);
  const { time } = weather;
  const rain = sky === "rain",
    snow = sky === "snow",
    dull = sky !== "clear";
  const glass = windowGlass(sc, rain, snow, weather);
  return record((p) => {
    sunlight(p, sc, sc.beam * 100, 78, dull, weather);
    curtains(p, sc, 60, time, reduce, weather);
    windowSky(p, sc, 60, glass, dull, 4, time, reduce, weather);
    glassWeather(p, 60, glass, rain, snow, time, reduce, weather);
    windowSill(p, sc, 60, glass, rain, snow, weather);
    lightFinish(p, sc, dull, time, reduce, 0, weather);
  });
}

describe("the forecast in the room", () => {
  it("blends for eight seconds and retargets from the currently painted image", () => {
    const c = new RoomWeather();
    c.at(0, "clear", input);
    const first = c.at(10, "rain", input);
    expect(first.clear).toBe(1);
    const halfway = c.at(4010, "rain", input);
    expect(halfway.clear).toBeCloseTo(0.5);
    expect(halfway.rain).toBeCloseTo(0.5);
    const next = c.at(4010, "snow", input);
    expect(render(next, 18, "snow")).toEqual(render(halfway, 18, "rain"));
    const settled = c.at(12010, "snow", input);
    expect(settled).toMatchObject({ clear: 0, rain: 0, snow: 1, frost: 1 });
    expect(settled.wet).toBeGreaterThan(0);
    expect(c.at(16010, "snow", input).wet).toBe(0);
  });

  it("dries the boards and melts the snow after visible precipitation stops", () => {
    for (const sky of ["rain", "snow"] as const) {
      const c = new RoomWeather();
      c.at(0, sky, input);
      c.at(100, "clear", input);
      const residual = c.at(8100, "clear", input);
      expect(residual[sky]).toBe(0);
      const trace = sky === "rain" ? "wet" : "frost";
      expect(residual[trace]).toBeGreaterThan(0);
      expect(residual[trace]).toBeLessThan(1);
      const wetPane = (w: WeatherFrame) =>
        record((p) => glassWeather(p, 60, "#ccdddd", false, false, 0, false, w));
      if (sky === "rain") expect(wetPane(residual)).toHaveLength(6);
      const dry = c.at(12100, "clear", input);
      expect(dry[trace]).toBe(0);
      expect(wetPane(dry)).toHaveLength(0);
    }
  });

  it("keeps the plant trick separate and snaps to current weather on resume or a motion change", () => {
    const c = new RoomWeather();
    c.at(0, "clear", input);
    expect(c.at(500, "clear", { ...input, magic: true }).rain).toBe(1);
    expect(c.at(7400, "clear", input)).toMatchObject({ clear: 1, wet: 0 });
    expect(c.at(9500, "rain", { ...input, resuming: true })).toMatchObject({ rain: 1, wet: 1 });
    expect(c.at(9600, "cloud", { ...input, reduce: true })).toMatchObject({ cloud: 1, wet: 0 });
  });

  it("renders four different skies in all five phases, with no movement when reduced", () => {
    for (const hour of [6, 12, 18, 21, 23]) {
      const stills = new Set<string>();
      for (const sky of ["rain", "cloud", "snow", "clear"] as const) {
        const c = new RoomWeather();
        const draw = (t: number) => render(c.at(t, sky, { ...input, reduce: true }), hour, sky, true);
        const first = draw(1);
        expect(draw(16500)).toEqual(first);
        stills.add(JSON.stringify(first));
      }
      expect(stills.size).toBe(4);
    }
  });

  it("keeps rain reflections tied to actual paired lights and moon edges tied to the phase", () => {
    const c = new RoomWeather();
    const sill = (paired: boolean) =>
      record((p) =>
        windowSill(p, scene(22), 60, "#546373", true, false, c.at(100, "rain", { ...input, paired })),
      );
    expect(sill(false).some((s) => s[4] === "#fff5af")).toBe(false);
    expect(sill(true).filter((s) => s[4] === "#fff5af")).toHaveLength(2);
    c.at(200, "clear", { ...input, resuming: true });
    expect(c.rim("#fffdf0", true, 0, "#fffbee")).toBeTruthy();
    c.at(201, "clear", { ...input, moon: 0 });
    expect(c.rim("#fffdf0", true, 0, "#fffbee")).toBeNull();
  });

  it("adds a chin bounce and warms only the blanket trim on snowy nights", () => {
    const c = new RoomWeather();
    const snow = c.at(0, "snow", input);
    const palette = { d: "#333344", f: "#e38951", b: "#ccb671" };
    const dry = bedPalette(palette, scene(22));
    const lit = bedPalette(palette, scene(22), snow);
    expect(lit.f).toBe(dry.f);
    expect(lit.h).not.toBe(dry.h);
    expect(record((p) => c.chin(p, "sit", 45, 67, false))).toHaveLength(2);
    expect(record((p) => c.chin(p, "sit", 45, 67, true))).toHaveLength(0);
  });

  it("gives each season a different stitched curtain tie", () => {
    const ties = (["spring", "summer", "autumn", "winter"] as const).map((season) => {
      const w = new RoomWeather().at(0, "clear", { ...input, season });
      return JSON.stringify(record((p) => curtains(p, scene(12), 60, 0, true, w)));
    });
    expect(new Set(ties).size).toBe(4);
  });
});

describe("visits on the room clock", () => {
  function visitClock(night = false, season: Season = "spring", sky: Sky = "clear") {
    const c = new RoomWeather();
    return (t: number, blocked = false, resume = false, reduce = false) => {
      const w = c.at(t, sky, { ...input, season, resuming: resume, reduce });
      const visitor = c.visit(t, noon + t, night, blocked);
      return { w, visitor, art: () => record((p) => paintVisitor(p, 60, w, visitor)) };
    };
  }

  it.each([30, 60, 144])("visits once, hops and holds a tilt for half a second at %i Hz", (fps) => {
    const tick = visitClock();
    let first = Infinity,
      last = 0,
      tilt = 0;
    for (let i = 0; i < fps * 53; i++) {
      const t = (1000 * i) / fps;
      const { visitor } = tick(t);
      if (!visitor) continue;
      first = Math.min(first, t);
      last = Math.max(last, t);
      if (visitor.tilt) tilt++;
    }
    expect(first).toBe(45000);
    expect(last).toBeLessThan(50200);
    expect(last).toBeGreaterThanOrEqual(50200 - 1000 / fps);
    expect(tilt).toBe(fps / 2);
  });

  it("never starts halfway through or replays an interrupted visitor", () => {
    const tick = visitClock();
    expect(tick(46100).visitor).toBeNull();
    expect(tick(48000).visitor).toBeNull();
    const natural = visitClock();
    natural(0);
    expect(natural(45001).visitor?.kind).toBe("bird");
    expect(natural(45070, true).visitor).toBeNull();
    expect(natural(46070).visitor).toBeNull();
    const interrupted = visitClock();
    interrupted(0);
    expect(interrupted(45000, false, true).visitor).toBeNull();
    expect(interrupted(46000).visitor).toBeNull();
    const reduced = visitClock();
    reduced(0);
    expect(reduced(45000, false, false, true).visitor).toBeNull();
    expect(reduced(46000).visitor).toBeNull();
  });

  it("requires three visible minutes before the next special visit", () => {
    for (const hidden of [true, false]) {
      const tick = visitClock();
      tick(0);
      expect(tick(45005).visitor).toBeTruthy();
      tick(60000);
      tick(120000, false, hidden);
      expect(!!tick(225005).visitor).toBe(!hidden);
    }
  });

  it("skips a slot under a drawing, while the moth is present or during a game", () => {
    for (const [offset, blocked] of [
      [0, true],
      [60_000, false],
    ] as const) {
      const c = new RoomWeather();
      const tick = (age: number, busy: boolean) => {
        c.at(offset + age, "clear", input);
        return c.visit(offset + age, noon + age, false, busy);
      };
      tick(0, false);
      expect(tick(45000, blocked)).toBeNull();
      expect(tick(47000, false)).toBeNull();
    }
  });

  it("gives the nearer summer swallow a brief glint and clears the sky during a visit", () => {
    const sky = (season: Season, visiting: boolean, t: number) => {
      const frame = new RoomWeather().at(t, "clear", { ...input, season });
      return record((p) =>
        windowSky(p, scene(12), 60, "#8eaabe", false, 4, t, false, { ...frame, visiting }),
      );
    };
    const glint = (season: Season, t: number) => sky(season, false, t).some((row) => row[4] === "#fff3ac");
    expect(glint("summer", 16100)).toBe(true);
    expect(glint("summer", 17000)).toBe(false);
    expect(glint("spring", 16100)).toBe(false);
    expect(sky("summer", true, 16100).some((row) => row[4] === "#597680")).toBe(false);
  });

  it("lifts the autumn leaf as one foot touches it, then sets it back on the sill", () => {
    const tick = visitClock(false, "autumn");
    const leaf = (t: number) =>
      tick(t)
        .art()
        .find((s) => s[4] === "#efa04e")![1];
    const resting = leaf(0);
    leaf(45001);
    expect(leaf(47500)).toBeLessThan(resting);
    expect(leaf(48000)).toBe(resting);
  });

  it("leaves two marks only in winter snow and carries grass only in spring", () => {
    for (const [season, sky] of [
      ["spring", "clear"],
      ["winter", "clear"],
      ["winter", "snow"],
    ] as const) {
      const tick = visitClock(false, season, sky);
      tick(0);
      const bird = tick(47800);
      expect(bird.art().some((s) => s[4] === "#a6bb65")).toBe(season === "spring");
      const after = tick(51000);
      expect(after.visitor).toBeNull();
      expect(after.art().filter((s) => s[4] === "#5b7c9cc7")).toHaveLength(sky === "snow" ? 6 : 0);
      expect(tick(58000).art()).toHaveLength(0);
    }
  });

  it("rests the late visitor on the frame, dims and brightens before lifting away", () => {
    const tick = visitClock(true);
    tick(0);
    const resting = tick(46650);
    const dim = tick(47700);
    const bright = tick(48750);
    expect(resting.visitor).toMatchObject({ kind: "firefly", x: 76, y: 27 });
    expect(resting.art()).toEqual(bright.art());
    expect(resting.art()).not.toEqual(dim.art());
    expect(tick(49900).visitor!.y).toBeLessThan(27);
    expect(tick(50300).visitor).toBeNull();
  });

  it("keeps the tracked bead visible in one pane until it reaches the sill", () => {
    expect(rainBead(-1)).toBeNull();
    expect(rainBead(2100)).toBeNull();
    expect(rainBead(0)).toEqual(rainBead(350));
    let last = 0;
    for (let t = 0; t < 2100; t += 17) {
      const bead = rainBead(t)!;
      expect(bead.y).toBeGreaterThanOrEqual(last);
      last = bead.y;
      const strokes = record((p) => paintBead(p, 60, bead));
      const [x, y] = strokes.at(-1)!;
      const center = project("window", x + 1 / 6, y + 1 / 6);
      expect(center.x).toBeCloseTo(bead.x);
      expect(center.y).toBeCloseTo(bead.y);
      expect(center.x).toBeGreaterThan(57);
      expect(center.x).toBeLessThan(78);
      expect(center.y).toBeGreaterThan(22);
      expect(center.y).toBeLessThan(34);
    }
    expect(last).toBe(33.5);
  });
});
