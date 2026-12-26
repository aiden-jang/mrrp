// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { room } from "./canvasHarness.js";
import { SHELF_TIP_MS } from "./shelftrip.js";
import { play } from "./sound.js";
import type { RoomView } from "./types.js";
import { useRoomFeedback } from "./useRoomFeedback.js";

vi.mock("./sound.js", async (original) => ({
  ...(await original<typeof import("./sound.js")>()),
  play: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

function snapshot(overrides: Partial<RoomView> = {}) {
  return { catMoodAt: null, theirRecent: [], youAreHer: false, bothHereNow: false, ...overrides } as RoomView;
}

function feedback(initialProps: RoomView | null = null) {
  return renderHook((view: RoomView | null) => useRoomFeedback(view, false), { initialProps });
}

it("hears the first live mood and pet after loading an empty room", () => {
  const { result, rerender } = feedback();
  rerender(snapshot());
  rerender(snapshot({ catMoodAt: 10 }));
  const updated = snapshot({ catMoodAt: 10, theirRecent: [{ action: "pet", at: 12 }] });
  rerender(updated);
  rerender({ ...updated });
  expect(vi.mocked(play).mock.calls).toEqual([["chirp"], ["purr"]]);
  expect(result.current.nudge).toBe(2);
});

it("stays quiet for old activity on load and when an older response arrives out of order", () => {
  const { result, rerender } = feedback();
  const history = snapshot({ catMoodAt: 10, theirRecent: [{ action: "shelf", at: 12 }] });
  rerender(history);
  rerender(snapshot({ catMoodAt: 8, theirRecent: [{ action: "pet", at: 9 }] }));
  rerender(history);
  expect(play).not.toHaveBeenCalled();
  expect(result.current.nudge).toBe(0);
  expect(result.current.shelfAt).toBeNull();
});

it("does not echo the chirp already played by the person choosing a mood", () => {
  const { result, rerender } = feedback(snapshot({ youAreHer: true, catMoodAt: 10 }));
  rerender(snapshot({ youAreHer: true, catMoodAt: 20 }));
  expect(play).not.toHaveBeenCalled();
  expect(result.current.nudge).toBe(0);
});

it("starts the first live shelf trip and thumps once when the mug tips", () => {
  const { result, rerender } = feedback(snapshot());
  const canvas = room();
  try {
    rerender(snapshot({ shelfDown: true, theirRecent: [{ action: "shelf", at: 12 }] }));
    expect(result.current.shelfAt).toBe(12);
    expect(result.current.nudge).toBe(1);
    canvas.set({ shelfDown: true, shelfAt: result.current.shelfAt });
    canvas.run(16, SHELF_TIP_MS - 1);
    expect(play).not.toHaveBeenCalledWith("thump");
    canvas.run(SHELF_TIP_MS, SHELF_TIP_MS + 500);
    expect(vi.mocked(play).mock.calls.filter(([cue]) => cue === "thump")).toHaveLength(1);
  } finally {
    canvas.unmount();
  }
});

it("restarts the arrival highlight after a quick departure", () => {
  vi.useFakeTimers();
  const { result, rerender } = feedback(snapshot());
  rerender(snapshot({ bothHereNow: true }));
  expect(result.current.arriving).toBe(true);
  act(() => void vi.advanceTimersByTime(500));
  rerender(snapshot());
  expect(result.current.arriving).toBe(false);
  rerender(snapshot({ bothHereNow: true }));
  act(() => void vi.advanceTimersByTime(1500));
  expect(result.current.arriving).toBe(true);
  act(() => void vi.advanceTimersByTime(500));
  expect(result.current.arriving).toBe(false);
});
