import { fireflyAt, MOTH_CYCLE_MS, MOTH_VISIT_MS } from "./critters.js";
import { fade, mixHex } from "./hours.js";
import type { Paint } from "./roomLighting.js";
import { visitorAt } from "./roomVisitors.js";
import type { Season } from "./season.js";
import { POSES, type Pose } from "./sprites.js";
import type { Sky } from "./types.js";

export { paintVisitor, rainBead, paintBead } from "./roomVisitors.js";

type FrameInput = {
  reduce: boolean;
  resuming: boolean;
  magic: boolean;
  season: Season;
  moon: number;
  paired?: boolean;
};

function light(sky: Sky) {
  return {
    clear: Number(sky === "clear"),
    cloud: Number(sky === "cloud"),
    rain: Number(sky === "rain"),
    snow: Number(sky === "snow"),
    wet: Number(sky === "rain"),
    frost: Number(sky === "snow"),
  };
}

export type WeatherFrame = ReturnType<typeof light> & {
  season: Season;
  moonlight: number;
  paired: boolean;
  time: number;
  visiting: boolean;
  prints: number;
};

function eased(amount: number) {
  const x = Math.min(1, Math.max(0, amount));
  return x * x * (3 - 2 * x);
}

const VISIT_INTERVAL = 180_000;
const OFFSET = 45_000;

export class RoomWeather {
  private from = light("clear");
  private to = this.from;
  private sky?: Sky;
  private since = 0;
  private frame!: WeatherFrame;
  private interrupted = false;
  private slot?: number;
  private previous = 0;
  private visible = 0;
  private nextVisit = 30_000;
  private visiting = false;
  private printsUntil = -Infinity;

  private sample(t: number) {
    const age = t - this.since;
    if (this.from === this.to || age >= 12_000) return this.to;
    const blend = eased(age / 8000);
    const drying = eased(age / 12_000);
    const value = (key: keyof typeof this.from) => {
      const delta = this.to[key] - this.from[key];
      const residue = delta < 0 && (key === "wet" || key === "frost");
      return this.from[key] + delta * (residue ? drying : blend);
    };
    return {
      clear: value("clear"),
      cloud: value("cloud"),
      rain: value("rain"),
      snow: value("snow"),
      wet: value("wet"),
      frost: value("frost"),
    };
  }

  at(t: number, sky: Sky, input: FrameInput): WeatherFrame {
    const { reduce, resuming, magic, moon, season, paired } = input;
    if (this.sky === undefined || reduce || resuming) {
      this.from = this.to = light(sky);
      this.printsUntil = -Infinity;
    } else if (this.sky !== sky) {
      this.from = this.sample(t);
      this.to = light(sky);
      this.since = t;
    }
    this.sky = sky;
    this.interrupted = reduce || resuming || magic;
    if (this.interrupted || sky !== "snow" || season !== "winter") this.printsUntil = -Infinity;
    // Plant magic masks the forecast temporarily. It cannot start a drying or thawing interval.
    return (this.frame = {
      ...(magic ? light("rain") : this.sample(t)),
      season,
      paired: !!paired,
      time: reduce ? 0 : t,
      moonlight: 1 - Math.abs(moon - 4) / 4,
      visiting: false,
      prints: Math.min(1, Math.max(0, (this.printsUntil - t) / 1300)),
    });
  }

  visit(t: number, nowMs: number, night: boolean, blocked: boolean) {
    const slot = Math.floor((nowMs - OFFSET) / VISIT_INTERVAL);
    const age = nowMs - OFFSET - slot * VISIT_INTERVAL;
    const elapsed = Math.max(0, t - this.previous);
    this.previous = t;
    if (!this.interrupted && !blocked && this.slot !== undefined) this.visible += elapsed;
    const moth = !night && t % MOTH_CYCLE_MS < MOTH_VISIT_MS;
    if (slot !== this.slot) {
      // Cross the start while watching. Loading mid-visit or missing a slot never replays it.
      this.visiting =
        this.slot !== undefined &&
        slot === this.slot + 1 &&
        age <= elapsed + 2 &&
        this.visible - age >= this.nextVisit &&
        !(night && fireflyAt(t));
      this.slot = slot;
      if (this.visiting && !blocked && !this.interrupted && !moth)
        this.nextVisit = this.visible - age + VISIT_INTERVAL;
    }
    if (blocked || this.interrupted || moth) this.visiting = false;
    if (!this.visiting) return null;
    const visit = visitorAt(age, night, this.frame.frost);
    this.frame.visiting = this.visiting = !!visit;
    if (
      visit?.kind === "bird" &&
      age >= 2350 &&
      this.frame.season === "winter" &&
      this.sky === "snow" &&
      this.frame.snow > 0.5
    ) {
      this.printsUntil = t + 6500;
      this.frame.prints = 1;
    }
    return visit;
  }

  rim(fur: string, night: boolean, warmth: number, warm: string) {
    if (night) {
      const lit = this.frame.clear * this.frame.moonlight;
      return lit > 0 ? fade(mixHex(fur, "#d3d3ff", 0.62), 0.72 * lit) : null;
    }
    return warmth > 0 ? fade(mixHex(warm, "#fffdf6", 0.4), Math.min(0.75, warmth * 5)) : null;
  }

  chin(p: Paint, pose: Pose, x: number, y: number, night: boolean) {
    if (night || !this.frame.snow) return;
    const sprite = POSES[pose];
    const nose = sprite.rows.findIndex((row) => row.includes("nn"));
    if (nose < 0) return;
    const cx = x + sprite.ox + sprite.rows[nose]!.indexOf("nn") + 1;
    const bottom = y + sprite.oy + nose + 2;
    p(cx - 2, bottom, 4, 0.5, fade("#d5efffc9", this.frame.snow));
    p(cx + 1, bottom - 0.5, 2, 0.5, fade("#f0fcff9c", this.frame.snow));
  }
}
