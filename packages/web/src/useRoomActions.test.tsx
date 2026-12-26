// @vitest-environment jsdom
import { useState } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { doAct, doHold, doTell, doWindowLight } from "./api.js";
import type { RoomView } from "./types.js";
import { useRoomActions } from "./useRoomActions.js";

vi.mock("./api.js", async (original) => ({
  ...(await original<typeof import("./api.js")>()),
  doTell: vi.fn(),
  doAct: vi.fn(),
  doHold: vi.fn(),
  doWindowLight: vi.fn(),
}));
vi.mock("./sound.js", () => ({ play: vi.fn(), buzz: vi.fn() }));
beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

function pending() {
  let resolve!: (value: RoomView) => void;
  const promise = new Promise<RoomView>((done) => (resolve = done));
  return { promise, resolve };
}

function setup() {
  const onError = vi.fn();
  const load = vi.fn().mockResolvedValue(undefined);
  const hook = renderHook(() => {
    const [view, setView] = useState<RoomView | null>({ catMood: null } as RoomView);
    const actions = useRoomActions({
      id: "test-room",
      setView,
      load,
      onError,
      onDid: vi.fn(),
      setNudge: vi.fn(),
      setShelfAt: vi.fn(),
    });
    return { actions, view };
  });
  return { ...hook, load, onError };
}

it("sends rapid mood changes in order and keeps only the latest queued choice", async () => {
  const first = pending();
  const last = pending();
  vi.mocked(doTell).mockReturnValueOnce(first.promise).mockReturnValueOnce(last.promise);
  const { result } = setup();
  let saving!: Promise<void>;
  act(() => {
    saving = result.current.actions.tell("good");
  });
  act(() => void result.current.actions.tell("sad"));
  act(() => void result.current.actions.tell("tired"));
  expect(doTell).toHaveBeenCalledTimes(1);
  expect(result.current.actions.pendingMood).toBe("tired");
  await act(async () => first.resolve({ catMood: "good" } as RoomView));
  expect(doTell).toHaveBeenLastCalledWith("test-room", "tired");
  expect(result.current.view?.catMood).toBeNull();
  expect(result.current.actions.pendingMood).toBe("tired");
  await act(async () => {
    last.resolve({ catMood: "tired" } as RoomView);
    await saving;
  });
  expect(result.current.view?.catMood).toBe("tired");
  expect(result.current.actions.pendingMood).toBeNull();
});

it("records a direct pet without starting a second timed button pet", async () => {
  vi.mocked(doAct).mockResolvedValue({ catMood: null } as RoomView);
  vi.mocked(doHold).mockResolvedValue(undefined);
  const { result } = setup();
  await act(async () => {
    result.current.actions.hold(true);
    await result.current.actions.act("pet", true);
  });
  expect(doHold).toHaveBeenCalledExactlyOnceWith("test-room", true);
  expect(result.current.actions.petAt).toBeNull();
  await act(async () => result.current.actions.hold(false));
  expect(vi.mocked(doHold).mock.calls).toEqual([
    ["test-room", true],
    ["test-room", false],
  ]);
});

it("explains a failed mood save after refreshing the saved room", async () => {
  vi.mocked(doTell).mockRejectedValue(new Error("offline"));
  const { result, load, onError } = setup();
  await act(() => result.current.actions.tell("sad"));
  expect(load).toHaveBeenCalledOnce();
  expect(onError).toHaveBeenLastCalledWith("Couldn’t save your mood. Try again.");
  expect(result.current.actions.pendingMood).toBeNull();
});

it("does not send a queued mood or show feedback after leaving the room", async () => {
  const first = pending();
  vi.mocked(doTell).mockReturnValue(first.promise);
  const { result, unmount, onError } = setup();
  let saving!: Promise<void>;
  act(() => {
    saving = result.current.actions.tell("good");
  });
  act(() => void result.current.actions.tell("sad"));
  unmount();
  onError.mockClear();
  await act(async () => {
    first.resolve({ catMood: "good" } as RoomView);
    await saving;
  });
  expect(doTell).toHaveBeenCalledOnce();
  expect(onError).not.toHaveBeenCalled();
});

it("guards a light reply through a pending request and confirms status on failure", async () => {
  const first = pending();
  vi.mocked(doWindowLight).mockReturnValueOnce(first.promise).mockRejectedValueOnce(new Error("Lost"));
  const { result, load, onError } = setup();
  let task!: Promise<void>;
  act(() => {
    task = result.current.actions.touchWindowLight();
    void result.current.actions.touchWindowLight();
  });
  expect(result.current.actions.lightPending).toBe(true);
  expect(doWindowLight).toHaveBeenCalledTimes(1);
  await act(async () => {
    first.resolve({ lightsTogether: true } as RoomView);
    await task;
  });
  expect(result.current.view?.lightsTogether).toBe(true);
  expect(result.current.actions.lightPending).toBe(false);
  await act(async () => result.current.actions.touchWindowLight());
  expect(load).toHaveBeenCalledTimes(1);
  expect(onError).toHaveBeenCalledWith(expect.stringContaining("light"));
  expect(result.current.actions.lightPending).toBe(false);
});

it("suspends a brush in progress until shared play ends", () => {
  const play: RoomView["play"] = {
    kind: "piano",
    id: "one",
    remainingMs: 30000,
    first: "you",
    melody: [],
    answer: [],
  };
  const { rerender, result } = renderHook(
    (playing: boolean) =>
      useRoomActions({
        id: "test-room",
        view: { play: playing ? play : null } as RoomView,
        setView: vi.fn(),
        load: vi.fn(),
        onError: vi.fn(),
        onDid: vi.fn(),
        setNudge: vi.fn(),
        setShelfAt: vi.fn(),
      }),
    { initialProps: false },
  );
  act(() => result.current.setStrokes(4));
  rerender(true);
  expect(result.current.strokes).toBeNull();
  act(() => result.current.stroke());
  expect(doAct).not.toHaveBeenCalled();
  rerender(false);
  expect(result.current.strokes).toBe(4);
});
