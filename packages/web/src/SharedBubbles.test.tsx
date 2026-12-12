// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SharedBubbles } from "./SharedBubbles.js";
import { play } from "./sound.js";
import type { RoomPlay } from "./types.js";

vi.mock("./sound.js", () => ({ play: vi.fn() }));

const controls = document.createElement("div");
afterEach(() => {
  cleanup();
  controls.remove();
  vi.clearAllMocks();
});

type Game = Extract<RoomPlay, { kind: "bubbles" }>;
const empty: Game = {
  kind: "bubbles",
  id: "original",
  remainingMs: 30000,
  popped: [null, null, null, null, null],
};

function round(initial: Game = empty) {
  document.body.append(controls);
  const send = vi.fn();
  const display = (game: Game, pending: boolean) => (
    <SharedBubbles game={game} partner="Sam" pending={pending} send={send} controls={controls} />
  );
  const { rerender } = render(display(initial, false));
  return { send, update: (game: Game, pending = false) => rerender(display(game, pending)) };
}

function button(name: string) {
  return screen.getByRole("button", { name });
}

it("waits for the server to confirm who claimed a bubble, even if both people tapped it", () => {
  const { send, update } = round();
  const first = button("Pop bubble 1");
  first.focus();
  fireEvent.click(first);
  expect(send).toHaveBeenCalledWith({ kind: "pop", index: 0, round: empty.id });
  update(empty, true);
  fireEvent.click(button("Pop bubble 2"));
  expect(send).toHaveBeenCalledTimes(1);
  expect(button("Pop bubble 1")).toBe(first);
  expect(play).not.toHaveBeenCalled();

  const remote: Game = { ...empty, popped: ["them", null, null, null, null] };
  update(remote);
  expect(button("Bubble 1, popped by Sam")).toBe(first);
  expect(document.activeElement).toBe(button("Pop bubble 2"));
  expect(within(controls).getByRole("status").textContent).toContain("Sam 1");
  expect(play).toHaveBeenCalledWith("brush");
  fireEvent.click(first);
  expect(send).toHaveBeenCalledTimes(1);
  update({ ...remote, remainingMs: 19000 });
  expect(play).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("Play again")).toBeNull();
});

it("announces a shared finish, replays only after completion and focuses a fresh round", () => {
  const { send, update } = round({ ...empty, popped: ["them", "you", "them", null, "you"] });
  expect(play).not.toHaveBeenCalled();
  const last = button("Pop bubble 4");
  last.focus();
  fireEvent.click(last);
  expect(send).toHaveBeenCalledWith({ kind: "pop", index: 3, round: empty.id });
  const done: Game = { ...empty, popped: ["them", "you", "them", "you", "you"] };
  update(done, true);
  expect(play).toHaveBeenCalledWith("purr");
  expect(button("Bubble 4, popped by you").tabIndex).toBe(-1);
  const status = within(controls).getByRole("status");
  expect(status.textContent).toContain("All five together!");
  expect(status.textContent).toContain("You 3");
  const replay = within(controls).getByRole("button", { name: "Play again" });
  expect(document.activeElement).toBe(replay);
  fireEvent.click(replay);
  expect(send).toHaveBeenCalledTimes(1);
  update(done);
  fireEvent.click(replay);
  expect(send).toHaveBeenLastCalledWith({ kind: "start", game: "bubbles", round: empty.id });
  update({ ...empty, id: "next" });
  expect(document.activeElement).toBe(button("Pop bubble 1"));
  expect(screen.queryByText("Play again")).toBeNull();
  expect(play).toHaveBeenCalledTimes(1);
});

it("keeps the board usable before the controls mount and ignores taps after expiry", () => {
  const send = vi.fn();
  const props = { partner: "Sam", send, pending: false, controls: null };
  const { rerender } = render(<SharedBubbles {...props} game={empty} />);
  const board = screen.getByRole("group", { name: "Shared bubbles" });
  expect(within(board).getAllByRole("button")).toHaveLength(5);
  fireEvent.click(button("Pop bubble 5"));
  expect(send).toHaveBeenCalledWith({ kind: "pop", index: 4, round: empty.id });
  rerender(<SharedBubbles {...props} game={{ ...empty, remainingMs: 0 }} />);
  fireEvent.click(button("Pop bubble 3"));
  expect(send).toHaveBeenCalledTimes(1);
});
