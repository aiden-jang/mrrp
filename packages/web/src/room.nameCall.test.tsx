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
