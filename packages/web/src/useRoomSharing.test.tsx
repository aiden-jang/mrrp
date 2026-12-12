// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useRoomSharing } from "./useRoomSharing.js";
import { PostcardPreview } from "./PostcardPreview.js";
import { makeKeepsake } from "./keepsake.js";
vi.mock(import("./keepsake.js"), async (original) => ({
  ...(await original()),
  makeKeepsake: vi.fn(async () => new Blob(["postcard"], { type: "image/png" })),
}));
const share = vi.fn();
beforeEach(() => {
  Object.defineProperty(navigator, "share", { configurable: true, value: share });
  Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  vi.stubGlobal(
    "URL",
    Object.assign(class extends URL {}, {
      createObjectURL: vi.fn(() => "blob:postcard"),
      revokeObjectURL: vi.fn(),
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "share");
  Reflect.deleteProperty(navigator, "canShare");
});

it("ignores a postcard that finishes after the room closes", async () => {
  let resolve!: (blob: Blob) => void;
  const capture = () =>
    new Promise<Blob>((done) => {
      resolve = done;
    });
  const hook = renderHook(() => useRoomSharing(null, vi.fn()));
  act(() => hook.result.current.handleCaptureReady(capture));
  let saved!: Promise<void>;
  act(() => {
    saved = hook.result.current.saveRoomImage();
  });
  hook.unmount();
  await act(async () => {
    resolve(new Blob(["room"]));
    await saved;
  });
  expect(makeKeepsake).not.toHaveBeenCalled();
  expect(share).not.toHaveBeenCalled();
  expect(URL.createObjectURL).not.toHaveBeenCalled();
});

it("a second invite click does not open another native share sheet", () => {
  share.mockReturnValue(new Promise(() => {}));
  const hook = renderHook(() => useRoomSharing(null, vi.fn()));
  act(() => {
    void hook.result.current.shareRoom();
    void hook.result.current.shareRoom();
  });
  expect(share).toHaveBeenCalledOnce();
});

it("prepares the postcard before an explicit native-share click", async () => {
  share.mockResolvedValue(undefined);
  const hook = renderHook(() => useRoomSharing(null, vi.fn()));
  act(() => hook.result.current.handleCaptureReady(async () => new Blob(["room"])));
  await act(() => hook.result.current.saveRoomImage());
  expect(HTMLAnchorElement.prototype.click).not.toHaveBeenCalled();
  expect(share).not.toHaveBeenCalled();
  expect(hook.result.current.canSharePostcard).toBe(true);
  let sharing!: Promise<void>;
  act(() => {
    sharing = hook.result.current.sharePostcard();
    expect(share).toHaveBeenCalledOnce();
  });
  await act(async () => sharing);
});

it("changes a prepared stamp without recapturing, moving focus or sharing a stale file", async () => {
  const capture = vi.fn(async () => new Blob(["room"]));
  const onError = vi.fn();
  const hook = renderHook(() => useRoomSharing(null, onError));
  act(() => hook.result.current.handleCaptureReady(capture));
  await act(() => hook.result.current.saveRoomImage());
  const original = vi.mocked(makeKeepsake).mock.calls[0]!;
  expect(original[1].capturedAt).toBeInstanceOf(Date);
  const preview = () => <PostcardPreview postcard={hook.result.current} onClose={vi.fn()} />;
  const panel = render(preview());
  const choices = screen.getByRole("group", { name: "Choose a stamp" });
  expect(choices.querySelectorAll("button")).toHaveLength(3);
  const nap = screen.getByRole("button", { name: "Nap stamp", pressed: false });
  nap.focus();
  const stamped = new Blob(["new postcard"], { type: "image/png" });
  vi.mocked(makeKeepsake).mockResolvedValueOnce(stamped);
  vi.mocked(URL.createObjectURL).mockReturnValueOnce("blob:nap");
  await act(async () => {
    fireEvent.click(nap);
    await hook.result.current.sharePostcard();
    hook.result.current.savePostcard();
  });
  panel.rerender(preview());
  expect(share).not.toHaveBeenCalled();
  expect(HTMLAnchorElement.prototype.click).not.toHaveBeenCalled();
  expect(capture).toHaveBeenCalledOnce();
  expect(makeKeepsake).toHaveBeenLastCalledWith(
    original[0],
    original[1],
    expect.objectContaining({ id: "flop" }),
  );
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:postcard");
  expect(screen.getByRole("img").getAttribute("src")).toBe("blob:nap");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Nap stamp", pressed: true }));
  await act(() => hook.result.current.sharePostcard());
  expect(share.mock.calls[0]![0].files[0].size).toBe(stamped.size);
  expect(onError).not.toHaveBeenCalled();
  act(() => hook.result.current.closePostcard());
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:nap");
});

it("retains the previous postcard on stamp failure and lets the same choice retry", async () => {
  const onError = vi.fn();
  const hook = renderHook(() => useRoomSharing(null, onError));
  act(() => hook.result.current.handleCaptureReady(async () => new Blob(["room"])));
  await act(() => hook.result.current.saveRoomImage());
  const preview = () => <PostcardPreview postcard={hook.result.current} onClose={vi.fn()} />;
  const panel = render(preview());
  const peek = screen.getByRole("button", { name: "Peek stamp" });
  vi.mocked(makeKeepsake).mockResolvedValueOnce(null);
  await act(async () => {
    fireEvent.click(peek);
  });
  panel.rerender(preview());
  expect(onError).toHaveBeenCalledOnce();
  expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  expect(peek.getAttribute("aria-pressed")).toBe("false");
  expect(hook.result.current.postcardHref).toBe("blob:postcard");
  await act(async () => {
    fireEvent.click(peek);
  });
  panel.rerender(preview());
  expect(peek.getAttribute("aria-pressed")).toBe("true");
});
