// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { sceneFor } from "./hours.js";
import { Clock } from "./RoomMarks.js";
import { useMinute } from "./useMinute.js";

function RoomTime() {
  const at = useMinute();
  return <Clock scene={sceneFor({ tz: "Asia/Kolkata", homeHour: 19 }, at)} />;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("ticks at the room’s minute boundary, including midnight in a half-hour zone", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-11T18:29:59.900Z"));
  const { unmount } = render(<RoomTime />);
  const clock = screen.getByLabelText("Room time, 11:59 pm");
  expect(clock.getAttribute("datetime")).toBe("23:59");
  act(() => {
    vi.advanceTimersByTime(99);
  });
  expect(clock.textContent).toBe("11:59 pm");
  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(clock.textContent).toBe("12:00 am");
  expect(clock.getAttribute("datetime")).toBe("00:00");
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it("pauses when hidden and catches up as soon as the room is visible", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-11T06:26:11Z"));
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  render(<RoomTime />);
  const clock = screen.getByLabelText("Room time, 11:56 am");
  hidden.mockReturnValue(true);
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  act(() => {
    vi.advanceTimersByTime(4 * 60_000);
  });
  expect(clock.textContent).toBe("11:56 am");
  hidden.mockReturnValue(false);
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(clock.textContent).toBe("12:00 pm");
});
