import type { Mood } from "./types.js";

const duration = {
  listen: 640,
  yawn: 2020,
  groom: 1900,
  stretch: 1640,
  hello: 1640,
  treasure: 1850,
  nestle: 1920,
  flutter: 1380,
  peek: 1800,
  paw: 1560,
};

type Action = keyof typeof duration;

interface Scene {
  mood: Mood | null;
  company: boolean;
  returning: boolean;
  greeting: boolean;
  gift: string | null;
  kept: number | null;
  receiving: boolean;
  sleepy: number;
  busy: boolean;
  reduced: boolean;
}

const byMood: Record<Mood, Action> = {
  good: "flutter",
  tired: "yawn",
  done: "yawn",
  sad: "nestle",
  stressed: "nestle",
  bored: "paw",
  lonely: "peek",
  feral: "flutter",
  horny: "peek",
};

const half = (n: number) => Math.round(n * 2) / 2;
function pulse(age: number, start: number, end: number) {
  if (age <= start || age >= end) return 0;
  return Math.sin((Math.PI * (age - start)) / (end - start));
}

function motion(action: Action, age: number, side: number) {
  const hello = action === "hello";
  const gift = action === "treasure";
  const yawn = action === "yawn";
  const peek = action === "peek";
  const paw = action === "paw";
  const nestle = action === "nestle";
  const flutter = action === "flutter";
  const hop =
    gift || flutter
      ? pulse(age, 340, 770) * 2.5 - pulse(age, 100, 340) * 0.5 - pulse(age, 770, 1010) * 0.5
      : 0;
  const snuggle = nestle || hello ? pulse(age, 180, 1540) : 0;
  const open = yawn ? pulse(age, 320, 1620) : 0;
  const reach = paw || peek ? pulse(age, 240, 1600) : 0;
  const ear = action === "listen" || gift || hello || peek || flutter;
  return {
    action,
    age,
    ear: ear ? side * (pulse(age, 0, 300) > 0.35 ? 2 : pulse(age, 300, 620) > 0.38 ? 1 : 0) : 0,
    gaze: gift && age < 1100 ? -1 : reach > 0 ? side : 0,
    lean: half(side * (reach * 1.5 + snuggle)),
    lift: half(hop + open + reach * 0.5 - snuggle * 0.5),
    curl: Math.round(4 * pulse(age, 360, duration[action]) * (hello || nestle || gift || yawn ? 1 : 0)),
    blink:
      (yawn && age > 180 && age < 1800) || (nestle && snuggle > 0.42) || (gift && age >= 860 && age < 1330),
    heart: hello || gift ? pulse(age, 490, 1610) : 0,
    jaw: half(open * 3),
    paw: paw ? half(reach * 2) : 0,
  };
}

export type CatIdle = ReturnType<typeof motion> | null;

// A single clock arbitrates idle gestures. A real action always takes the paws back.
export function createCatIdle() {
  let previous: Scene | undefined;
  let active: { action: Action; at: number; side: number } | null = null;
  let queued: { action: Action; until: number } | null = null;
  let next = 0;
  let index = 0;

  return (t: number, room: Scene): CatIdle => {
    const last = previous;
    previous = room;
    if (!last || last.mood !== room.mood) {
      index = 0;
      next = t + (room.mood ? 1800 : 5100);
      active = null;
    }

    if (room.reduced) {
      active = queued = null;
      return null;
    }
    if (
      last &&
      ((room.gift && last.gift !== room.gift) ||
        (room.kept && last.kept !== room.kept) ||
        (last.receiving && !room.receiving))
    ) {
      queued = { action: "treasure", until: t + 3000 };
    } else if (room.greeting || (room.returning && !last?.returning && !room.company)) {
      queued ??= { action: "hello", until: t + 2600 };
    }
    if (queued && queued.until < t) queued = null;
    if (room.busy) {
      active = null;
      next = Math.max(next, t + 2200);
      return null;
    }

    if (queued) {
      active = { action: queued.action, at: t, side: -1 };
      queued = null;
      next = Math.max(next, t + 4100);
    }
    if (active && t >= active.at + duration[active.action]) active = null;
    if (!active && t >= next) {
      const slot = index % 6;
      const dozing = room.sleepy > 0.75;
      const calm = !room.mood || room.mood === "done" || room.mood === "tired";
      let action: Action = "listen";
      if (slot === 0 && room.mood) action = byMood[room.mood];
      else if (slot === 0 && room.sleepy >= 0.25 && !dozing) action = "yawn";
      else if (slot === 1 && room.company) action = "nestle";
      else if (slot === 2 && !dozing) action = calm && room.sleepy < 0.4 ? "stretch" : "groom";
      else if (slot === 4 && !dozing) action = room.sleepy >= 0.35 ? "yawn" : "groom";
      else if (slot === 5 && !dozing && room.company) action = "hello";
      active = {
        action,
        at: t,
        side: action === "paw" || room.mood === "lonely" || index % 2 === 0 ? -1 : 1,
      };
      next = t + [8300, 10900, 12400, 9700, 11600, 13300][slot]!;
      index++;
    }
    return active ? motion(active.action, t - active.at, active.side) : null;
  };
}
