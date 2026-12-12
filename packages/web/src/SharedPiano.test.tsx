// @vitest-environment jsdom
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SharedPiano } from "./SharedPiano.js";
import { playPianoNote } from "./sound.js";
import type { RoomPlay } from "./types.js";

vi.mock("./sound.js", () => ({ playPianoNote: vi.fn() }));
type Duet = Extract<RoomPlay, { kind: "piano" }>;
const controls = document.createElement("div");
beforeEach(() => {
  vi.useFakeTimers();
  document.body.appendChild(controls);
});
afterEach(() => {
  cleanup();
  controls.remove();
  vi.useRealTimers();
  vi.clearAllMocks();
});

function piano(initial: Partial<Duet> = {}) {
  let game: Duet = {
    id: "one",
    remainingMs: 45000,
    kind: "piano",
    first: "you",
    melody: [],
    answer: [],
    ...initial,
  };
  const send = vi.fn();
  const ui = (pending = false) => (
    <StrictMode>
      <SharedPiano game={game} partner="Robin" controls={controls} pending={pending} send={send} />
    </StrictMode>
  );
  const rendered = render(ui());
  return {
    send,
    unmount: rendered.unmount,
    update(next: Partial<Duet>, pending = false) {
      game = { ...game, ...next };
      rendered.rerender(ui(pending));
    },
  };
}

const button = (name: string) => within(controls).getByText(name, { selector: "button" });
const key = (number: number) =>
  document.querySelector<HTMLButtonElement>(`button[aria-label="Piano key ${number}"]`)!;
const finish = () =>
  act(() => {
    vi.runAllTimers();
  });

it("places five keyboard shortcuts over the scene and announces the turn in the footer", () => {
  const { send } = piano();
  const board = document.querySelector('[aria-label="Piano keys"]')!;
  expect(controls.contains(board)).toBe(false);
  expect(
    Array.from(board.querySelectorAll("button"), (item) => item.getAttribute("aria-keyshortcuts")),
  ).toEqual(["1", "2", "3", "4", "5"]);
  expect(controls.querySelector('[role="status"]')?.textContent).toMatch(/three notes/i);
  expect(send).not.toHaveBeenCalled();
});

it("keeps an unsent phrase for explicit retry, then locks the keys on acknowledgement", () => {
  const { send, update } = piano();
  fireEvent.click(key(2));
  fireEvent.keyDown(window, { key: "5" });
  expect(send).not.toHaveBeenCalled();
  key(3).focus();
  fireEvent.click(key(3));
  expect(send).toHaveBeenCalledExactlyOnceWith({ kind: "tune", notes: [1, 4, 2], round: "one" });
  update({}, true);
  fireEvent.click(key(3));
  expect(document.activeElement).toBe(key(3));
  expect(send).toHaveBeenCalledOnce();
  expect(within(controls).queryByText("Retry")).toBeNull();
  update({});
  expect(send).toHaveBeenCalledOnce();
  fireEvent.click(button("Retry"));
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[1]).toEqual(send.mock.calls[0]);
  update({ melody: [1, 4, 2] });
  expect(within(controls).queryByText("Retry")).toBeNull();
  expect(key(1).getAttribute("aria-disabled")).toBe("true");
  expect(controls.querySelector('[role="status"]')?.textContent).toContain("Robin");
  finish();
  expect(playPianoNote).toHaveBeenCalledTimes(3);
});

it("waits for the starter, plays the incoming phrase once and replays both parts in order", () => {
  const { send, update } = piano({ first: "them" });
  fireEvent.click(key(5));
  fireEvent.keyDown(window, { key: "1" });
  expect(playPianoNote).not.toHaveBeenCalled();
  update({ melody: [0, 3, 3] });
  act(() => {
    vi.advanceTimersByTime(200);
  });
  update({ melody: [0, 3, 3], remainingMs: 42000 });
  finish();
  const melody = [
    [0, true],
    [3, true],
    [3, true],
  ];
  expect(vi.mocked(playPianoNote).mock.calls).toEqual(melody);
  for (const n of [4, 1, 5]) fireEvent.click(key(n));
  expect(send).toHaveBeenCalledExactlyOnceWith({ kind: "tune", round: "one", notes: [3, 0, 4] });
  update({ answer: [3, 0, 4] });
  finish();
  vi.mocked(playPianoNote).mockClear();
  fireEvent.click(button("Replay"));
  finish();
  expect(vi.mocked(playPianoNote).mock.calls).toEqual([...melody, [3, false], [0, false], [4, false]]);
  expect(send).toHaveBeenCalledOnce();
  fireEvent.click(button("New duet"));
  expect(send).toHaveBeenLastCalledWith({ kind: "start", game: "piano", round: "one" });
});

it("plays the reply on the starter’s side and cancels pending notes across rounds and teardown", () => {
  const { update, unmount } = piano({ melody: [4, 0, 1] });
  update({ answer: [2, 4, 1] });
  act(() => {
    vi.advanceTimersByTime(250);
  });
  expect(playPianoNote).toHaveBeenCalledExactlyOnceWith(2, true);
  update({ id: "two", melody: [], answer: [] });
  finish();
  expect(playPianoNote).toHaveBeenCalledOnce();
  expect(key(4).getAttribute("aria-disabled")).toBe("false");
  update({ melody: [2, 1, 1], answer: [4, 3, 2] });
  update({ remainingMs: 0 });
  expect(screen.queryByLabelText("Piano key 1")).toBeNull();
  unmount();
  finish();
  expect(playPianoNote).toHaveBeenCalledOnce();
});

it("leaves typing and modified keys alone and clears only a local draft", () => {
  const { send, update } = piano();
  const input = document.createElement("textarea");
  controls.appendChild(input);
  fireEvent.keyDown(input, { key: "4" });
  input.remove();
  fireEvent.keyDown(window, { key: "1", ctrlKey: true });
  fireEvent.keyDown(window, { key: "2", repeat: true });
  fireEvent.keyDown(window, { key: "3", isComposing: true });
  expect(playPianoNote).not.toHaveBeenCalled();
  fireEvent.keyDown(window, { key: "1" });
  fireEvent.click(button("Clear"));
  expect(document.activeElement).toBe(key(1));
  fireEvent.keyDown(window, { key: "4" });
  update({ id: "two" });
  for (const n of [3, 4, 1]) fireEvent.keyDown(window, { key: String(n) });
  expect(send).toHaveBeenCalledExactlyOnceWith({ kind: "tune", round: "two", notes: [2, 3, 0] });
});
