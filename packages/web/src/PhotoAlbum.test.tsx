// @vitest-environment jsdom
import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fetchAlbum } from "./albumApi.js";
import { albumImage, paintPhoto } from "./albumArt.js";
import { PhotoAlbum, PhotoWall } from "./PhotoAlbum.js";
import { FRAME_HOLE } from "./sprites.js";
import { PHOTO_HEIGHT, PHOTO_WIDTH, type AlbumItem, type AlbumPage, type RoomView } from "./types.js";

vi.mock("./albumApi.js", () => ({ fetchAlbum: vi.fn() }));

const photo: AlbumItem = {
  kind: "photo",
  mine: true,
  id: "cat",
  at: Date.UTC(2026, 11, 5, 4, 10),
  photo: {
    pose: "stretch",
    palette: "123456fedcba",
    pixels: btoa(("\0".repeat(20) + "\x01".repeat(PHOTO_WIDTH - 20)).repeat(PHOTO_HEIGHT)),
  },
};
const drawing: AlbumItem = {
  kind: "drawing",
  mine: false,
  id: "heart",
  at: Date.UTC(2026, 11, 4),
  cells: "3" + "0".repeat(134),
};
const album = { items: [photo, drawing], next: null };
const view = { picture: photo, clock: { tz: "America/New_York" }, albumRevision: "a" } as RoomView;
const save = vi.fn<() => Promise<boolean>>();
const button = (name: string) => screen.getByText(name, { selector: "button" });
const thumbnail = (name: RegExp) => screen.getByLabelText(name, { selector: "button" });
const pen = {
  fillStyle: "",
  fillRect: (_x: number, _y: number, _w: number, _h: number) => {},
};

function Book({ room = view, pending = false }: { room?: RoomView; pending?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PhotoWall view={room} fresh="cat" open={() => setOpen(true)} />
      <PhotoAlbum id="room123" view={room} pending={pending} save={save} open={open} onOpenChange={setOpen} />
    </>
  );
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    pen as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,AAAA");
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

it("renders the real indexed photo at the size and position of the frame opening", () => {
  if (photo.kind !== "photo") throw new Error("fixture");
  const px = vi.fn();
  const decode = vi.spyOn(globalThis, "atob");
  paintPhoto(px, 16, photo.photo);
  expect(px).toHaveBeenCalledTimes(FRAME_HOLE.w * FRAME_HOLE.h * 4);
  expect(px).toHaveBeenNthCalledWith(1, 19, 15, "#123456", 0.5);
  expect(px).toHaveBeenNthCalledWith(9, 23, 15, "#fedcba", 0.5);
  expect(px).toHaveBeenLastCalledWith(33.5, 23.5, "#fedcba", 0.5);
  paintPhoto(px, 17, photo.photo);
  expect(px).toHaveBeenLastCalledWith(34.5, 23.5, "#fedcba", 0.5);
  expect(decode).toHaveBeenCalledOnce();
});

it("uses the two artwork grids and the saved palette when making the album images", () => {
  const colors = new Set<string>();
  const fill = vi.spyOn(pen, "fillRect").mockImplementation(() => {
    colors.add(pen.fillStyle);
  });
  albumImage(photo);
  expect(pen.fillRect).toHaveBeenCalledTimes(PHOTO_WIDTH * PHOTO_HEIGHT);
  expect(colors).toEqual(new Set(["#123456", "#fedcba"]));
  colors.clear();
  fill.mockClear();
  albumImage(drawing);
  expect(pen.fillRect).toHaveBeenCalledTimes(15 * 9);
  expect(colors).toEqual(new Set(["#d78aa0", "#cfe0e4"]));
});

it("opens the taped print on demand and honors the room clock", async () => {
  vi.mocked(fetchAlbum).mockResolvedValue(album);
  render(<Book />);
  expect(fetchAlbum).not.toHaveBeenCalled();
  await act(async () => fireEvent.click(screen.getByLabelText("Enlarge print of Big stretch")));
  const pane = screen.getByText("Our album").closest("dialog")!;
  expect(pane.open).toBe(true);
  expect(pane.querySelector("time")?.textContent).toContain("Dec 4");
  expect(thumbnail(/1\. Big stretch/).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByLabelText("Close album"));
  expect(document.querySelector("dialog")).toBeNull();
});

it("keeps the selection when saving fails and only marks the confirmed hanging picture", async () => {
  vi.mocked(fetchAlbum).mockResolvedValue(album);
  save.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  const { rerender } = render(<Book />);
  await act(async () => fireEvent.click(button("Open album")));
  fireEvent.click(button("On the wall"));
  fireEvent.click(thumbnail(/2\. Their drawing/));
  rerender(<Book pending />);
  fireEvent.click(button("Hang in frame"));
  expect(save).not.toHaveBeenCalled();
  rerender(<Book />);
  await act(async () => fireEvent.click(button("Hang in frame")));
  expect(save).toHaveBeenCalledExactlyOnceWith({ kind: "hang", id: "heart" });
  expect(document.querySelector('[role="alert"]')?.textContent).toContain("Couldn’t hang");
  expect(thumbnail(/2\. Their drawing/).getAttribute("aria-pressed")).toBe("true");
  await act(async () => fireEvent.click(button("Hang in frame")));
  expect(save).toHaveBeenCalledTimes(2);
  expect(thumbnail(/1\. Big stretch.*On the wall/)).toBeTruthy();
  rerender(<Book room={{ ...view, picture: drawing }} />);
  expect(thumbnail(/2\. Their drawing.*On the wall/)).toBeTruthy();
  expect(screen.queryByLabelText("Enlarge print of Big stretch")).toBeNull();
});

it("retains the loaded page when older pictures fail and retries the exact cursor", async () => {
  vi.mocked(fetchAlbum)
    .mockResolvedValueOnce({ items: [photo], next: "older" })
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ items: [drawing], next: null });
  render(<Book />);
  await act(async () => fireEvent.click(button("Open album")));
  await act(async () => fireEvent.click(button("Earlier pictures")));
  expect(document.querySelector('[role="alert"]')).toBeTruthy();
  expect(thumbnail(/1\. Big stretch/)).toBeTruthy();
  await act(async () => fireEvent.click(button("Try again")));
  expect(fetchAlbum).toHaveBeenLastCalledWith("room123", "older");
  expect(document.activeElement).toBe(thumbnail(/2\. Their drawing/));
  expect(document.querySelector('[role="alert"]')).toBeNull();
});

it("refreshes on an album revision and ignores a delayed reply from the previous revision", async () => {
  let finish!: (p: AlbumPage) => void;
  vi.mocked(fetchAlbum)
    .mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    )
    .mockResolvedValueOnce({ items: [drawing], next: null });
  const { rerender } = render(<Book />);
  fireEvent.click(button("Open album"));
  await act(async () => rerender(<Book room={{ ...view, picture: drawing, albumRevision: "b" }} />));
  await act(async () => finish(album));
  expect(screen.queryByLabelText(/Big stretch/)).toBeNull();
  expect(thumbnail(/Their drawing.*On the wall/)).toBeTruthy();
});

it("distinguishes failure from an empty album", async () => {
  vi.mocked(fetchAlbum).mockRejectedValueOnce(new Error()).mockResolvedValueOnce({ items: [], next: null });
  render(<Book room={{ ...view, picture: null }} />);
  await act(async () => fireEvent.click(button("Open album")));
  expect(screen.queryByText(/will appear here/)).toBeNull();
  await act(async () => fireEvent.click(button("Try again")));
  expect(screen.getByText(/will appear here/)).toBeTruthy();
});
