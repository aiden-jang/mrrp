// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BLANK, DOODLE_INK } from "./doodle.js";
import { FrameSheet } from "./FrameSheet.js";

afterEach(cleanup);

function historyButton(name: "Undo" | "Redo" | "Clear") {
  const history = screen.getByRole("group", { name: "Drawing history" });
  return within(history).getByRole<HTMLButtonElement>("button", { name });
}

function drawingTool(name: string) {
  const tools = screen.getByRole("group", { name: "Drawing tools" });
  return within(tools).getByRole<HTMLButtonElement>("button", { name });
}

function pointer(target: HTMLElement | Window, type: string, pointerId: number) {
  const event = new Event(type, { bubbles: true });
  Object.defineProperty(event, "pointerId", { value: pointerId });
  fireEvent(target, event);
}

it("pauses drawing controls while the current draft is being saved", () => {
  const onSave = vi.fn();
  const { rerender } = render(<FrameSheet current={null} saving={false} onSave={onSave} />);
  fireEvent.click(screen.getByRole("button", { name: "Draw something for the frame" }));
  fireEvent.click(screen.getByLabelText(/^Row 1, column 1:/));
  rerender(<FrameSheet current={null} saving={true} onSave={onSave} />);
  expect((screen.getByLabelText(/^Row 1, column 2:/) as HTMLButtonElement).disabled).toBe(true);
  expect(historyButton("Clear").disabled).toBe(true);
  expect(historyButton("Undo").disabled).toBe(true);
  expect(drawingTool("rose").disabled).toBe(true);
});

it("keeps the drawing on a failed save and closes only after a successful retry", async () => {
  const onSave = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  render(<FrameSheet current={null} saving={false} onSave={onSave} />);
  fireEvent.click(screen.getByRole("button", { name: "Draw something for the frame" }));
  const first = screen.getByLabelText(/^Row 1, column 1:/);
  fireEvent.click(first);
  const paintedLabel = first.getAttribute("aria-label");
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Hang it up" })));
  expect(screen.getByLabelText(paintedLabel!)).toBe(first);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Hang it up" })));
  expect(onSave.mock.calls[0]![0]).toBe(onSave.mock.calls[1]![0]);
  expect(screen.queryByRole("group", { name: /^Drawing,/ })).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Draw something for the frame" }));
});

