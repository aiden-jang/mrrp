// @vitest-environment jsdom
import { createRef } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { doPlay } from "./api.js";
import { RoomStage } from "./RoomStage.js";
import type { RoomPlay, RoomView } from "./types.js";
import type { useRoomActions } from "./useRoomActions.js";

vi.mock("./api.js", () => ({ doPlay: vi.fn() }));
vi.mock("./sound.js", () => ({ play: vi.fn(), playPianoNote: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
});

const bubbles: RoomPlay = {
  kind: "bubbles",
  id: "first",
  remainingMs: 30000,
  popped: [null, null, null, null, null],
};
const button = (name: string) => screen.getByRole("button", { name });

function stage() {
  const ref = createRef<HTMLDivElement>();
  const call = vi.fn();
  const load = vi.fn().mockResolvedValue(undefined);
  const props = { props: [], poke: vi.fn(), highlight: vi.fn(), call };
  const actions = { hideSeekPending: false, lightPending: false } as ReturnType<typeof useRoomActions>;
  const show = (name: string, play?: RoomPlay, active = true) => (
    <RoomStage
      below={(launcher) => launcher}
      id="test"
      stage={ref}
      arriving={false}
      active={active}
      roomProps={props}
      load={load}
      actions={actions}
      view={{ seat: "viewer", cat: { name }, them: "Sam", play } as RoomView}
    >
      <canvas />
    </RoomStage>
  );
  const { rerender } = render(show("두부"));
  return { call, load, update: (...args: Parameters<typeof show>) => rerender(show(...args)) };
}

it("calls the saved name, resets on rename, and hides play outside a paired room", () => {
  vi.useFakeTimers();
  const { call, update } = stage();
  fireEvent.click(button("Call 두부"));
  expect(call).toHaveBeenCalledTimes(1);
  expect(screen.getByText("두부야!")).toBeTruthy();
  update("별");
  expect(screen.queryByText("두부야!")).toBeNull();
  fireEvent.click(button("Call 별"));
  expect(screen.getByText("별아!")).toBeTruthy();
  act(() => vi.advanceTimersByTime(5500));
  expect(screen.queryByText("별아!")).toBeNull();
  update("Bean", bubbles, false);
  expect(screen.queryByRole("button")).toBeNull();
});

it("sends one start while waiting, keeps the canvas and restores focus after the round", async () => {
  vi.useFakeTimers();
  const { load, update } = stage();
  const canvas = document.querySelector("canvas");
  const launch = button("Bubble play");
  await act(async () => {
    fireEvent.click(launch);
    fireEvent.click(launch);
  });
  expect(doPlay).toHaveBeenCalledExactlyOnceWith("test", { kind: "start", game: "bubbles", round: null });
  update("Bean", bubbles);
  expect(document.activeElement).toBe(button("Pop bubble 1"));
  expect(button("End game")).toBeTruthy();
  expect(screen.getAllByRole("status").some((el) => el.textContent?.includes("Sam"))).toBe(true);
  expect(document.querySelector("canvas")).toBe(canvas);
  act(() => vi.advanceTimersByTime(30050));
  expect(load).toHaveBeenCalledTimes(2);
  await act(async () => fireEvent.click(button("End game")));
  expect(doPlay).toHaveBeenLastCalledWith("test", { kind: "end", round: "first" });
  update("Bean", { ...bubbles, remainingMs: 1000 });
  update("Bean");
  expect(document.activeElement).toBe(button("Bubble play"));
  expect(screen.queryByText("End game")).toBeNull();
});

it("refreshes after a failed move and leaves the controls usable", async () => {
  const { load } = stage();
  vi.mocked(doPlay).mockRejectedValueOnce(new Error("Try again."));
  await act(async () => fireEvent.click(button("Piano duet")));
  expect(load).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("alert").textContent).toBe("Try again.");
  expect(button("Piano duet").getAttribute("aria-disabled")).toBe("false");
});

it("retains an unsent phrase while editing the room, scoped to its piano round", async () => {
  const { update } = stage();
  const duet: RoomPlay = {
    kind: "piano",
    id: "one",
    remainingMs: 30000,
    first: "you",
    melody: [],
    answer: [],
  };
  update("Bean", duet);
  fireEvent.click(button("Piano key 2"));
  fireEvent.click(button("Piano key 5"));
  update("Bean", duet, false);
  fireEvent.keyDown(window, { key: "3" });
  expect(doPlay).not.toHaveBeenCalled();
  expect(screen.queryByText("One more note to send.")).toBeNull();
  update("Bean", duet);
  expect(screen.getByRole("group", { name: "You, 2, 5" })).toBeTruthy();
  await act(async () => fireEvent.click(button("Piano key 1")));
  expect(doPlay).toHaveBeenCalledWith("test", { kind: "tune", round: "one", notes: [1, 4, 0] });
  update("Bean", duet, false);
  update("Bean", { ...duet, id: "two" });
  expect(screen.getByRole("group", { name: "You, no notes yet" })).toBeTruthy();
});
