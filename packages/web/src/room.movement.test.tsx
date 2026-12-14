// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { room, type Room } from "./canvasHarness.js";
import * as comfort from "./catComfort.js";

let current: Room | null = null;
afterEach(() => {
  current?.unmount();
  current = null;
});

it("draws the same progress at low and high refresh rates", () => {
  const positions = [30, 60, 144].map((fps) => {
    current = room({ firstEver: true }, "2026-04-02T14:00:00Z");
    for (let frame = 1; frame / fps < 0.3; frame++) current.frame((frame / fps) * 1000);
    current.frame(300);
    const span = current.furSpan();
    expect(span).not.toBeNull();
    current.unmount();
    current = null;
    return span![0];
  });
  expect(Math.max(...positions) - Math.min(...positions)).toBeLessThanOrEqual(1);
});

it("stops moving horizontally before she rests", () => {
  const poses = vi.spyOn(comfort, "gesturePose");
  current = room({ firstEver: true }, "2026-04-02T14:00:00Z");
  let previousPose = "";
  let previousLeft = 0;
  let idleShift = 0;
  let walkingFrames = 0;
  let restingFrames = 0;
  for (let at = 16; at <= 2400; at += 16) {
    current.frame(at);
    const pose = poses.mock.lastCall![0];
    const left = current.furSpan()![0];
    if (pose === "walk") walkingFrames++;
    else {
      restingFrames++;
      if (previousPose === pose) idleShift += Math.abs(left - previousLeft);
    }
    previousPose = pose;
    previousLeft = left;
  }
  expect(walkingFrames).toBeGreaterThan(0);
  expect(restingFrames).toBeGreaterThan(0);
  expect(idleShift).toBe(0);
});

it("keeps the camera crop over the painted cat and clears it while she hides", () => {
  current = room({ firstEver: true }, "2026-04-02T14:00:00Z");
  const canvas = document.querySelector("canvas")!;
  const anchor = canvas.dataset;
  current.run(32, 640, 32);
  expect(anchor.catPose).toBe("walk");
  expect(current.count("#7cb342", 44, 67)).toBeGreaterThan(0);
  const [left, right] = current.furSpan()!;
  expect(Number(anchor.catX)).toBeGreaterThan(left);
  expect(Number(anchor.catX)).toBeLessThan(right);
  expect(Number(anchor.catY)).toBe(67);
  current.set({ hideSeek: { id: "round", phase: "hiding", checked: [] } });
  current.frame(672);
  expect(anchor.catPose).toBeUndefined();
  expect(anchor.catX).toBeUndefined();
  expect(anchor.catY).toBeUndefined();
  current.set({ hideSeek: null });
  current.run(704, 2304, 32);
  expect(anchor.catPose).toBeDefined();
  expect(anchor.catPose).not.toBe("walk");
});

it("skips the stride and stays still on arrival for reduced motion", () => {
  current = room({ firstEver: true }, "2026-04-02T14:00:00Z", true);
  const canvas = document.querySelector("canvas")!;
  const anchor = canvas.dataset;
  const worldX = () =>
    Number(anchor.catX) + Number(canvas.parentElement!.style.getPropertyValue("--room-camera"));
  const initial = worldX();
  expect(initial).toBeGreaterThan(19);
  for (const time of [250, 500, 1000, 1500]) {
    current.frame(time);
    expect(anchor.catPose).not.toBe("walk");
    expect(worldX()).toBe(initial);
  }
});
