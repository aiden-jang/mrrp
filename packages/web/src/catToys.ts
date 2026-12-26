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
  side: number;
  presence: number;
  leaves: number | null;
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
    frame.pose = swat >= 0 && swat < 300 ? "pounce" : "play";
    if (frame.pose === "pounce") frame.lift = 2 * Math.sin((Math.PI * swat) / 300);
  } else if (kind === "catnip") {
    frame.x = 54;
    frame.goal = age < 1140 || age >= 5180 ? 46 : age < 2200 || age >= 3690 ? 77 : 23;
    frame.pace = age < 1140 ? "hurry" : "chase";
    frame.pose = age < 1140 ? "pounce" : age < 5180 ? "play" : "sit";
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
    const leap = age - (age < 2700 ? 1630 : 5480);
    if (leap >= 0 && leap < 460) {
      frame.pose = "pounce";
      frame.lift = 4 * Math.sin((Math.PI * leap) / 460);
    }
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
