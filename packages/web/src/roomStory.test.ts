import { describe, expect, it } from "vitest";
import { RoomStory, type RoomSignals } from "./roomStory.js";
import { RoomWeather } from "./roomWeather.js";

type Frame = Parameters<RoomStory["frame"]>[2];
const base = {
  editing: false,
  live: true,
  present: false,
  returned: false,
  trait: "brushed",
  flowers: 8,
  sitting: false,
  remaining: 0,
  occasion: undefined,
  stitches: null,
} satisfies RoomSignals;

function setup() {
  const story = new RoomStory();
  const weather = new RoomWeather();
  return {
    story,
    step(t: number, patch: Partial<RoomSignals> = {}, frame: Partial<Frame> = {}) {
      const state = { ...base, ...patch };
      const room: Frame = {
        t,
        now: Math.floor(t),
        role: "her",
        sky: "rain",
        quiet: false,
        suspended: false,
        blocked: false,
        windowBusy: false,
        reduced: false,
        night: false,
        atGlass: true,
        x: 68,
        petal: "#fff",
        ...frame,
      };
      const glowing = story.glowing(t, state);
      weather.at(t, room.sky, {
        reduce: room.reduced,
        resuming: room.suspended,
        magic: false,
        season: "autumn",
        moon: 4,
        paired: glowing,
      });
      return { ...story.frame(weather, state, room), glowing };
    },
  };
}

describe("room moments", () => {
  it("greets a genuine return once and ignores poll, reload, reconnect and hidden-tab updates", () => {
    const { step } = setup();
    expect(step(0, { returned: true }, { role: "him" }).cue).toMatchObject({
      kind: "welcome",
      trait: "brushed",
    });
    expect(step(2000, { returned: true }, { role: "him" }).cue).toBeNull();
    expect(setup().step(0, { present: true }).cue).toBeNull();
    const other = setup();
    other.step(0, { live: false });
    expect(other.step(1, { present: true }).cue).toBeNull();
    other.step(10);
    expect(other.step(20, { present: true }, { suspended: true }).cue).toBeNull();
    expect(other.step(40, { present: true }).cue).toBeNull();
    other.step(50);
    expect(other.step(60, { present: true }).cue?.at).toBe(60);
    expect(other.step(600, { present: true }).cue?.at).toBe(60);
    expect(other.step(601, { present: true }, { blocked: true }).cue).toBeNull();
    expect(other.step(602, { present: true }).cue).toBeNull();
  });

  it("follows one real bead, then lets the confirmed pair take over without extending the glow", () => {
    const { step } = setup();
    step(0);
    const first = step(3900);
    expect(first.cue).toMatchObject({ kind: "drop", ...first.bead });
    expect(first.bead).not.toBeNull();
    expect(step(5000).bead!.y).toBeGreaterThan(first.bead!.y);
    const pair = { remaining: 59500 };
    expect(step(5400, pair)).toMatchObject({ cue: { kind: "lights", at: 5400 }, bead: null, glowing: true });
    expect(step(7800, pair).cue).toBeNull();
    expect(step(68000, pair).glowing).toBe(false);
    expect(step(75000, pair).cue).toBeNull();
    expect(setup().step(0, pair)).toMatchObject({ cue: null, glowing: true });
  });

  it("preserves deliberate choices and avoids playing through an occupied window", () => {
    for (const interruption of [
      { quiet: true },
      { reduced: true },
      { blocked: true },
      { windowBusy: true },
      { suspended: true },
    ]) {
      const { step } = setup();
      step(0);
      expect(step(4000).cue?.kind).toBe("drop");
      expect(step(4100, {}, interruption).cue).toBeNull();
      expect(step(4400).cue).toBeNull();
    }
    const { step } = setup();
    step(0);
    expect(step(4000, { editing: true }).cue).toBeNull();
    expect(step(8000, {}, { atGlass: false }).cue).toBeNull();
  });

  it("responds to a ninth bloom once and allows a deliberate local repeat", () => {
    const { story, step } = setup();
    const full = { flowers: 9 };
    expect(setup().step(0, full).cue).toBeNull();
    step(0);
    expect(step(10, full).cue?.kind).toBe("flower");
    expect(step(2300, full).cue).toBeNull();
    story.shakePetal();
    expect(step(2400, full, { x: 25 }).cue?.kind).toBe("petal");
    expect(step(4700, full).cue).toBeNull();
    story.shakePetal();
    expect(step(5000, full, { reduced: true }).cue?.kind).toBe("petal");
  });

  it("lets two settled people sit together and keeps a private occasion quiet", () => {
    const { step } = setup();
    step(0);
    expect(step(100, { sitting: true }).cue?.kind).toBe("sitting");
    expect(step(200).cue).toBeNull();
    expect(step(5200, { occasion: "ours" }, { sky: "clear" }).cue).toBeNull();
    for (const [occasion, kind] of [
      ["first-week", "week"],
      ["first-month", "month"],
      ["anniversary", "birthday"],
    ] as const) {
      const { step } = setup();
      step(0, { occasion });
      expect(step(4000, { occasion }).cue).toMatchObject({ kind: "occasion", occasion: kind });
      step(7000, { occasion });
      expect(step(40000, { occasion }, { sky: "clear" }).cue).toBeNull();
    }
  });
});
