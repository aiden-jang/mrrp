import { SUSTAINED_PET_MS } from "./catComfort.js";
import type { CatIdle } from "./catIdle.js";
import type { Personality } from "./types.js";

export interface CatCue {
  kind: "welcome" | "drop" | "lights" | "flower" | "petal" | "sitting" | "bird" | "firefly" | "occasion";
  at: number;
  x?: number;
  y?: number;
  tilt?: number;
  color?: string;
  trait?: Personality["trait"] | null;
  occasion?: "month" | "week" | "birthday";
}

interface Scene {
  x: number;
  asleep: boolean;
  loaf: boolean;
  busy: boolean;
  reduced: boolean;
  resuming?: boolean;
  side: number | null;
}

export interface CatMoment {
  pose: "sit" | "loaf";
  dx: number;
  dy: number;
  tilt: number;
  gaze: number;
  ear: number;
  closed?: boolean;
  curl?: number;
  wag?: number;
  wrap?: number;
  fan?: number;
  shoulder?: number;
  hip?: number;
  square?: number;
  tuck?: [number, number];
  paw?: { x: number; y: number; side: number };
  petal?: { age: number; color: string };
  shine?: boolean;
  gazeY?: number;
}

export const half = (n: number) => Math.round(n * 2) / 2;
export const ramp = (t: number, start: number, end: number) => {
  const p = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return p * p * (3 - 2 * p);
};
const hold = (t: number, a: number, b: number, c: number, d: number) => ramp(t, a, b) - ramp(t, c, d);

export function stillCat(loaf = false): CatMoment {
  return { pose: loaf ? "loaf" : "sit", dx: 0, dy: 0, tilt: 0, gaze: 0, ear: 0 };
}

function greeting(t: number, trait: CatCue["trait"], x: number): CatMoment {
  const cat = stillCat();
  const lean = hold(t, 280, 670, 1320, 1850);
  const turn = hold(t, 120, 300, 1450, 1700);
  cat.gaze = t >= 120 && t < 1520 ? -1 : 0;
  cat.ear = t >= 130 && t < 470 ? -1 : 0;
  cat.curl = half(lean * 3);
  switch (trait) {
    case "petted":
      cat.dx = -half(lean * 2.5);
      cat.dy = -half(lean);
      cat.tilt = -half(lean * 1.5);
      cat.fan = -lean;
      cat.closed = t > 750 && t < 1240;
      break;
    case "brushed":
      cat.shoulder = half(lean * 2);
      cat.dx = half(lean * 2);
      cat.gaze = t > 680 && t < 1430 ? -1 : t > 340 && t < 680 ? 1 : cat.gaze;
      cat.tilt = half(1.5 * hold(t, 580, 870, 1270, 1660));
      break;
    case "fed": {
      const sniff = hold(t, 320, 490, 500, 680) + hold(t, 680, 870, 890, 1060);
      const spot = Math.sign(68 - x) || 1;
      cat.gaze = t > 280 && t < 1060 ? spot : t >= 1060 ? 0 : cat.gaze;
      cat.dx = half(spot * (lean + sniff));
      cat.gazeY = sniff > 0.25 ? 0.5 : 0;
      cat.dy = half(sniff - hold(t, 1070, 1320, 1590, 1820));
      break;
    }
    case "accompanied": {
      const reach = hold(t, 460, 910, 1120, 1430);
      cat.dx = -half(lean * 1.5);
      cat.tilt = -half(lean);
      cat.wag = -half(4 * lean);
      if (reach) cat.paw = { side: -1, x: -3 - 7 * reach, y: -1 - 2.5 * Math.sin(Math.PI * reach) };
      break;
    }
    case "photographed":
      cat.gaze = t < 450 ? cat.gaze : 0;
      cat.square = lean;
      cat.dx = half(lean);
      cat.dy = -half(lean);
      cat.wrap = lean;
      cat.closed = t > 870 && t < 1140;
      break;
    default:
      cat.dx = -half(turn);
      cat.dy = -half(hold(t, 540, 930, 1330, 1790));
  }
  return cat;
}

function otherCheek(t: number, side: number): CatMoment {
  const nudge = hold(t, 0, 350, 870, 1300);
  const turn = hold(t, 280, 610, 860, 1230);
  return {
    ...stillCat(),
    dx: half(side * (nudge * 2 - turn * 1.5)),
    dy: -half(nudge),
    tilt: half(side * (nudge - 2 * turn)),
    fan: -side * turn,
    closed: t > 300 && t < 1150,
    curl: half(3 * turn),
  };
}