it("uses one Tab stop for the canvas and arrow keys to reach another cell", () => {
  render(<FrameSheet current={null} saving={false} onSave={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Draw something for the frame" }));
  const first = screen.getByLabelText(/^Row 1, column 1:/);
  expect(document.activeElement).toBe(first);
  fireEvent.keyDown(first, { key: "ArrowRight" });
  const second = screen.getByLabelText(/^Row 1, column 2:/);
  expect(document.activeElement).toBe(second);
  expect(first.tabIndex).toBe(-1);
  expect(second.tabIndex).toBe(0);
  fireEvent.keyDown(second, { key: "Escape" });
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Draw something for the frame" }));
});

it("undoes a complete stroke and can undo clearing the drawing", () => {
  render(<FrameSheet current={null} saving={false} onSave={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Draw something for the frame" }));
  const first = screen.getByLabelText(/^Row 1, column 1:/);
  const second = screen.getByLabelText(/^Row 1, column 2:/);
  pointer(first, "pointerdown", 1);
  pointer(second, "pointerover", 1);
  pointer(window, "pointerup", 1);
  fireEvent.click(historyButton("Clear"));
  fireEvent.click(historyButton("Undo"));
  expect(first.getAttribute("aria-label")).toContain("ink");
  expect(second.getAttribute("aria-label")).toContain("ink");
  fireEvent.click(historyButton("Undo"));
  expect(first.getAttribute("aria-label")).toContain("rub out");
  expect(second.getAttribute("aria-label")).toContain("rub out");
});

it("ends an interrupted stroke when the window loses focus", () => {
  render(<FrameSheet current={null} saving={false} onSave={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Draw something for the frame" }));
  const first = screen.getByLabelText(/^Row 1, column 1:/);
  const second = screen.getByLabelText(/^Row 1, column 2:/);
  pointer(first, "pointerdown", 1);
  fireEvent.blur(window);
  pointer(second, "pointerover", 1);
  expect(second.getAttribute("aria-label")).toContain("rub out");
  pointer(second, "pointerdown", 2);
  pointer(window, "pointerup", 2);
  fireEvent.click(historyButton("Undo"));
  expect(first.getAttribute("aria-label")).toContain("ink");
  expect(second.getAttribute("aria-label")).toContain("rub out");
});

it("ignores another pointer until the current stroke ends", () => {
  render(<FrameSheet current={null} saving={false} onSave={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Draw something for the frame" }));
  const first = screen.getByLabelText(/^Row 1, column 1:/);
  const second = screen.getByLabelText(/^Row 1, column 2:/);
  pointer(first, "pointerdown", 1);
  pointer(second, "pointerdown", 2);
  pointer(window, "pointerup", 2);
  expect(second.getAttribute("aria-label")).toContain("rub out");
  pointer(second, "pointerover", 1);
  expect(second.getAttribute("aria-label")).toContain("ink");
  pointer(window, "pointerup", 1);
  fireEvent.click(historyButton("Undo"));
  expect(first.getAttribute("aria-label")).toContain("rub out");
  expect(second.getAttribute("aria-label")).toContain("rub out");
});

it("fills a fast drag, redoes it as a single stroke and drops redo after a new mark", () => {
  render(<FrameSheet current={null} saving={false} onSave={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Draw something for the frame" }));
  const first = screen.getByLabelText(/^Row 1, column 1:/);
  const last = screen.getByLabelText(/^Row 4, column 4:/);
  const preview = screen.getByRole("img", { name: "Drawing preview" });
  const redo = historyButton("Redo");
  pointer(first, "pointerdown", 1);
  pointer(last, "pointerover", 1);
  pointer(window, "pointerup", 1);
  expect(screen.getByLabelText("Row 2, column 2: ink")).toBeDefined();
  expect(preview.querySelectorAll("rect")).toHaveLength(4);
  fireEvent.keyDown(first, { key: "z", ctrlKey: true });
  expect(preview.querySelectorAll("rect")).toHaveLength(0);
  fireEvent.click(redo);
  expect(preview.querySelectorAll("rect")).toHaveLength(4);
  fireEvent.click(historyButton("Clear"));
  fireEvent.keyDown(first, { key: "z", metaKey: true });
  expect(preview.querySelectorAll("rect")).toHaveLength(4);
  fireEvent.keyDown(first, { key: "Z", metaKey: true, shiftKey: true });
  expect(preview.querySelectorAll("rect")).toHaveLength(0);
  fireEvent.click(historyButton("Undo"));
  expect(redo.disabled).toBe(false);
  fireEvent.click(first);
  expect(redo.disabled).toBe(false);
  fireEvent.click(screen.getByLabelText(/^Row 1, column 2:/));
  expect(redo.disabled).toBe(true);
});

it("previews the selected color and erases a pixel before attaching a reply", async () => {
  const onSave = vi.fn().mockResolvedValue(true);
  render(<FrameSheet purpose="reply" current={null} saving={false} onSave={onSave} />);
  fireEvent.click(screen.getByRole("button", { name: "Draw a reply" }));
  const preview = screen.getByRole("img", { name: "Drawing preview" });
  const rose = drawingTool("rose");
  fireEvent.click(rose);
  expect(rose.getAttribute("aria-pressed")).toBe("true");
  const first = screen.getByLabelText(/^Row 1, column 1:/);
  fireEvent.click(first);
  fireEvent.click(screen.getByLabelText(/^Row 1, column 2:/));
  expect(preview.querySelector("rect")?.getAttribute("fill")).toBe(DOODLE_INK[3]);
  fireEvent.click(drawingTool("Erase"));
  fireEvent.click(first);
  expect(preview.querySelectorAll("rect")).toHaveLength(1);
  expect(preview.querySelector("rect")?.getAttribute("x")).toBe("1");
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Attach drawing" })));
  expect(onSave).toHaveBeenCalledWith("03" + BLANK.slice(2));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Draw a reply" }));
});

it.each(["frame", "reply"] as const)(
  "stops %s drawing arrows at each edge without jumping rows or columns",
  (purpose) => {
    render(<FrameSheet purpose={purpose} current={null} saving={false} onSave={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /^Draw / }));
    for (const [label, key] of [
      [/^Row 1, column 2:/, "ArrowUp"],
      [/^Row 2, column 1:/, "ArrowLeft"],
      [/^Row 2, column 15:/, "ArrowRight"],
      [/^Row 9, column 8:/, "ArrowDown"],
    ] as const) {
      const edge = screen.getByLabelText(label);
      act(() => edge.focus());
      fireEvent.keyDown(edge, { key });
      expect(document.activeElement).toBe(edge);
    }
  },
);
