// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BLANK, withCell } from "./doodle.js";
import { sceneFor } from "./hours.js";
import { paintPropHighlight } from "./propHighlight.js";
import { RoomThings } from "./RoomControls.js";
import { PROPS, PROP_LABELS } from "./roomTargets.js";
import type { RoomView } from "./types.js";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const scene = sceneFor({ tz: "UTC", homeHour: 18 }, Date.parse("2026-06-01T12:00Z"));
const items = PROPS.map(({ key }) => ({ key, label: PROP_LABELS[key]! }));

function tray() {
  const onPoke = vi.fn();
  const onHighlight = vi.fn();
  const controls = (view: Partial<RoomView>) => (
    <RoomThings
      items={items}
      view={view as RoomView}
      scene={scene}
      onPoke={onPoke}
      onHighlight={onHighlight}
    />
  );
  const { rerender, unmount } = render(controls({}));
  const summary = screen.getByText("Things in the room");
  fireEvent.click(summary);
  return {
    onPoke,
    onHighlight,
    summary,
    unmount,
    update: (view: Partial<RoomView>) => rerender(controls(view)),
  };
}

it("keeps the native disclosure and exact names, and only pokes on activation", () => {
  const { onPoke, onHighlight, summary, unmount } = tray();
  expect(summary.closest("details")?.open).toBe(true);
  expect(screen.getAllByRole("button")).toHaveLength(6);
  const picture = screen.getByRole("button", { name: "the picture on the wall" });
  expect(picture.textContent).toBe("Picture");
  expect(picture.querySelector('svg[aria-hidden="true"] path')).toBeTruthy();
  expect(onHighlight).not.toHaveBeenCalled();
  fireEvent.focus(picture);
  expect(onHighlight).toHaveBeenLastCalledWith("frame");
  expect(onPoke).not.toHaveBeenCalled();
  fireEvent.click(picture);
  expect(onPoke).toHaveBeenCalledExactlyOnceWith("frame");
  fireEvent.blur(picture);
  expect(onHighlight).toHaveBeenLastCalledWith(null);
  const bed = screen.getByRole("button", { name: "the bed" });
  fireEvent.pointerOver(bed, { pointerType: "mouse" });
  expect(onHighlight).toHaveBeenLastCalledWith("bed");
  fireEvent.pointerOut(bed, { pointerType: "mouse" });
  expect(onHighlight).toHaveBeenLastCalledWith(null);
  fireEvent.focus(bed);
  fireEvent.click(summary);
  fireEvent(summary.closest("details")!, new Event("toggle"));
  expect(onHighlight).toHaveBeenLastCalledWith(null);
  fireEvent.click(summary);
  expect(bed.hasAttribute("data-highlighted")).toBe(false);
  fireEvent.focus(bed);
  unmount();
  expect(onHighlight).toHaveBeenLastCalledWith(null);
});

it("shows live furniture and clears the box highlight when the box goes away", () => {
  const { update, onHighlight } = tray();
  update({
    boxOut: true,
    blanket: { key: "moss", stripe: true },
    doodle: { cells: withCell(BLANK, 3, 4, 3), at: 1, mine: true },
  });
  expect(screen.getByText("Bed").querySelector('path[fill="#9db184"]')).toBeTruthy();
  expect(screen.getByText("Picture").querySelector('path[fill="#d78aa0"]')).toBeTruthy();
  const box = screen.getByRole("button", { name: "the box" });
  fireEvent.focus(box);
  expect(onHighlight).toHaveBeenLastCalledWith("box");
  update({ box: true });
  expect(screen.getByText("Box")).toBe(box);
  update({});
  expect(screen.queryByText("Box")).toBeNull();
  expect(onHighlight).toHaveBeenLastCalledWith(null);
});

it("clears taps after a short pulse and never clears a later keyboard target", () => {
  vi.useFakeTimers();
  const { onHighlight, onPoke } = tray();
  const plant = screen.getByRole("button", { name: "the plant" });
  fireEvent.click(plant, { detail: 1 });
  expect(onHighlight).toHaveBeenLastCalledWith("plant");
  expect(onPoke).toHaveBeenCalledExactlyOnceWith("plant");
  act(() => vi.advanceTimersByTime(1500));
  expect(onHighlight).toHaveBeenLastCalledWith(null);
  fireEvent.click(plant, { detail: 1 });
  fireEvent.focus(screen.getByText("Door"));
  act(() => vi.advanceTimersByTime(1500));
  expect(onHighlight).toHaveBeenLastCalledWith("door");
});

it("outlines projected bounds, respects reduced motion and skips a missing box", () => {
  const paint = vi.fn();
  paintPropHighlight(paint, "box", 0, true, false);
  paintPropHighlight(paint, null, 0, true, true);
  expect(paint).not.toHaveBeenCalled();
  paintPropHighlight(paint, "window", 0, true, false);
  expect(paint).toHaveBeenCalledWith(52.5, 2.5, 3, 1, "#fff4be");
  const still = [...paint.mock.calls];
  paint.mockClear();
  paintPropHighlight(paint, "window", 600, true, false);
  expect(paint.mock.calls).toEqual(still);
  paint.mockClear();
  paintPropHighlight(paint, "window", 600, false, false);
  expect(paint.mock.calls).not.toEqual(still);
  paintPropHighlight(paint, "box", 0, true, true);
  expect(paint).toHaveBeenCalledWith(42.5, 69.5, 3, 1, "#fff4be");
});
