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

export function createWalk() {
  let heading = 0;
  let step = 0;
  return (
    current: number,
    target: number,
    elapsed: number,
    mode: "walk" | "hurry" | "chase" | "call" | "still",
  ) => {
    if (mode === "still" || mode === "chase" || target === current) {
      heading = step = 0;
      const x = mode === "chase" ? moveCat(current, target, elapsed, true) : target;
      return { x, yaw: 0, step, pace: 0, lift: 0 };
    }
    const direction = Math.sign(target - current);
    const turn = mode === "hurry" ? 130 : 235;
    const dt = Math.min(250, elapsed);
    const start = heading * direction;
    const end = Math.min(1, start + dt / turn);
    heading = direction * end;
    // Her paws pivot in place before the first step in the opposite direction.
    const push = (n: number) => (n <= 0 ? 0 : n < 1 ? (n * n) / 2 : n - 0.5);
    const moving = (push(start + dt / turn) - push(start)) * turn;
    const x = mode === "call" ? target : moveCat(current, target, moving, false, mode === "hurry" ? 58 : 24);
    step = (step + Math.abs(x - current) / 12) % 1;
    const brake = clamp(Math.abs((mode === "call" ? 50 : target) - x) / 4);
    const pace = clamp(end) * Math.sqrt(brake);
    const yaw = Math.sin((heading * Math.PI) / 2) * (start < 0 ? 1 : brake);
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
