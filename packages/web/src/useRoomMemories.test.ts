// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { doAct, send } from "./api.js";
import { useRoomMemories } from "./useRoomMemories.js";
import type { RoomPhoto, RoomView } from "./types.js";

vi.mock("./api.js", () => ({ doAct: vi.fn(), send: vi.fn(), myToken: () => "viewer" }));
vi.mock("./sound.js", () => ({ play: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
const photo = { pose: "loaf", pixels: "A".repeat(4500), palette: "ebb370" };
function setup(capture: () => Promise<RoomPhoto | null>) {
  const update = vi.fn(),
    load = vi.fn(async () => {}),
    error = vi.fn();
  const hook = renderHook(() => useRoomMemories("room", update, load, error, capture));
  return { ...hook, update, load, error };
}

it("sends one portrait per save and shows the print only after confirmation", async () => {
  const { result, update } = setup(async () => photo);
  const view = { seat: "viewer", picture: { id: "photo1", kind: "photo", photo } } as RoomView;
  vi.mocked(doAct).mockResolvedValueOnce(view);
  await act(async () => {
    const pending = result.current.saveMemory({ kind: "photo" });
    expect(result.current.freshPhoto).toBeNull();
    expect(await result.current.saveMemory({ kind: "photo" })).toBe(false);
    expect(await pending).toBe(true);
  });
  expect(doAct).toHaveBeenCalledExactlyOnceWith("room", "photo", photo);
  expect(result.current.freshPhoto).toBe("photo1");
  expect(update).toHaveBeenCalledWith(view);
});

it("cannot replace the last picture with a preset when the live crop fails", async () => {
  const { result, update, error } = setup(async () => null);
  await act(async () => {
    expect(await result.current.saveMemory({ kind: "photo" })).toBe(false);
  });
  expect(doAct).not.toHaveBeenCalled();
  expect(update).not.toHaveBeenCalled();
  expect(error).toHaveBeenCalledWith(expect.stringContaining("photo"));
  expect(result.current.memoryPending).toBe(false);
});

it("refreshes on a stale choice, and ignores a late capture after leaving", async () => {
  let finish!: (value: RoomPhoto) => void;
  const { result, update, unmount, load } = setup(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  vi.mocked(send).mockResolvedValueOnce(new Response(null, { status: 409 }));
  await act(async () => {
    expect(await result.current.saveMemory({ kind: "hang", id: "gone" })).toBe(false);
  });
  expect(load).toHaveBeenCalledOnce();
  expect(update).not.toHaveBeenCalled();
  let request!: Promise<boolean>;
  act(() => {
    request = result.current.saveMemory({ kind: "photo" });
  });
  unmount();
  finish(photo);
  expect(await request).toBe(false);
  expect(doAct).not.toHaveBeenCalled();
});
