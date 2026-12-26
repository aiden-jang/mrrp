import { half, ramp, stillCat, type CatMoment } from "./catMoments.js";
import { boundCatTarget } from "./catMovement.js";
import { mouseRunAt } from "./mouse.js";
import { yarnBall } from "./roomLife.js";
import type { Paint } from "./roomLighting.js";

export const TOY_MS = { yarn: 5200, catnip: 6200, mouse: 7000 };
type Toy = keyof typeof TOY_MS;
export interface ToyPlay {
  kind: Toy;
  start: number;
  still?: boolean;
}

interface ToyFrame {
  kind: Toy;
  x: number;
  y: number;
  goal: number | null;
  pace: "walk" | "hurry" | "chase";
  pose: "perk" | "play" | "pounce" | "sit";
  lift: number;
  lean?: number;
  moment?: CatMoment;
  side: number;
  presence: number;
  leaves: number | null;
}

type Hunt = Pick<ToyFrame, "pose" | "lift" | "lean" | "moment">;

// Negative time is anticipation. Never make the walk wait for a missed beat.
function spring(
  time: number,
  dx: number,
  duration: number,
  height: number,
  side = Math.sign(dx) || 1,
): Hunt | null {
  if (time < -560 || time >= duration || Math.abs(dx) > 10) return null;
  if (time < 0) {
    const cat = stillCat(true);
    cat.dy = half(1.5 * ramp(time, -340, -30));
    cat.gaze = side;
    cat.gazeY = 0.5;
    cat.wag = 0;
    cat.curl = half(3 * Math.sin(Math.PI * ramp(time, -490, -340)));
    const shift = Math.sin(2 * Math.PI * ramp(time, -350, 0));
    cat.hip = half(1.5 * side * shift) || 0;
    return { pose: "perk", lift: 0, moment: cat };
  }
  const jump = Math.sin((Math.PI * time) / duration);
  return { pose: "pounce", lean: half(side * jump), lift: half(height * jump) };
}

function checkPaw(age: number) {
  const cat = stillCat();
  const inspect = ramp(age, 0, 340) - ramp(age, 850, 1160);
  cat.gaze = 1;
  cat.gazeY = 0.5;
  cat.dy = half(inspect * 1.5);
  cat.dx = half(inspect * 2);
  cat.tilt = half(inspect * 1.5);
  if (inspect > 0) cat.paw = { x: 1.5 + inspect * 4, y: -1 - inspect * 3.5, side: 1 };
  return cat;
}

export function createLaserHunt() {
  let last: { x: number; y: number } | null = null;
  let goal = 0;
  let stopped = Infinity;
  return (t: number, dot: { x: number; y: number } | null, x: number) => {
    if (!dot) {
      last = null;
      return null;
    }
    // Small movements stay inside the paw span. Commit to a fresh landing for
    // each new target so a continuous drag can't keep her in a braking slide.
    if (!last || Math.hypot(dot.x - last.x, dot.y - last.y) > 1.5) {
      if (!last || Math.abs(dot.x - goal) > 9 || Math.sign(dot.x - x) !== Math.sign(goal - x)) {
        const gap = dot.x - x;
        goal = Math.abs(gap) <= 9 ? x : boundCatTarget(half(dot.x - Math.sign(gap) * 7));
      }
      last = dot;
      stopped = Infinity;
    }
    if (goal === x && dot.y >= 57 && dot.y <= 71) stopped = Math.min(stopped, t);
    else stopped = Infinity;
    const action = spring(t - stopped - 560, dot.x - x, 320, Math.max(1, Math.min(4, 65 - dot.y)));
    return { x: dot.x, goal, pace: "hurry" as const, pose: "perk" as const, lift: 0, ...action };
  };
}

