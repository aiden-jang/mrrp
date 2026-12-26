// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { room, type Room } from "./canvasHarness.js";
import * as art from "./moodArt.js";
import * as moon from "./moon.js";
import * as seasons from "./season.js";

let current: Room | null = null;
afterEach(() => {
  current?.unmount();
  current = null;
});

it.each(["done", "stressed"] as const)(
  "leaves the %s bedding behind for a round trip to the door",
  (mood) => {
    const floor = vi.spyOn(art, "restingSpot");
    const quilt = vi.spyOn(art, "cover");
    current = room({ mood });
    const start = floor.mock.lastCall![2];
    expect(quilt).toHaveBeenCalled();
    quilt.mockClear();
    current.set({ waiting: true });
    current.run(200, 2000, 200);
    expect(quilt).not.toHaveBeenCalled();
    current.set({ waiting: false });
    current.frame(2050);
    expect(quilt).not.toHaveBeenCalled();
    current.run(2200, 4000, 200);
    expect(quilt).toHaveBeenCalled();
    expect(floor.mock.calls.every(([, , x]) => x === start)).toBe(true);
  },
);

it.each([4, 30, 60, 120])("offers her belly after the same hold at %i fps", (fps) => {
  const found = vi.fn();
  current = room({ staying: true, together: true, onFound: found }, undefined, fps === 4);
  current.run(250, 6000, 250);
  for (let i = 6 * fps + 1; i / fps <= 6.25; i++) current.frame((i * 1000) / fps);
  expect(found).not.toHaveBeenCalledWith("belly");
  for (let i = Math.floor(fps * 6.25) + 1; i / fps <= 6.6; i++) current.frame((i * 1000) / fps);
  expect(found).toHaveBeenCalledExactlyOnceWith("belly");
});

it("changes cadence and ends a walk when the motion preference changes live", () => {
  const paint = vi.spyOn(art, "restingSpot");
  current = room({ mood: "bored", firstEver: true });
  current.frame(40);
  const canvas = document.querySelector("canvas")!;
  expect(canvas.dataset.catPose).toBe("walk");
  current.setReducedMotion(true);
  current.frame(60);
  expect(canvas.dataset.catPose).not.toBe("walk");
  paint.mockClear();
  current.run(80, 300, 20);
  expect(paint).not.toHaveBeenCalled();
  current.setReducedMotion(false);
  current.frame(320);
  current.frame(340);
  expect(paint).toHaveBeenCalledTimes(2);
});

it("pauses offscreen, allows a clean capture, and updates the calendar on return", async () => {
  let intersect!: (inView: boolean) => void;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(update: IntersectionObserverCallback) {
        intersect = (isIntersecting) =>
          update([{ isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
      }
      observe() {}
      disconnect() {}
    },
  );
  const paint = vi.spyOn(art, "restingSpot");
  const lunar = vi.spyOn(moon, "moonPhase");
  const plant = vi.spyOn(seasons, "seasonalPlantColors");
  const blob = new Blob(["room"]);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) => done(blob));
  let capture!: () => Promise<Blob | null>;
  current = room({
    onCapture: (fn) => {
      capture = fn;
    },
  });
  intersect(false);
  paint.mockClear();
  current.run(100, 2500, 100);
  expect(paint).not.toHaveBeenCalled();
  const pending = capture();
  current.frame(2700);
  await expect(pending).resolves.toBe(blob);
  current.frame(3000);
  expect(paint).toHaveBeenCalledTimes(1);
  current.set({ windowArt: { revision: 1, strokes: [] } });
  current.frame(3100);
  current.set({ windowArt: { revision: 1, strokes: [] } });
  current.frame(3200);
  expect(paint).toHaveBeenCalledTimes(2);
  vi.setSystemTime(new Date("2026-12-15T23:00:00Z"));
  current.set({ waiting: true });
  intersect(true);
  current.frame(8000);
  expect(paint).toHaveBeenCalledTimes(3);
  expect(lunar.mock.lastCall![0].getUTCMonth()).toBe(11);
  expect(plant).toHaveBeenLastCalledWith("winter");
  expect(document.querySelector("canvas")!.dataset.catPose).not.toBe("walk");
});
