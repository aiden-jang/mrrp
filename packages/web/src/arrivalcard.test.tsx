// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BLANK, DOODLE_INK, withCell } from "./doodle.js";
import { ArrivalCard } from "./RoomArrival.js";
import type { Arrival } from "./types.js";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const at = Date.parse("2026-04-02T01:14:00Z");
const drawing = withCell(BLANK, 4, 3, 2);
const card = (items: Arrival[], youAreHer = false) => (
  <ArrivalCard
    name={youAreHer ? "Rowan" : "Pip"}
    viewer={youAreHer ? "Pip" : "Rowan"}
    tz="America/Los_Angeles"
    items={items}
    youAreHer={youAreHer}
  />
);

it("keeps each note with its answer, preserving order, standalone lines and gift messages", () => {
  vi.useFakeTimers().setSystemTime(at + 60000);
  render(
    card([
      { kind: "line", at, text: "It made me laugh.", note: "You always take the long way home." },
      { kind: "line", at: at - 60000, text: "I read the one about the bus." },
      { kind: "line", at: at - 86400000, text: "He was on the window.", gift: "moth" },
    ]),
  );
  expect(screen.getByText("Welcome back, Rowan")).toBeTruthy();
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  expect(screen.getByText("It made me laugh.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Earlier moments (2)" }));
  const [answer, line, gift] = screen.getAllByRole("listitem");
  expect(answer!.textContent).toMatch(/Pip replied.*You always take.*It made me laugh/);
  expect(answer!.querySelector("time")?.dateTime).toBe(new Date(at).toISOString());
  expect(within(answer!).getByText("6:14 pm")).toBeTruthy();
  expect(line!.textContent).toMatch(/Pip left a message.*I read the one about the bus/);
  expect(gift!.textContent).toMatch(/Pip left you a moth.*Mar 31.*He was on the window/);
  fireEvent.click(screen.getByRole("button", { name: "Show just the latest" }));
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
});

it("shows drawing-only replies and lets each drawing expand independently", () => {
  render(
    card([
      { kind: "line", at, note: "Draw me something?", text: "", drawing },
      { kind: "drawn", at: at - 1, cells: drawing },
    ]),
  );
  fireEvent.click(screen.getByRole("button", { name: "Earlier moments (1)" }));
  const reply = screen.getByRole("button", { name: "Enlarge Pip’s reply drawing" });
  const frame = screen.getByRole("button", { name: "Enlarge Pip’s drawing" });
  expect(reply.closest("li")?.textContent).toContain("Draw me something?");
  expect(frame.querySelector("path")?.getAttribute("fill")).toBe(DOODLE_INK[2]);
  expect(frame.querySelector("path")?.getAttribute("d")).toContain("M4 3");
  fireEvent.click(frame);
  expect(frame.getAttribute("aria-expanded")).toBe("true");
  expect(reply.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(screen.getByRole("button", { name: "Shrink Pip’s drawing" }));
  expect(frame.getAttribute("aria-expanded")).toBe("false");
  reply.focus();
  fireEvent.click(reply);
  expect(reply.getAttribute("aria-expanded")).toBe("true");
  fireEvent.keyDown(reply, { key: "Escape" });
  expect(reply.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(reply);
});

it("keeps focus on the toggle, clears zoom, and opens the next recap without a reload", () => {
  const items: Arrival[] = [{ kind: "drawn", at, cells: drawing }];
  const { rerender } = render(card(items));
  fireEvent.click(screen.getByRole("button", { name: "Enlarge Pip’s drawing" }));
  const close = screen.getByRole("button", { name: "Put away recap" });
  close.focus();
  fireEvent.click(close);
  rerender(card(items));
  expect(screen.queryByRole("list")).toBeNull();
  const reopen = screen.getByRole("button", { name: "Reopen recap" });
  expect(document.activeElement).toBe(reopen);
  fireEvent.click(reopen);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Put away recap" }));
  expect(screen.getByRole("button", { name: "Enlarge Pip’s drawing" })).toBeTruthy();
  fireEvent.click(close);
  rerender(card([{ kind: "found", what: "piano", at: at + 5000 }]));
  expect(screen.getByText("Pip found the piano in the floorboards too.")).toBeTruthy();
  expect(screen.queryByText(/put a drawing/)).toBeNull();
});

it("respects both roles and shows no hint of an undisclosed find", () => {
  render(
    card(
      [
        { kind: "found", what: null, at },
        { kind: "found", what: "summon", at },
        { kind: "action", action: "brush", at },
        { kind: "kept", gift: "cap", at },
        { kind: "brought", treat: "yarn", at },
        { kind: "undrawn", at },
        { kind: "first", what: "rain", at },
      ],
      true,
    ),
  );
  expect(screen.getByText("Welcome back, Pip")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Earlier moments (6)" }));
  expect(screen.getByText("Rowan found something in here you haven't seen yet.")).toBeTruthy();
  expect(screen.getByText("Rowan found that you come when called too.")).toBeTruthy();
  expect(screen.getByText("Rowan brushed you.")).toBeTruthy();
  expect(screen.getByText("Rowan kept the bottle cap you left.")).toBeTruthy();
  expect(screen.getByText("Rowan left the yarn out for you.")).toBeTruthy();
  expect(screen.getByText(/Rowan took a photo/)).toBeTruthy();
  expect(screen.getByText(/rained on this room/)).toBeTruthy();
});

it("reports moods and taken treats to the companion", () => {
  render(
    card([
      { kind: "mood", at, mood: "good" },
      { kind: "took", at, treat: "catnip" },
    ]),
  );
  expect(screen.getByText("Pip said she was happy.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Earlier moments (1)" }));
  expect(screen.getByText("Pip got into the catnip you left out.")).toBeTruthy();
});
