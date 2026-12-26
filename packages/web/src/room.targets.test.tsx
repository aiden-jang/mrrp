// @vitest-environment jsdom
import { act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { room, type Room } from "./canvasHarness.js";

let current: Room | null = null;
afterEach(() => {
  current?.unmount();
  current = null;
});

function pointerEnvironment() {
  vi.stubGlobal("PointerEvent", MouseEvent);
  vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    width: 480,
    height: 480,
    right: 480,
    bottom: 480,
    toJSON: () => ({}),
  });
}

function tap(x: number, y: number) {
  const canvas = document.querySelector("canvas")!;
  const camera = Number(canvas.parentElement!.style.getPropertyValue("--room-camera"));
  for (const type of ["pointerdown", "pointerup"]) {
    act(() =>
      canvas.dispatchEvent(
        new MouseEvent(type, { clientX: (x - camera) * 6, clientY: y * 6, bubbles: true }),
      ),
    );
  }
}

describe("visiting the box", () => {
  it.each([
    ["left", 59],
    ["left", 67],
    ["right", 59],
    ["right", 67],
  ] as const)("walks from the %s before peeking for taps at row %d", (from, row) => {
    const touch = vi.fn();
    current = room({ waiting: from === "left", mood: "bored", boxOut: true, onTouch: touch });
    pointerEnvironment();
    tap(58, row);
    tap(58, row);
    expect(touch.mock.calls).toEqual([["box"], ["box"]]);
    const canvas = document.querySelector("canvas")!;
    current.run(50, 600, 50);
    expect(canvas.dataset.catPose).toBe("walk");
    current.run(650, 3000, 50);
    expect(canvas.dataset.catPose).toBe("peek");
    const camera = Number(canvas.parentElement!.style.getPropertyValue("--room-camera"));
    expect(Number(canvas.dataset.catX) + camera).toBe(58);
    current.run(3050, 5200, 50);
    expect(canvas.dataset.catPose).not.toBe("peek");
  });

  it("cancels a visit when she is called back to the door", () => {
    current = room({ mood: "bored", boxOut: true });
    pointerEnvironment();
    tap(58, 62);
    current.run(50, 400, 50);
    current.set({ waiting: true });
    for (let t = 500; t <= 3800; t += 100) {
      current.frame(t);
      expect(document.querySelector("canvas")!.dataset.catPose).not.toBe("peek");
    }
  });
});

describe("the redrawn room's targets", () => {
  it.each(["11:00", "19:50", "20:05", "21:50"])("uses the light at %s for both window taps", (time) => {
    current = room({ mood: "stressed" }, `2026-04-02T${time}:00Z`);
    pointerEnvironment();
    tap(70, 20);
    tap(70, 20);
    current.run(100, 800, 100);
    const beak = current.count("#e0a03f", 25, 35);
    const stars = current.count("rgba(255,239,180,1)", 8, 32);
    if (time < "20:00") {
      expect(beak).toBeGreaterThan(0);
      expect(stars).toBe(0);
    } else {
      expect(stars).toBeGreaterThan(0);
      expect(beak).toBe(0);
    }
    expect(current.count("#e0a03f", 40, 69)).toBe(0);
  });
  it("taps the enlarged window below its original bounds", () => {
    const touch = vi.fn();
    current = room({ onTouch: touch });
    pointerEnvironment();
    current.run(0, 300);
    act(() =>
      document
        .querySelector("canvas")!
        .dispatchEvent(new MouseEvent("pointerdown", { clientX: 420, clientY: 108 })),
    );
    expect(touch).toHaveBeenCalledWith("window");
  });

  it("taps the relocated cabinet", () => {
    const touch = vi.fn();
    current = room({ onTouch: touch });
    pointerEnvironment();
    current.run(0, 300);
    act(() =>
      document
        .querySelector("canvas")!
        .dispatchEvent(new MouseEvent("pointerdown", { clientX: 162, clientY: 252 })),
    );
    expect(touch).toHaveBeenCalledWith("shelf");
  });

  it.each(["window", "frame", "shelf", "door", "plant", "bed", "box"])(
    "activates %s from its named keyboard control even when another object overlaps",
    (key) => {
      const touch = vi.fn();
      let poke: ((key: string) => void) | undefined;
      current = room(
        {
          onTouch: touch,
          onProps: (_props, action) => {
            poke = action;
          },
          box: true,
          boxOut: true,
          role: "him",
        },
        "2026-04-02T23:00:00Z",
      );
      pointerEnvironment();
      current.run(0, 300);
      act(() => poke!(key));
      expect(touch).toHaveBeenCalledWith(key);
    },
  );
});
