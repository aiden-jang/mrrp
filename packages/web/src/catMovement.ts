import { POSES, type Pose } from "./sprites.js";

const LEFT = Math.max(...Object.values(POSES).map((pose) => -pose.ox));
const RIGHT = Math.max(...Object.values(POSES).map((pose) => pose.ox + pose.w));

export function boundCatTarget(x: number) {
  return Math.max(LEFT, Math.min(100 - RIGHT, x));
}

export function moveCat(current: number, target: number, elapsed: number, fast: boolean, speed = 24) {
  if (elapsed <= 0 || current === target) return current;
  const seconds = Math.min(250, elapsed) / 1000;
  if (fast) {
    const next = current + (target - current) * (1 - 0.6 ** (seconds * 60));
    return Math.abs(target - next) <= 0.5 ? target : next;
  }
  // Integrate the final braking step in time so crossing it between frames doesn't change arrival.
  const distance = Math.abs(target - current);
  const brake = 0.22;
  const end = (speed * brake) / 2;
  const time = distance > end ? (distance - end) / speed + brake : brake * Math.sqrt(distance / end);
  const left = time - seconds;
  if (left <= 0) return target;
  const remaining = left > brake ? end + (left - brake) * speed : end * (left / brake) ** 2;
  return target + Math.sign(current - target) * remaining;
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));

export const STRIDE = 12;

export function createWalk() {
  let heading = 0;
  let angle = 0;
  let step = 0;
  return (
    current: number,
    target: number,
    elapsed: number,
    mode: "walk" | "hurry" | "chase" | "call" | "still",
  ) => {
    if (mode === "still" || mode === "chase" || target === current) {
      heading = angle = step = 0;
      const x = mode === "chase" ? moveCat(current, target, elapsed, true) : target;
      return { x, yaw: 0, step, pace: 0, lift: 0 };
    }
    const direction = Math.sign(target - current);
    const turn = mode === "hurry" ? 130 : 235;
    const dt = Math.min(250, elapsed);
    const rotation = dt / turn;
    const start = Math.max(-angle, heading * direction);
    const end = Math.min(1, start + rotation);
    heading = direction * end;
    // Her paws pivot in place before the first step in the opposite direction.
    const push = (n: number) => (n <= 0 ? 0 : n < 1 ? (n * n) / 2 : n - 0.5);
    const moving = (push(start + rotation) - push(start)) * turn;
    const x = mode === "call" ? target : moveCat(current, target, moving, false, mode === "hurry" ? 58 : 24);
    step = (step + Math.abs(x - current) / STRIDE) % 1;
    // A call supplies an eased position each frame. She still turns to face us at room centre.
    const remaining = Math.abs((mode === "call" ? 50 : target) - x);
    // Unwind the full head lead over the last stride and a little more. Even the
    // steepest part of the turn then gives back less than one cell per cell walked.
    const desired = end < 0 ? -end : Math.min(end, remaining / 15);
    // Moving the target mid-stride should take the same time to turn as a reversal.
    angle = Math.max(angle - rotation, Math.min(angle + rotation, desired));
    const yaw = Math.sign(heading) * angle ** 2 * (3 - 2 * angle);
    const pace = Math.abs(end) * Math.sqrt(clamp(remaining / 4));
    const lift = start < 0 ? 1.5 * Math.sin(Math.PI * Math.abs(end)) : 0;
    return { x, yaw, step, pace, lift };
  };
}

export function photoAnchor(canvas: HTMLCanvasElement, x?: number, y?: number, pose?: Pose) {
  const data = canvas.dataset;
  if (!pose) {
    if (data.catPose) {
      delete data.catPose;
      delete data.catX;
      delete data.catY;
    }
    return;
  }
  if (data.catX !== String(x)) data.catX = String(x);
  if (data.catY !== String(y)) data.catY = String(y);
  if (data.catPose !== pose) data.catPose = pose;
}
