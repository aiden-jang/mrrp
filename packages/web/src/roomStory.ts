import { ACTIONS, type Action, type RoomView } from "./types.js";
import { foundKeys } from "./discoveries.js";
import type { CatCue } from "./catMoments.js";
import { AWAY_FLOOR_MS } from "./remembers.js";
import { rainBead, type RoomWeather } from "./roomWeather.js";
import type { Paint } from "./roomLighting.js";

export function roomDreams(view: RoomView) {
  return {
    found: foundKeys(),
    recent: view.theirRecent
      .map((visit) => visit.action)
      .filter((a): a is Action | "leaveout" => a === "leaveout" || ACTIONS.some((x) => x.id === a)),
    trait: view.personality?.trait ?? null,
    framed: view.framed,
    hasBox: view.box,
  };
}

export function roomSignals(view: RoomView, editing: boolean, live: boolean) {
  return {
    editing,
    live,
    present: view.themHereNow,
    returned: !view.firstEver && (view.awayMs ?? 0) >= AWAY_FLOOR_MS,
    trait: view.personality?.trait,
    flowers: view.garden?.flowers ?? 0,
    sitting: view.bothHereNow && (view.sittingWith || view.sittingWithYou) && view.settled,
    remaining: view.lightsTogether ? (view.lightsRemainingMs ?? 0) : 0,
    occasion: view.milestone?.kind,
    stitches: view.stitches,
  };
}

export type RoomSignals = ReturnType<typeof roomSignals>;

interface Frame {
  t: number;
  now: number;
  role: "him" | "her" | null;
  sky: RoomView["sky"];
  quiet: boolean;
  reduced: boolean;
  suspended: boolean;
  blocked: boolean;
  windowBusy: boolean;
  night: boolean;
  atGlass: boolean;
  x: number;
  petal: string;
}

const lengths = {
  welcome: 1900,
  lights: 2000,
  flower: 2200,
  petal: 2200,
  sitting: 1900,
  occasion: 2000,
  drop: 2800,
};
type Moment = CatCue & { kind: keyof typeof lengths };

export class RoomStory {
  private previous?: RoomSignals;
  private last?: number;
  private active: Moment | null = null;
  private lightUntil = 0;
  private quietFor = 0;
  private ambientRest = 0;
  private followedDrop = false;
  private celebrated = false;
  private pendingPetal = false;
  private visitorAt: number | null = null;

  shakePetal = () => {
    this.pendingPetal = true;
  };

  glowing(t: number, signals?: RoomSignals) {
    if (!signals?.remaining) this.lightUntil = 0;
    else if (signals !== this.previous) {
      const end = t + signals.remaining;
      this.lightUntil = this.previous?.remaining ? Math.min(this.lightUntil, end) : end;
    }
    return t < this.lightUntil;
  }

  frame(climate: RoomWeather, current: RoomSignals | undefined, frame: Frame) {
    const { t, now, role, sky, quiet, suspended, blocked, windowBusy, night, atGlass, x, petal } = frame;
    const delta = this.last === undefined || this.active ? 0 : Math.max(0, t - this.last);
    const prev = this.previous;
    const first = this.last === undefined;
    this.last = t;
    this.previous = current;
    const paused = suspended || blocked || current?.editing || (prev && !current);
    const free = !paused && !quiet && !frame.reduced;
    const shake = this.pendingPetal && !!current && current.flowers >= 9;
    this.pendingPetal = false;
    if (sky !== "rain") this.followedDrop = false;
    if (current?.occasion !== prev?.occasion) this.celebrated = false;
    if (suspended && current?.occasion) this.celebrated = true;
    if (paused || (this.active && t - this.active.at >= lengths[this.active.kind])) this.active = null;
    if (this.active?.kind === "drop" && (!atGlass || windowBusy || sky !== "rain")) this.active = null;
    if (this.active?.kind === "sitting" && !current?.sitting) this.active = null;
    if ((quiet || frame.reduced) && this.active?.kind !== "petal") this.active = null;
    if (free && !this.active && this.visitorAt === null) {
      this.quietFor += delta;
      this.ambientRest = Math.max(0, this.ambientRest - delta);
    } else this.quietFor = 0;

    if (current && !paused && role) {
      const paired = current.remaining > 54000 && prev?.remaining === 0;
      const lastFlower = prev?.flowers === 8 && current.flowers === 9;
      const arriving =
        role === "him"
          ? first && current.returned
          : current.live && prev?.live && !prev.present && current.present;
      if (free && paired) this.active = { kind: "lights", at: t, x: 78, y: 27 };
      else if (shake || lastFlower) {
        const near = free && x >= 66;
        this.active = { kind: near ? "flower" : "petal", at: t, color: petal, x: 90, y: 34 };
      } else if (free && arriving) this.active = { kind: "welcome", at: t, trait: current.trait ?? null };
      else if (free && current.sitting && prev && !prev.sitting) this.active = { kind: "sitting", at: t };
      else if (!this.active && !this.ambientRest && this.quietFor >= 3800) {
        const day = current.occasion;
        if (day && day !== "ours" && !this.celebrated) {
          this.celebrated = true;
          this.active = {
            kind: "occasion",
            at: t,
            x: 46,
            y: 66,
            occasion: day === "first-week" ? "week" : day === "first-month" ? "month" : "birthday",
          };
        } else if (!windowBusy && !this.followedDrop && sky === "rain" && atGlass) {
          this.followedDrop = true;
          this.active = { kind: "drop", at: t };
        }
        if (this.active) this.ambientRest = 30_000;
      }
    }
    const visitor = climate.visit(t, now, night, !!(paused || windowBusy || this.active || this.ambientRest));
    if (!visitor && this.visitorAt !== null) this.ambientRest = 30_000;
    this.visitorAt = visitor ? (this.visitorAt ?? t - visitor.age) : null;
    const bead = this.active?.kind === "drop" ? rainBead(t - this.active.at) : null;
    const cue: CatCue | null =
      visitor && this.visitorAt !== null
        ? { ...visitor, at: this.visitorAt }
        : bead
          ? { ...this.active!, ...bead }
          : this.active;
    return { cue, bead, visitor };
  }
}

export function flyingPetal(
  rect: Paint,
  cue: CatCue | null,
  t: number,
  face: { noseX: number; noseY: number } | null,
  still: boolean,
) {
  if (!cue || (cue.kind !== "flower" && cue.kind !== "petal")) return;
  const landing = cue.kind === "flower" && face !== null;
  const age = t - cue.at;
  if (landing && age >= 700) return;
  const p = still ? 0.58 : Math.min(1, age / (landing ? 700 : 2200));
  const x = 90 + ((landing ? face.noseX : 82) - 90) * p + Math.sin(p * 2 * Math.PI) * 2;
  const y = 34 + ((landing ? face.noseY : 68) - 34) * p - Math.sin(p * Math.PI) * 3;
  rect(x, y + 0.5, 2, 1, "#905453");
  rect(x, y, 2, 1, cue.color ?? "#efb0ba");
  rect(x + (p < 0.5 ? 0 : 1), y - 0.5, 1, 0.5, "#fff1da");
}
