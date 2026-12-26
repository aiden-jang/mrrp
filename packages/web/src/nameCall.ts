import type { Scene } from "./hours.js";
import type { Pose } from "./sprites.js";
import type { Personality } from "./types.js";

const PACE = {
  curious: { pause: 330, travel: 1220 },
  playful: { pause: 180, travel: 700 },
  sleepy: { pause: 600, travel: 1850 },
};

export interface NameCall {
  at: number;
  from: number;
  response: keyof typeof PACE;
}

export function startNameCall(
  at: number,
  from: number,
  scene: Pick<Scene, "sleepy" | "play" | "moodVisual">,
  trait?: Personality["trait"] | null,
): NameCall {
  const eager = scene.play > 0.5 || (!scene.moodVisual && trait === "fed");
  return { at, from, response: scene.sleepy >= 0.5 ? "sleepy" : eager ? "playful" : "curious" };
}

export function nameCallAt(call: NameCall | null, now: number, target: number, reduced: boolean) {
  if (!call || now - call.at >= 6200) return null;
  const { pause, travel } = PACE[call.response];
  const elapsed = now - call.at - pause;
  const progress = reduced ? 1 : Math.max(0, Math.min(1, elapsed / travel));
  const ease = progress * progress * (3 - 2 * progress);
  const sinceLanding = elapsed - travel;
  const sleepy = call.response === "sleepy";
  const playful = call.response === "playful";
  let pose: Pose;
  let lift = 0;
  if (progress === 0) pose = sleepy ? "stretch" : "perk";
  else if (progress < 1 && !playful && Math.abs(target - call.from) < 0.5) pose = sleepy ? "loaf" : "perk";
  else if (progress < 1) {
    pose = playful ? "pounce" : "walk";
    lift = playful
      ? Math.round(11 * Math.sin(progress * Math.PI))
      : Math.round(2 * Math.abs(Math.sin(progress * Math.PI * 5))) / 2;
  } else pose = sleepy ? "loaf" : playful && !reduced && sinceLanding < 630 ? "play" : "sit";

  const showMark = reduced || sinceLanding > 80;
  return {
    pose,
    tail: reduced || sinceLanding < 0 ? undefined : Math.max(0, 3 - Math.floor(sinceLanding / 110)),
    listen: !reduced && elapsed < 0 && elapsed + pause < 155 ? (call.from > target ? -1 : 1) : 0,
    x: call.from + (target - call.from) * ease,
    lift,
    sleepy,
    eyesClosed: sleepy
      ? reduced || sinceLanding > 160
      : !reduced && sinceLanding > 340 && sinceLanding < 1340,
    rise: !showMark
      ? null
      : reduced
        ? 0
        : Math.round(3 * Math.sin(Math.min(1, sinceLanding / 2400) * Math.PI)),
  };
}

type Paint = (x: number, y: number, width: number, height: number, color: string) => void;

export function paintNameCall(
  rect: Paint,
  call: { sleepy: boolean; rise: number | null },
  x: number,
  top: number,
) {
  if (call.rise === null) return;
  const y = Math.round(top - 3 - call.rise);
  if (call.sleepy) {
    for (const offset of [0, 5]) {
      rect(x + offset, y - offset, 3, 1, "#ffeeda");
      rect(x + offset + 1, y - offset + 1, 1, 1, "#ffeeda");
      rect(x + offset, y - offset + 2, 3, 1, "#ffeeda");
    }
    return;
  }
  const red = "#de5663";
  rect(x + 1, y, 2, 1, red);
  rect(x + 4, y, 2, 1, red);
  rect(x, y + 1, 7, 2, red);
  rect(x + 1, y + 1, 2, 1, "#ffceb4");
  rect(x + 1, y + 3, 5, 1, red);
  rect(x + 2, y + 4, 3, 1, red);
  rect(x + 3, y + 5, 1, 1, red);
}
