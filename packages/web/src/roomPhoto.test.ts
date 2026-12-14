// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { capturePortrait, encodeRoomPhoto } from "./roomPhoto.js";
import { useCanvasCapture, type PhotoCapture } from "./useCanvasCapture.js";
import { PHOTO_HEIGHT, PHOTO_WIDTH } from "./types.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const length = PHOTO_WIDTH * PHOTO_HEIGHT;

function source() {
  const canvas = document.createElement("canvas");
  canvas.width = 248;
  canvas.height = 160;
  Object.assign(canvas.dataset, { catPose: "stretch", catX: "2", catY: "78" });
  const data = new Uint8ClampedArray(length * 4);
  data.set([241, 183, 85, 255, 11, 16, 0, 255]);
  const ctx = { drawImage: vi.fn(), getImageData: vi.fn(() => ({ data })), imageSmoothingEnabled: true };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
  return { canvas, ctx };
}

it("keeps the crop in the room at both edges and captures the lit colors and pose", () => {
  const { canvas, ctx } = source();
  const photo = capturePortrait(canvas)!;
  expect(photo.pose).toBe("stretch");
  expect(photo.palette).toBe("f1b7550b1000000000");
  expect(atob(photo.pixels)).toHaveLength(length);
  expect(atob(photo.pixels).slice(0, 3)).toBe("\0\x01\x02");
  expect(ctx.drawImage).toHaveBeenCalledWith(canvas, 0, 106, 90, 54, 0, 0, 75, 45);
  expect(ctx.imageSmoothingEnabled).toBe(false);
  Object.assign(canvas.dataset, { catX: "123", catY: "17" });
  capturePortrait(canvas);
  expect(ctx.drawImage).toHaveBeenLastCalledWith(canvas, 158, 0, 90, 54, 0, 0, 75, 45);
  delete canvas.dataset.catPose;
  expect(capturePortrait(canvas)).toBeNull();
});

it("assigns the nearest existing color when a room has more than 256 colors", () => {
  const data = new Uint8ClampedArray(length * 4);
  for (let i = 0; i < 256; i++) data[i * 4] = i;
  data.set([229, 2, 1, 255], 256 * 4);
  const photo = encodeRoomPhoto(data, "walk");
  expect(photo.palette.length).toBe(256 * 6);
  expect(atob(photo.pixels).charCodeAt(256)).toBe(229);
});

it("defers a portrait until the clean paint and cancels requests on teardown", async () => {
  const { canvas, ctx } = source();
  let getPhoto!: PhotoCapture;
  const ref = { current: canvas };
  const ready = (_: unknown, photo: PhotoCapture) => {
    getPhoto = photo;
  };
  const { result, unmount } = renderHook(() => useCanvasCapture(ref, ready));
  const first = getPhoto();
  expect(result.current.pending()).toBe(true);
  expect(ctx.drawImage).not.toHaveBeenCalled();
  act(() => result.current.painted());
  expect((await first)?.pose).toBe("stretch");
  expect(result.current.pending()).toBe(false);
  act(() => result.current.invalidate());
  const second = getPhoto();
  unmount();
  expect(await second).toBeNull();
  expect(await getPhoto()).toBeNull();
  expect(ctx.drawImage).toHaveBeenCalledOnce();
});