function notice(cue: CatCue, t: number, room: Scene): CatMoment | null {
  const side = Math.sign((cue.x ?? 60) - room.x) || 1;
  const cat = stillCat(room.loaf);
  const earOnly = cue.kind === "petal" || (cue.kind === "firefly" && (room.asleep || room.loaf));
  if (earOnly) {
    cat.ear = t > 180 && t < 840 ? side : 0;
    cat.closed = room.asleep || cue.kind === "firefly";
    return cat;
  }
  switch (cue.kind) {
    case "welcome":
      return t < 1900 ? greeting(t, cue.trait, room.x) : null;
    case "drop": {
      if (t >= 2800) return null;
      const tracking = hold(t, 210, 550, 1900, 2150);
      const drop = Math.max(-1, Math.min(1, ((cue.y ?? 33.5) - 28.5) / 5));
      const wipe = hold(t, 2010, 2260, 2450, 2750);
      cat.pose = "sit";
      cat.gaze = t >= 90 && t < 2070 ? side : 0;
      cat.gazeY = half((tracking * drop) / 2);
      cat.dx = half(side * tracking);
      cat.dy = half(tracking * drop + wipe);
      cat.tilt = half(1.5 * side * hold(t, 600, 930, 1710, 2110));
      cat.closed = t >= 2130 && t < 2610;
      if (wipe) cat.paw = { side: 1, x: 1.5 - 4 * hold(t, 2090, 2390, 2440, 2750), y: -1.5 - wipe * 8.5 };
      break;
    }
    case "lights": {
      if (t >= 2000) return null;
      const look = hold(t, 110, 300, 650, 960);
      cat.pose = t < 940 ? "sit" : "loaf";
      cat.gaze = t < 95 || t > 830 ? 0 : t < 440 ? -1 : 1;
      cat.dx = half(cat.gaze * look);
      cat.dy = -half(look);
      cat.shine = t >= 210 && t < 830;
      cat.closed = t >= 830 && t < 1820;
      cat.tuck = [ramp(t, 1030, 1240), ramp(t, 1390, 1640)];
      cat.curl = half(4 * ramp(t, 900, 1580));
      break;
    }
    case "flower": {
      if (t >= 2200) return null;
      const sniff = hold(t, 140, 400, 450, 700);
      const sneeze = hold(t, 1200, 1350, 1390, 1640);
      cat.pose = "sit";
      cat.gaze = t < 700 ? side : 0;
      cat.dx = half(side * (sniff * 1.5 - sneeze));
      cat.dy = half(sneeze * 1.5 - sniff - hold(t, 930, 1120, 1140, 1300));
      cat.closed = t >= 1060 && t < 1600;
      cat.fan = -sneeze;
      if (t >= 700) cat.petal = { age: t - 1300, color: cue.color ?? "#ffc5cf" };
      break;
    }
    case "sitting":
      if (t >= 1900) return null;
      cat.pose = "loaf";
      cat.wag = half(5 * hold(t, 100, 730, 1420, 1870));
      cat.tilt = half(hold(t, 230, 560, 1050, 1330));
      cat.closed = t > 930;
      break;
    case "occasion": {
      if (t >= 2000) return null;
      const lean = hold(t, 220, 640, 1320, 1850);
      if (cue.occasion === "month") {
        cat.pose = "loaf";
        cat.wrap = lean;
        cat.closed = t > 510 && t < 1600;
        cat.dy = half(lean);
        cat.tuck = [lean, lean];
      } else {
        cat.gaze = t > 110 && t < 1070 ? side : 0;
        cat.dx = half(side * lean);
        if (cue.occasion === "birthday") cat.ear = t > 230 && t < 850 ? side : 0;
        else cat.dy = half(hold(t, 250, 610, 900, 1180) - hold(t, 1080, 1420, 1500, 1780));
      }
      break;
    }
    case "bird":
    case "firefly":
      cat.gaze = t > 100 ? side : 0;
      cat.ear = t > 260 && t < 820 ? side : 0;
      cat.dy = -half(ramp(t, 320, 680));
      cat.tilt = half((cue.tilt ?? 0) * 1.5);
      cat.dx = half(side * ramp(t, 300, 720));
      break;
  }
  return cat;
}

export function tuckedPaws(idle: CatIdle) {
  if (idle?.action !== "tuck") return null;
  const cat = stillCat(true);
  cat.tuck = [hold(idle.age, 90, 390, 1760, 2020), hold(idle.age, 900, 1210, 1670, 1940)];
  cat.dy = half(cat.tuck[1] * 0.5);
  return cat;
}

// Only the current opportunity is live. A canceled gesture never queues behind a game.
export function createCatMoments() {
  let active: CatCue | null = null;
  let canceled = false;
  let tilt = 0;
  let target = 0;
  let turnAt = 0;
  let contact: number | null = null;
  let side = 1;
  let release = -Infinity;
  return (time: number, cue: CatCue | null, room: Scene): CatMoment | null => {
    if (cue?.at !== active?.at || cue?.kind !== active?.kind) {
      active = cue;
      canceled = false;
      turnAt = (cue?.at ?? time) + 480;
      tilt = 0;
      target = cue?.tilt ?? 0;
    }
    if (room.reduced || room.resuming) {
      contact = null;
      release = -Infinity;
      canceled = true;
      return null;
    }
    if (room.side !== null) {
      contact ??= time;
      side = Math.sign(room.side) || side;
      release = -Infinity;
      canceled = true;
      return null;
    }
    if (contact !== null) {
      if (time - contact > SUSTAINED_PET_MS) release = time;
      contact = null;
    }
    if (room.busy) {
      canceled = true;
      release = -Infinity;
      return null;
    }
    const elapsed = time - release - 200;
    if (elapsed < 1300) {
      canceled = true;
      return elapsed < 0 ? null : otherCheek(elapsed, side);
    }
    if (room.asleep && cue?.kind !== "firefly" && cue?.kind !== "petal") canceled = true;
    if (!cue || !active || canceled || time < cue.at) return null;
    if ((cue.tilt ?? 0) !== target) {
      tilt += (target - tilt) * ramp(time, turnAt, turnAt + 300);
      target = cue.tilt ?? 0;
      turnAt = time;
    }
    const angle = tilt + (target - tilt) * ramp(time, turnAt, turnAt + 300);
    return notice({ ...cue, tilt: angle, trait: active.trait }, time - cue.at, room);
  };
}