// Give the paws a landing spot rather than braking to the toy's changing position
// every frame. A swat starts the roll a beat before she follows it.
export function toyAt(play: ToyPlay, time: number, catX: number): ToyFrame | null {
  const { kind, start, still } = play;
  const age = time - start;
  if (age < 0 || age >= TOY_MS[kind]) return null;
  const frame: ToyFrame = {
    kind,
    x: catX + (catX < 50 ? 13 : -13),
    y: 65,
    goal: null,
    pace: "hurry",
    pose: "perk",
    lift: 0,
    side: catX < 50 ? 1 : -1,
    presence: 1,
    leaves: null,
  };
  if (still) return frame;
  if (kind === "yarn") {
    const back = age >= 3300;
    const roll = Math.min(1, Math.max(0, (age - (back ? 3300 : 1340)) / 1410));
    const travel = roll * (1 + 0.32 * (1 - roll));
    frame.x = 14 + 72 * (back ? 1 - travel : travel);
    frame.side = back ? 1 : -1;
    frame.y -= 2 * Math.abs(Math.sin(roll * 4 * Math.PI)) * (1 - roll);
    frame.goal = age < 1510 || age >= 3470 ? 23 : 77;
    frame.pace = age < 1510 ? "hurry" : "chase";
    const swat = age - (age < 1600 ? 1210 : 3170);
    // Keep the launch direction as the ball rolls away under her.
    Object.assign(frame, spring(swat, frame.x - catX, 300, 2, age < 1600 ? -1 : 1));
  } else if (kind === "catnip") {
    frame.x = 54;
    frame.goal = age < 1140 || age >= 5180 ? 46 : age < 2200 || age >= 3690 ? 77 : 23;
    frame.pace = age < 1140 ? "hurry" : "chase";
    frame.pose = age < 1140 ? "perk" : age < 5180 ? "play" : "sit";
    Object.assign(frame, spring(age - 840, frame.x - catX, 300, 2));
    if (age >= 1000 && age < 5800) frame.leaves = (age - 1000) / 1100;
  } else {
    const mouse = mouseRunAt(age, TOY_MS.mouse)!;
    frame.x = mouse.x;
    // Duck around the bear's feet on the way out.
    frame.y = mouse.y + 7 * Math.min(1, Math.max(0, (mouse.x - 76) / 12));
    frame.presence = mouse.presence;
    // Watch it peek out, miss the first catch, then follow it across the rug.
    frame.goal = age < 260 ? null : age < 2700 ? 23 : 80;
    if (age >= 2700) frame.pace = "walk";
    Object.assign(frame, spring(age - 1630, frame.x - catX, 460, 4, -1));
    if (age >= 5650 && age < 6810) frame.moment = checkPaw(age - 5650);
  }
  return frame;
}

export function paintToy(p: Paint, toy: ToyFrame, catX: number, floor: number) {
  const x = Math.round(toy.x);
  const y = Math.round(toy.y * 2) / 2;
  if (toy.kind === "yarn") {
    yarnBall(p, x, y, toy.side);
  } else if (toy.kind === "catnip") {
    p(x - 3, y + 2, 6, 0.5, "#482a3466");
    p(x - 3, y - 1, 6, 3, "#875741");
    p(x - 2.5, y - 0.5, 5, 2, "#dbc499");
    p(x - 3.5, y - 1.5, 7, 1, "#b98a63");
    p(x - 3, y - 1.5, 5.5, 0.5, "#f3d4a1");
    p(x - 2.5, y - 2.5, 4.5, 1, "#4c7840");
    p(x - 2, y - 3, 1, 1, "#83ad64");
    p(x + 0.5, y - 3, 1.5, 1.5, "#83ad64");
    p(x + 1, y - 3.5, 1, 0.5, "#c9dd87");
    if (toy.leaves === null) return;
    for (let i = 0; i < 3; i++) {
      const phase = (toy.leaves + i / 3) % 1;
      const leafX = catX - 9 + i * 9 + Math.sin(phase * 6) * 2;
      const leafY = floor + 1 - phase * 10;
      p(leafX, leafY, 1.5, 1, "#5e8d4e");
      p(leafX + (i === 1 ? 1 : -0.5), leafY - 0.5, 1, 1, "#b2ce73");
    }
  } else {
    const ink = `rgba(70,47,47,${toy.presence})`;
    const fur = `rgba(187,151,127,${toy.presence})`;
    const pink = `rgba(246,173,169,${toy.presence})`;
    p(x - 4.5, y - 1, 1.5, 0.5, ink);
    p(x - 3.5, y - 0.5, 2, 0.5, ink);
    p(x - 2, y - 2, 4, 3, ink);
    p(x - 2.5, y - 1.5, 5.5, 2, ink);
    p(x - 2, y - 1, 4.5, 1, fur);
    p(x - 1.5, y - 1.5, 3, 2, fur);
    p(x, y - 3, 1.5, 2, ink);
    p(x + 0.5, y - 2.5, 0.5, 1, pink);
    p(x + 1.5, y - 1, 0.5, 0.5, ink);
    p(x + 2.5, y - 0.5, 0.5, 0.5, pink);
  }
}
