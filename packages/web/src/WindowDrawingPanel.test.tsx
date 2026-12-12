// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { WindowStroke } from "./types.js";
import type { useRoomActions } from "./useRoomActions.js";
import { WindowDrawingPanel } from "./WindowDrawingPanel.js";

afterEach(cleanup);

it("previews saved and draft strokes while closed and keeps the selected ink through a failed save", () => {
  const saved: WindowStroke = { id: "saved", ink: "leaf", points: [[1, 2]] };
  const draft: WindowStroke = {
    id: "draft",
    ink: "rose",
    points: [
      [3, 4],
      [6, 5],
    ],
  };
  const actions = {
    windowDrawingReady: true,
    windowDrawingOpen: true,
    windowDrawingDirty: true,
    windowDrawingPending: false,
    windowDrawingError: null,
    windowStrokes: [saved, draft],
    windowDraft: [draft],
    setWindowDrawingOpen: vi.fn(),
    saveWindowDrawing: vi.fn(),
    undoWindowStroke: vi.fn(),
  } as unknown as ReturnType<typeof useRoomActions>;
  const ui = () => <WindowDrawingPanel actions={actions} />;
  const { rerender } = render(ui());
  const summary = screen.getByText("Draw on the window");
  fireEvent.click(screen.getByRole("button", { name: "Rose" }));
  actions.windowDrawingOpen = false;
  rerender(ui());
  expect(summary.querySelector("circle")?.getAttribute("cx")).toBe("1");
  expect(summary.querySelector("polyline")?.getAttribute("points")).toBe("3,4 6,5");
  expect(summary.getAttribute("aria-description")).toBe("1 unsaved stroke");
  actions.windowDrawingPending = true;
  rerender(ui());
  expect(summary.getAttribute("aria-description")).toBe("Saving…");
  actions.windowDrawingPending = false;
  actions.windowDrawingError = "Try again.";
  rerender(ui());
  expect(summary.getAttribute("aria-description")).toBe("Try again.");
  actions.windowDrawingOpen = true;
  rerender(ui());
  expect(screen.getByRole("alert").textContent).toBe("Try again.");
  expect(screen.getByRole("button", { name: "Rose", pressed: true })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Save strokes" }));
  expect(actions.saveWindowDrawing).toHaveBeenCalledOnce();
});
