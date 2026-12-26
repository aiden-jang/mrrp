// @vitest-environment jsdom
import { fireEvent } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { room, type Room } from "./canvasHarness.js";
import { TOY_MS } from "./catToys.js";

let current: Room;
afterEach(() => current.unmount());

const canvas = () => document.querySelector("canvas")!;
const worldX = () =>
  Number(canvas().dataset.catX) + Number(canvas().parentElement!.style.getPropertyValue("--room-camera"));

function start(kind: keyof typeof TOY_MS) {
  if (kind === "mouse") {
    for (const key of kind) fireEvent.keyDown(canvas(), { key });
  } else current.set({ leftOut: kind });
}

it("pivots after a laser reversal, follows with steps and pounces only after reaching the dot", () => {
  current = room({ together: true });
  vi.spyOn(canvas(), "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    width: 480,
    height: 480,
  } as DOMRect);
  const point = (type: string, x: number) => {
    const event = new MouseEvent(type, { clientX: x * 6, clientY: 65 * 6, bubbles: true });
    Object.defineProperty(event, "pointerId", { value: 1 });
    fireEvent(canvas(), event);
  };
  point("pointerdown", 71);
  current.frame(500);
  point("pointermove", 76);
  const start = worldX();
  current.run(540, 820, 40);
  const right = worldX();
  expect(right).toBeGreaterThan(start + 4);
  expect(canvas().dataset.catPose).toBe("walk");
  point("pointermove", 6);
  current.run(860, 1220, 40);
  expect(worldX()).toBeLessThan(right);
  expect(canvas().dataset.catPose).toBe("walk");
  const poses = new Set<string>();
  for (let t = 1260; t < 3200; t += 40) {
    current.frame(t);
    poses.add(canvas().dataset.catPose!);
  }
  expect(poses).toContain("loaf");
  expect(poses).toContain("pounce");
  expect(canvas().dataset.catPose).toBe("perk");
  point("pointerup", 6);
});

it.each(["yarn", "catnip", "mouse", "zoom"] as const)(
  "takes real steps during %s and saves the reaction pose for landing",
  (kind) => {
    if (kind === "zoom") vi.spyOn(Math, "random").mockReturnValue(0);
    current = room({ together: true });
    const from = kind === "zoom" ? 45000 : 0;
    if (kind === "zoom") current.run(1000, from, 1000);
    else start(kind);
    const duration = kind === "zoom" ? 2400 : TOY_MS[kind];
    const poses = new Set<string>();
    const profiles = new Set<number>();
    let previous = worldX();
    for (let age = 80; age < duration; age += 80) {
      current.frame(from + age);
      const pose = canvas().dataset.catPose!;
      const x = worldX();
      poses.add(pose);
      if (Math.abs(x - previous) > 1) {
        expect(pose).toBe("walk");
        const [left, right] = current.furSpan()!;
        if (right - left >= 26) profiles.add(Math.sign(x - previous));
      }
      previous = x;
    }
    expect(profiles).toEqual(new Set([-1, 1]));
    expect(poses.has(kind === "zoom" ? "play" : "pounce")).toBe(true);
  },
);

it.each([
  ["yarn", "#d78aa0"],
  ["catnip", "#dbc499"],
  ["mouse", "rgba(187,151,127,1)"],
] as const)("keeps the %s visible beside her without chasing in reduced motion", (kind, color) => {
  current = room({ together: true }, undefined, true);
  const initial = worldX();
  start(kind);
  for (const t of [250, 2500, TOY_MS[kind] - 300]) {
    current.frame(t);
    expect(current.count(color, 60, 69)).toBeGreaterThan(0);
    expect(worldX()).toBe(initial);
    expect(canvas().dataset.catPose).toBe("perk");
  }
  current.frame(TOY_MS[kind]);
  expect(current.count(color, 60, 69)).toBe(0);
});

it.each([
  ["yarn", "#d78aa0", 2000],
  ["catnip", "#dbc499", 500],
  ["mouse", "rgba(187,151,127,1)", 3500],
] as const)("draws the %s in front of the box", (kind, color, time) => {
  current = room({ together: true, boxOut: true });
  start(kind);
  current.run(100, time, 100);
  const offset = Number(canvas().parentElement!.style.getPropertyValue("--room-camera"));
  expect(current.count(color, 60, 67, 44 - offset, 71 - offset)).toBeGreaterThan(0);
});
