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
  tuck: 2020,
  sleepEar: 1340,
};

type Action = keyof typeof duration;

interface Scene {
  mood: Mood | null;
  company: boolean;
  returning?: boolean;
  greeting?: boolean;
  loaf?: boolean;
  hour?: number;
  nearby?: number;
  resuming?: boolean;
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
  const sleepEar = action === "sleepEar" ? side * Math.round(2 * pulse(age, 100, 1190)) : 0;
  return {
    action,
    age,
    ear: ear ? side * (pulse(age, 0, 300) > 0.35 ? 2 : pulse(age, 300, 620) > 0.38 ? 1 : 0) : sleepEar,
    gaze: gift && age < 1100 ? -1 : reach > 0 ? side : 0,
    lean: half(side * (reach * 1.5 + snuggle)),
    lift: half(hop + open + reach * 0.5 - snuggle * 0.5),
    curl: Math.round(4 * pulse(age, 360, duration[action]) * (hello || nestle || gift || yawn ? 1 : 0)),
    blink:
      action === "sleepEar" ||
      (yawn && age > 180 && age < 1800) ||
      (nestle && snuggle > 0.42) ||
      (gift && age >= 860 && age < 1330),
    heart: hello || gift ? pulse(age, 490, 1610) : 0,
    jaw: half(open * 3),
    paw: paw ? half(reach * 2) : 0,
  };
}

export type CatIdle = ReturnType<typeof motion> | null;

function choose(room: Scene, recent: (Action | null)[], random: () => number) {
  const dozing = room.sleepy > 0.75;
  const quiet = room.mood === "tired" || room.mood === "done" || room.mood === "sad";
  const options: Action[] = dozing ? ["sleepEar"] : ["listen", "groom"];
  if (!dozing) {
    if (room.loaf) options.push("tuck", "tuck");
    else if (!quiet && room.sleepy < 0.4) options.push("stretch");
    if (room.company) options.push("nestle", "hello");
    if (room.mood) options.push(byMood[room.mood], byMood[room.mood]);
    if (room.nearby) options.push("peek", "listen");
    if (room.sleepy >= 0.25 || (room.hour ?? 12) >= 19) options.push("yawn");
    if (!room.loaf && !quiet && (room.hour ?? 12) < 10) options.push("stretch");
  }
  const available = options.filter((action) => !recent.includes(action));
  // The unfilled slot is a perfectly good choice: leave her alone this time.
  return available[Math.floor(random() * (available.length + 1))] ?? null;
}

// A single clock arbitrates idle gestures. A real action always takes the paws back.
export function createCatIdle(random = Math.random) {
  let previous: Scene | undefined;
  let active: { action: Action; at: number; side: number } | null = null;
  let queued: { action: Action; until: number } | null = null;
  let next = 0;
  const recent: (Action | null)[] = [];
  let first = true;

  return (t: number, room: Scene): CatIdle => {
    const last = previous;
    previous = room;
    if (!last || last.mood !== room.mood) {
      first = true;
      next = t + (room.mood ? 1800 : 5100);
      active = null;
    }

    if (room.reduced || room.resuming) {
      active = queued = null;
      next = t + 5100;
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
    if (
      active &&
      (t >= active.at + duration[active.action] ||
        (active.action === "tuck" && !room.loaf) ||
        (active.action === "sleepEar" && room.sleepy <= 0.75))
    )
      active = null;
    if (!active && t >= next) {
      const initial: Action =
        room.sleepy > 0.75
          ? "sleepEar"
          : room.mood
            ? byMood[room.mood]
            : room.sleepy >= 0.25
              ? "yawn"
              : "listen";
      const preferred = first
        ? initial
        : recent.length === 1 && room.company && room.sleepy <= 0.75
          ? "nestle"
          : null;
      const action = preferred && !recent.includes(preferred) ? preferred : choose(room, recent, random);
      // The first response belongs to the mood change. A late frame must not restart it over a blink.
      const at = first && room.mood ? next : t;
      if (action && t - at < duration[action]) {
        const toward = Math.sign(room.nearby ?? 0);
        const side =
          action === "paw" || room.mood === "lonely" ? -1 : toward || (first || random() < 0.5 ? -1 : 1);
        active = { action, at, side };
      }
      recent.push(action);
      if (recent.length > 2) recent.shift();
      next = t + 8300 + (first ? 0 : Math.round(random() * 5000));
      first = false;
    }
    return active ? motion(active.action, t - active.at, active.side) : null;
  };
}
