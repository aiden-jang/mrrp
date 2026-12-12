// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DOODLE_CELLS } from "./doodle.js";
import { SaidPanel } from "./screens.js";

afterEach(cleanup);

const at = Date.parse("2026-04-02T12:00:00Z");
const said = {
  notes: [
    { day: 1, text: "Your favorite spot.", answers: [{ text: "", at, drawing: "1".repeat(DOODLE_CELLS) }] },
  ],
  total: 1,
  lines: [{ at: at + 1000, text: "Found this outside.", gift: "leaf" as const }],
};

it("keeps a drawing-only answer and date with its note, separate from a gift message", () => {
  const unsay = vi.fn();
  render(<SaidPanel said={said} youAreHer them="Jamie" onClose={vi.fn()} onUnsay={unsay} />);
  const note = screen.getByText("Your favorite spot.").closest("li")!;
  expect(within(note).getByRole("img", { name: "A pixel drawing attached to this reply" })).toBeTruthy();
  expect(note.querySelector("time")?.dateTime).toBe(new Date(at).toISOString());
  expect(note.textContent).not.toContain("Found this outside.");
  const gift = screen.getByText("with a leaf").closest("li")!;
  expect(gift.textContent).toContain("Found this outside.");
  fireEvent.click(within(note).getByRole("button", { name: "take it back" }));
  expect(unsay).toHaveBeenCalledExactlyOnceWith(at);
});

it("keeps the companion’s view read-only even if a take-back handler is supplied", () => {
  render(<SaidPanel said={said} youAreHer={false} them="Bean" onClose={vi.fn()} onUnsay={vi.fn()} />);
  expect(screen.getByText("Bean said back")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "take it back" })).toBeNull();
});
