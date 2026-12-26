// @vitest-environment jsdom
import { fireEvent } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { room, type Room } from "./canvasHarness.js";

let current: Room;
afterEach(() => current.unmount());

function callBean() {
  for (const key of "Bean") fireEvent.keyDown(document.querySelector("canvas")!, { key });
}

it("answers the actual name once and finishes the pounce even if the mood changes", () => {
  const onFound = vi.fn();
  current = room({ mood: "bored", onFound });
  callBean();
  expect(onFound).toHaveBeenCalledExactlyOnceWith("herName");
  current.frame(530);
  current.set({ mood: "done" });
  expect(current.count("#de5663", 0, 79)).toBe(0);
  current.frame(1100);
  expect(current.count("#de5663", 0, 79)).toBeGreaterThan(20);
  current.frame(6200);
  expect(current.count("#de5663", 0, 79)).toBe(0);
});

it("settles with a still pair of Zs when called at night with reduced motion", () => {
  current = room({}, "2026-04-02T23:00:00Z", true);
  callBean();
  current.frame(250);
  current.frame(500);
  const span = current.furSpan();
  expect(span).not.toBeNull();
  expect(current.count("#ffeeda", 0, 79)).toBeGreaterThanOrEqual(14);
  for (const time of [750, 1500, 3000, 6000]) {
    current.frame(time);
    expect(current.furSpan()).toEqual(span);
    expect(current.count("#ffeeda", 0, 79)).toBeGreaterThanOrEqual(14);
  }
});

it("lets a tap call a Korean name without synthesizing keystrokes and pauses it for a shared game", () => {
  const found = vi.fn();
  let call!: () => void;
  current = room({
    look: { name: "두부", fur: "#faaf6a", furDk: "#bc672c", belly: "#fff5db", eyes: "#667840", tabby: false },
    mood: "bored",
    onProps: (_items, _poke, _highlight, trigger) => {
      call = trigger;
    },
    onFound: found,
  });
  call();
  expect(found).toHaveBeenCalledExactlyOnceWith("herName");
  current.frame(1100);
  expect(current.count("#de5663", 0, 79)).toBeGreaterThan(20);
  current.set({ sharedGame: "piano" });
  call();
  expect(found).toHaveBeenCalledTimes(1);
  current.frame(1200);
  expect(current.count("#de5663", 0, 79)).toBe(0);
});

it.each([
  [292, 1],
  [347, 3],
  [354, 2],
  [354, 3],
  [730, 1],
])("keeps the cat beside the keyboard at width %i and pixel ratio %i", (width, ratio) => {
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(width);
  vi.stubGlobal("devicePixelRatio", ratio);
  current = room({ compact: true }, "2026-04-02T23:00:00Z", true);
  current.set({ sharedGame: "piano" });
  current.run(100, 2000, 100);
  const canvas = document.querySelector("canvas")!;
  const viewport = (80 * canvas.width) / canvas.height;
  const [left, right] = current.furSpan()!;
  expect(left).toBeGreaterThan(0);
  expect(right).toBeLessThan(viewport * 0.24);
});
