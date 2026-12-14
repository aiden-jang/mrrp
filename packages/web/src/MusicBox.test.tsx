// @vitest-environment jsdom
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MusicBox } from "./MusicBox.js";
import { SharedPiano } from "./SharedPiano.js";
import { playPianoNote } from "./sound.js";
import type { RoomPlay, RoomView } from "./types.js";

vi.mock("./sound.js", () => ({ playPianoNote: vi.fn() }));
type Tune = NonNullable<RoomView["duet"]>;
type Piano = Extract<RoomPlay, { kind: "piano" }>;
const tune: Tune = { first: "them", round: "one", notes: [0, 1, 2, 2, 0, 3] };
const game: Piano = {
  kind: "piano",
  id: "one",
  first: "them",
  melody: [0, 1, 2],
  answer: [2, 0, 3],
  remainingMs: 40_000,
};
const controls = document.createElement("div");
const btn = (name: string) => screen.getByRole("button", { name });
function finish() {
  act(() => {
    vi.runAllTimers();
  });
}
beforeEach(() => {
  document.body.appendChild(controls);
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  controls.remove();
  vi.useRealTimers();
  vi.clearAllMocks();
});

function round(current: Piano, kept?: Tune) {
  const save = vi.fn().mockResolvedValue(true);
  const ui = (game: Piano, duet?: Tune, saving = false) => (
    <StrictMode>
      <SharedPiano
        game={game}
        duet={duet}
        partner="Rowan"
        controls={controls}
        send={vi.fn()}
        pending={false}
        save={save}
        saving={saving}
      />
    </StrictMode>
  );
  const view = render(ui(current, kept));
  return { save, show: (...args: Parameters<typeof ui>) => view.rerender(ui(...args)) };
}

it("switches from keys to clockwork only after both parts arrive, then winds the acknowledged round once", async () => {
  const { save, show } = round({ ...game, answer: [] });
  expect(screen.queryByText("Save duet")).toBeNull();
  finish();
  vi.mocked(playPianoNote).mockClear();
  btn("Piano key 2").focus();
  show(game);
  expect(document.activeElement).toBe(btn("Save duet and wind up the music box"));
  btn("Save duet").focus();
  await act(async () => {
    fireEvent.click(btn("Save duet"));
    fireEvent.click(btn("Save duet and wind up the music box"));
  });
  expect(save).toHaveBeenCalledExactlyOnceWith({ kind: "duet", round: "one" });
  show(game, undefined, true);
  finish();
  expect(playPianoNote).not.toHaveBeenCalled();
  show(game, tune);
  expect(document.activeElement).toBe(btn("Wind up"));
  act(() => vi.advanceTimersByTime(300));
  expect(playPianoNote).not.toHaveBeenCalled();
  show(game, { ...tune, notes: [...tune.notes] });
  finish();
  expect(vi.mocked(playPianoNote).mock.calls).toEqual([
    [0, true],
    [1, true],
    [2, true],
    [2, false],
    [0, false],
    [3, false],
  ]);
  expect(screen.getByText(/Duet saved/)).toBeDefined();
});

it("keeps an old tune playable on a failed replacement and retries with the current round", async () => {
  const old: Tune = { first: "you", round: "zero", notes: [4, 4, 4, 1, 1, 1] };
  const { save, show } = round(game, old);
  finish();
  vi.mocked(playPianoNote).mockClear();
  save.mockResolvedValueOnce(false);
  await act(async () => fireEvent.click(btn("Replace tune")));
  fireEvent.click(btn("Wind up the music box"));
  finish();
  expect(vi.mocked(playPianoNote).mock.calls).toEqual([
    [4, false],
    [4, false],
    [4, false],
    [1, true],
    [1, true],
    [1, true],
  ]);
  await act(async () => fireEvent.click(btn("Replace tune")));
  show(game, tune);
  expect(save).toHaveBeenCalledTimes(2);
  expect(save).toHaveBeenLastCalledWith({ kind: "duet", round: "one" });
  expect(screen.queryByText("Replace tune")).toBeNull();
  finish();
  expect(playPianoNote).toHaveBeenLastCalledWith(3, false);
});

it("never autoplays a saved room box and cancels pending beats on replacement or departure", () => {
  const { rerender } = render(<MusicBox duet={null} />);
  expect(screen.queryByRole("button")).toBeNull();
  rerender(<MusicBox duet={tune} />);
  finish();
  expect(playPianoNote).not.toHaveBeenCalled();
  const button = btn("Wind up the music box");
  fireEvent.click(button);
  expect(screen.getByRole("status").textContent).toContain("Playing");
  act(() => vi.advanceTimersByTime(600));
  expect(playPianoNote).toHaveBeenCalledExactlyOnceWith(0, true);
  rerender(<MusicBox duet={{ ...tune, round: "two" }} />);
  finish();
  expect(playPianoNote).toHaveBeenCalledTimes(1);
  fireEvent.click(btn("Wind up the music box"));
  rerender(<MusicBox duet={null} />);
  finish();
  expect(playPianoNote).toHaveBeenCalledTimes(1);
});
