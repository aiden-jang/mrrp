import { fade } from "./hours.js";
import { project } from "./roomGeometry.js";
import type { Paint } from "./roomLighting.js";
import type { WeatherFrame } from "./roomWeather.js";

const half = (x: number) => Math.round(x * 2) / 2;
const unit = (x: number) => Math.max(0, Math.min(1, x));
const origin = project("window", 60, 4);

function onGlass(rect: Paint, wx: number): Paint {
  return (x, y, w, h, c) => rect(wx + (x - origin.x) / 3, 4 + (y - origin.y) / 3, w / 3, h / 3, c);
}

type Point = { x: number; y: number };
type Visit = Point & { kind: "bird" | "firefly"; age: number; tilt: -1 | 0 | 1 };

export function rainBead(age: number): Point | null {
  if (age < 0 || age >= 2100) return null;
  const progress = unit((age - 350) / 1750);
  return {
    x: 71.5 + half(progress * 2.5 + 0.5 * Math.sin(progress * 7)),
    y: 23.5 + half(10 * progress ** 1.6),
  };
}

export function paintBead(rect: Paint, wx: number, bead: Point | null) {
  if (!bead) return;
  const { x, y } = bead;
  const p = onGlass(rect, wx);
  p(x, 22, 0.5, y - 22, "#e4f6ff6b");
  p(x - 1, y - 0.5, 2, 1, "#435d7b");
  p(x - 0.5, y - 1, 1, 1, "#95c6dc");
  p(x - 0.5, y - 0.5, 1, 1, "#fffdf4");
}

export function visitorAt(age: number, night: boolean, frost: number): Visit | null {
  if (age < 0 || age >= 5200) return null;
  const departing = unit((age - 4150) / 1050);
  if (night) {
    const approach = (1 - unit(age / 1500)) ** 2;
    return {
      kind: "firefly",
      age,
      tilt: 0,
      x: half(76 - 14 * approach - 8 * departing ** 2),
      y: half(27 + 5 * approach + 2 * Math.sin(approach * 7) - 4 * departing),
    };
  }
  const landing = (1 - unit(age / 850)) ** 2;
  const hop = unit((age - 1930) / 420);
  return {
    kind: "bird",
    age,
    tilt: age >= 2800 && age < 3300 ? -1 : 0,
    x: half(72 - 7 * landing - 6 * hop + 6 * departing),
    y: half(31.5 - 1.5 * frost - 5 * landing - 12 * hop * (1 - hop) - 5 * departing ** 2),
  };
}

function firefly(p: Paint, { x, y, age }: Visit) {
  const pulse = 0.5 + 0.5 * Math.cos(((age - 1650) * Math.PI) / 1050);
  const light = Math.min(unit(age / 500), unit((5200 - age) / 500)) * (0.18 + 0.82 * pulse);
  p(x - 1.5, y - 1, 3, 2, fade("#ffb6535c", light));
  p(x - 1, y - 1.5, 2, 3, fade("#ffc96375", light));
  p(x - 0.5, y - 0.5, 1, 1, fade("#fffcc2", light));
  p(x + 0.5, y - 1, 0.5, 0.5, fade("#e4e5fb", light));
}

function bird(rect: Paint, visit: Visit, season: WeatherFrame["season"]) {
  const { x, y, age, tilt } = visit;
  const ink = "#4a3520",
    brown = "#8a6a48",
    gold = "#e0a03f";
  const softness = Math.min(unit(age / 320), unit((5200 - age) / 450));
  const p: Paint = (dx, dy, w, h, c) => {
    const top = Math.max(22, y + dy);
    if (top < y + dy + h) rect(x + dx, top, w, y + dy + h - top, fade(c, softness));
  };
  const fluff = season === "winter" ? 0.5 : 0;
  const flap = age < 650 || age > 4200;
  const tucked = flap || (age > 1930 && age < 2350);
  const tapping = season === "autumn" && age > 2420 && age < 2750;
  if (!tucked) {
    p(-1, 3.5, 0.5, 1.5, ink);
    p(-2, 4.5, 1, 0.5, ink);
    p(1, 3.5, 0.5, tapping ? 0.5 : 1.5, ink);
    p(tapping ? -0.5 : 0.5, tapping ? 4 : 4.5, 1, 0.5, ink);
  }
  p(2, 1.5, 3, 1, ink);
  p(4, 1, 1.5, 1, brown);
  p(-3 - fluff, 0, 6 + 2 * fluff, 3, ink);
  p(-2, 2.5, 4.5, 1.5, ink);
  p(-2.5 - fluff, 0, 5 + 2 * fluff, 2.5, brown);
  p(-2.5 - fluff, 1, 3, 2, "#e9b771");
  p(-1.5, 2.5, 3, 1, "#ffedc8");
  const lift = flap && Math.floor(age / 140) % 2 ? 2 : 0;
  p(0.5, 0.5 - lift, 3, 1.5 + lift, ink);
  p(1, 0.5 - lift, 2.5, 1, "#b58a5c");
  p(2, 1.5 - lift, 1.5, 0.5, "#ecd6ac");

  const look = age < 1100 ? 0 : age < 2350 ? 0.5 : -0.5;
  const dx = look + tilt * 0.5,
    dy = tilt ? 0.5 : 0;
  p(-3 + dx, -2 + dy, 4.5, 3, ink);
  p(-2.5 + dx, -2.5 + dy, 3, 1, ink);
  p(-2.5 + dx, -1.5 + dy, 3.5, 2.5, brown);
  p(-2 + dx, -2 + dy, 2, 0.5, "#c79963");
  p(-2.5 + dx, dy, 2, 1, "#ffedc8");
  p(-2 + dx, -1 + dy, 1, 1, ink);
  p(-2 + dx, -1 + dy, 0.5, 0.5, "#fff8e7");
  p(-4.5 + dx, dy, 1.5, 0.5, gold);
  p(-4 + dx, 0.5 + dy, 1, 0.5, gold);
  if (season === "spring") {
    p(-5 + dx, -1 + dy, 0.5, 1.5, "#44633f");
    p(-6 + dx, -1.5 + dy, 1.5, 0.5, "#a6bb65");
    p(-4.5 + dx, 0.5 + dy, 0.5, 1.5, "#587143");
  }
}

export function paintVisitor(rect: Paint, wx: number, weather: WeatherFrame, visit: Visit | null) {
  const p = onGlass(rect, wx);
  if (weather.season === "autumn" && weather.wet < 1 && weather.frost < 1) {
    const touch = visit?.kind === "bird" && visit.age >= 2420 && visit.age < 2750;
    const raised = touch ? 0.5 : 0;
    const amount = 1 - Math.max(weather.wet, weather.frost);
    p(63, 35.5 - raised, 2.5, 1, fade("#974c32", amount));
    p(62.5, 35 - raised, 1.5, 1, fade("#efa04e", amount));
    p(65, 35.5, 1.5, 0.5, fade("#8a513a", amount));
  }
  if (weather.prints) {
    const ink = fade("#5b7c9cc7", weather.prints);
    for (const x of [65, 71]) {
      p(x, 35.5, 1, 0.5, ink);
      p(x - 0.5, 35, 0.5, 0.5, ink);
      p(x + 1, 35, 0.5, 0.5, ink);
    }
  }
  if (!visit) return;
  if (visit.kind === "firefly") firefly(p, visit);
  else bird(p, visit, weather.season);
}
