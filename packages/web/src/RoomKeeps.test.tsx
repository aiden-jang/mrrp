// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { fetchKeepsakes } from "./keepsakesApi.js";
import { KeptGifts } from "./KeptGifts.js";
import { RoomKeeps, WaterPlant } from "./RoomKeeps.js";
import { play } from "./sound.js";
import type { GiftKeepsake, RoomView } from "./types.js";

vi.mock("./api.js", () => ({ roomFromPath: () => "room" }));
vi.mock("./keepsakesApi.js", () => ({ fetchKeepsakes: vi.fn() }));
vi.mock("./sound.js", () => ({ play: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
});

const room = {
  seat: "occupied",
  clock: { tz: "America/New_York", homeHour: 17 },
  them: "Sam",
  cat: { name: "Bean" },
  bothHereNow: false,
} as RoomView;
const gift: GiftKeepsake = {
  id: "first",
  at: Date.UTC(2026, 11, 10, 2),
  gift: "leaf",
  text: "This one’s for your desk.",
};

it.each([false, true])(
  "selects a receipt by ID and timestamp and waits for the shared view (cat seat %s)",
  async (youAreHer) => {
    const second = { ...gift, id: "second", text: "This one’s for your pocket.", at: gift.at + 1000 };
    vi.mocked(fetchKeepsakes).mockResolvedValue({ items: [second, gift], next: null });
    const save = vi.fn().mockResolvedValue(false);
    const show = (displayGift: GiftKeepsake, pending = false) => (
      <KeptGifts view={{ ...room, youAreHer, displayGift }} save={save} pending={pending} />
    );
    const ui = render(show(second));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Kept gifts" }));
    });
    const [current, older] = screen.getAllByRole("button", { name: /Display leaf kept/ });
    expect(current!.getAttribute("aria-pressed")).toBe("true");
    expect(older!.getAttribute("aria-pressed")).toBe("false");
    expect(document.getElementById(older!.getAttribute("aria-describedby")!)?.textContent).toBe(gift.text);
    fireEvent.click(current!);
    ui.rerender(show(second, true));
    fireEvent.click(older!);
    expect(save).not.toHaveBeenCalled();
    ui.rerender(show(second));
    older!.focus();
    fireEvent.click(older!);
    expect(save).toHaveBeenCalledExactlyOnceWith({ kind: "display", id: gift.id, at: gift.at });
    expect(current!.getAttribute("aria-pressed")).toBe("true");
    ui.rerender(show(gift));
    expect(older!.getAttribute("aria-pressed")).toBe("true");
    expect(document.activeElement).toBe(older);
    expect(screen.getByText(gift.text!)).toBeTruthy();
  },
);

it("opens the real shelf note in the room time zone, handles long text and closes on Escape or outside taps", () => {
  const item = { ...gift, text: "오".repeat(140) };
  const ui = render(<RoomKeeps view={{ ...room, displayGift: item }} save={vi.fn()} pending={false} />);
  const open = screen.getByRole("button", { name: "leaf on the shelf. Read note" });
  open.focus();
  fireEvent.click(open);
  const entry = screen.getByRole("status");
  expect(entry.textContent).toContain(
    new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "America/New_York" }).format(gift.at),
  );
  expect(entry.textContent).toContain(item.text);
  entry.focus();
  fireEvent.keyDown(entry, { key: "Escape" });
  expect(document.activeElement).toBe(open);
  expect(screen.queryByRole("status")).toBeNull();
  fireEvent.click(open);
  fireEvent.pointerDown(document.body);
  expect(open.getAttribute("aria-expanded")).toBe("false");
  ui.rerender(
    <RoomKeeps
      view={{ ...room, displayGift: { ...gift, text: undefined } }}
      save={vi.fn()}
      pending={false}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Read date/ }));
  expect(screen.getByRole("status").querySelector("time")?.dateTime).toBe(new Date(gift.at).toISOString());
  expect(screen.queryByText(item.text)).toBeNull();
});

it("waters through either control, announces confirmed growth and does not grow when a write fails", async () => {
  vi.useFakeTimers();
  const save = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  const show = (garden: RoomView["garden"], pending = false) => {
    const props = { view: { ...room, garden }, pending, save };
    return (
      <>
        <RoomKeeps {...props} />
        <WaterPlant {...props} />
      </>
    );
  };
  const ui = render(show(null));
  const button = screen.getByRole("button", { name: "Water plant" });
  await act(async () => {
    fireEvent.click(button);
  });
  expect(save).toHaveBeenCalledExactlyOnceWith({ kind: "water" });
  expect(play).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "Water the flowers" })).toBeNull();
  ui.rerender(show({ flowers: 1, by: "them" }));
  expect(screen.getByRole("status").textContent).toBe("Sam watered. The first flower opened.");
  const flowers = screen.getByRole("button", { name: "Water the flowers" });
  ui.rerender(show({ flowers: 1, by: "them" }, true));
  fireEvent.click(button);
  fireEvent.click(flowers);
  expect(save).toHaveBeenCalledTimes(1);
  ui.rerender(show({ flowers: 1, by: "them" }));
  await act(async () => {
    fireEvent.click(flowers);
  });
  expect(save).toHaveBeenCalledTimes(2);
  expect(play).toHaveBeenCalledExactlyOnceWith("twinkle");
  ui.rerender(show({ flowers: 2, by: "you" }));
  expect(screen.getByRole("status").textContent).toBe("You watered. Now there are 2 flowers.");
  act(() => vi.advanceTimersByTime(5000));
  ui.rerender(show({ flowers: 9, by: "them" }));
  expect(screen.getByRole("status").textContent).toBe("Sam watered. All nine flowers are open.");
  expect(button.getAttribute("aria-disabled")).toBe("false");
  expect(button.textContent).toBe("Shake a petal loose");
  expect(document.getElementById(button.getAttribute("aria-describedby")!)?.textContent).toContain(
    "just for you",
  );
  const petal = vi.fn();
  window.addEventListener("mrrp:petal", petal);
  fireEvent.click(button);
  fireEvent.click(button);
  window.removeEventListener("mrrp:petal", petal);
  expect(petal).toHaveBeenCalledTimes(2);
  expect(save).toHaveBeenCalledTimes(2);
});

it("keeps the shared items out of unpaired views and out of the way during a game", () => {
  for (const values of [
    { seat: null },
    { them: null },
    { play: { kind: "piano" } },
    { hideSeek: { id: "round" } },
  ]) {
    const props = {
      view: { ...room, ...values, garden: { flowers: 2, by: "them" }, displayGift: gift } as RoomView,
      save: vi.fn(),
      pending: false,
    };
    const ui = render(
      <>
        <RoomKeeps {...props} />
        <WaterPlant {...props} />
      </>,
    );
    expect(screen.queryByRole("button")).toBeNull();
    ui.unmount();
  }
});
