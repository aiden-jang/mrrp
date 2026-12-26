// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ComponentProps } from "react";
import { Keepsakes } from "./RoomExtras.js";
import { RugEditor } from "./RugEditor.js";
import { rugStitches } from "./rugStitches.js";
import { playPianoNote } from "./sound.js";
import { RUG_MOTIFS, type RoomView, type RugStitches } from "./types.js";

vi.mock("./api.js", () => ({ myToken: () => "mine", roomFromPath: () => "room" }));
vi.mock("./sound.js", () => ({ playPianoNote: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const blank: RugStitches = { cat: null, companion: null, revision: 0, pair: "initial" };
const view = {
  seat: "mine",
  them: "Sam",
  clock: { tz: "America/New_York", homeHour: 17 },
  cat: { name: "Bean" },
  stitches: blank,
  sky: "clear",
} as RoomView;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));

it("renders all four half-cell motifs on the binding clear of the worn spot, checks and stripes", () => {
  const pixels = vi.fn();
  rugStitches(pixels, "#aa9988", blank);
  expect(pixels).not.toHaveBeenCalled();
  const appearances = new Set<string>();
  for (const motif of RUG_MOTIFS) {
    pixels.mockClear();
    rugStitches(pixels, "#aa9988", { ...blank, cat: motif });
    const single = pixels.mock.calls.slice();
    appearances.add(JSON.stringify(single));
    pixels.mockClear();
    rugStitches(pixels, "#aa9988", { ...blank, companion: motif });
    expect(pixels.mock.calls).toEqual(single);
    rugStitches(pixels, "#aa9988", { ...blank, companion: motif, cat: motif });
    for (const [x, y, w, h] of pixels.mock.calls) {
      expect(x >= 32 && x + w <= 78 && y >= 59.5 && y + h <= 63).toBe(true);
    }
  }
  expect(appearances.size).toBe(4);
});

it("keeps a local choice through another tab's change, then saves or removes only my slot", async () => {
  const save = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
  const show = (stitches: RugStitches) => (
    <RugEditor view={{ ...view, youAreHer: true }} stitches={stitches} pending={false} save={save} />
  );
  const ui = render(show({ ...blank, companion: "moon" }));
  click("Stitch the rug");
  click("Star");
  expect(screen.getByText("Preview · moon and star")).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
  await act(async () => click("Stitch mine"));
  expect(save).toHaveBeenCalledExactlyOnceWith({
    kind: "stitch",
    pair: "initial",
    revision: 0,
    motif: "star",
  });
  ui.rerender(show({ ...blank, companion: "moon", cat: "leaf", revision: 1 }));
  expect(screen.getByText("On the rug now · moon and leaf")).toBeTruthy();
  expect(button("Star").getAttribute("aria-pressed")).toBe("true");
  await act(async () => click("Stitch mine"));
  expect(save).toHaveBeenLastCalledWith({ kind: "stitch", pair: "initial", revision: 1, motif: "star" });
  ui.rerender(show({ ...blank, companion: "moon", cat: "star", revision: 2 }));
  click("Stitch the rug");
  click("Paw");
  click("Cancel");
  click("Stitch the rug");
  expect(button("Star").getAttribute("aria-pressed")).toBe("true");
  click("Preview without mine");
  expect(screen.getByText("Preview · moon")).toBeTruthy();
  expect(save).toHaveBeenCalledTimes(2);
  await act(async () => click("Remove mine"));
  expect(save).toHaveBeenLastCalledWith({ kind: "stitch", pair: "initial", revision: 2, motif: null });
});

const save = vi.fn();
const shelf = (open: boolean) => {
  const actions = { roomId: "room", saveMemory: save, memoryPending: false } as unknown as ComponentProps<
    typeof Keepsakes
  >["actions"];
  const history = { panel: null } as unknown as ComponentProps<typeof Keepsakes>["history"];
  return <Keepsakes view={view} actions={actions} history={history} open={open} />;
};
const reply = (body: unknown) => ({ ok: true, status: 200, json: async () => body });

it("reads on expanding Keepsakes, resolves the original privately, and requires an explicit display action", async () => {
  const at = Date.UTC(2026, 10, 1, 1, 30);
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(reply({ kind: "gift", ref: "gift", at }))
    .mockResolvedValueOnce(
      reply({ kind: "gift", item: { gift: "leaf", id: "old", at, text: "for your desk" } }),
    );
  vi.stubGlobal("fetch", fetch);
  const ui = render(shelf(false));
  expect(fetch).not.toHaveBeenCalled();
  await act(async () => ui.rerender(shelf(true)));
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(
    screen.getByText(
      new Intl.DateTimeFormat(undefined, {
        timeZone: view.clock.tz,
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(at),
    ),
  ).toBeTruthy();
  expect(screen.queryByText("for your desk")).toBeNull();
  await act(async () => click("Take a look"));
  expect(fetch.mock.calls[1]?.[0]).toContain("ref=gift");
  expect(screen.getByText("for your desk")).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
  click(/Display leaf kept/);
  expect(save).toHaveBeenCalledExactlyOnceWith({ kind: "display", id: "old", at });
});

it("drops a revoked suggestion without hiding the rest of the shelf", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(reply({ kind: "drawing", ref: "art", at: 12 }))
      .mockResolvedValueOnce(reply(null)),
  );
  await act(async () => {
    render(shelf(true));
  });
  await act(async () => click("Take a look"));
  expect(screen.queryByText("Remember this?")).toBeNull();
  expect(button("Open album")).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
});

it("does not play a saved duet until the key is wound", async () => {
  vi.useFakeTimers();
  const item = { round: "old", notes: [0, 1, 2, 3, 4, 0], first: "you" };
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(reply({ kind: "duet", ref: "music" }))
      .mockResolvedValueOnce(reply({ kind: "duet", item })),
  );
  await act(async () => {
    render(shelf(true));
  });
  await act(async () => click("Take a look"));
  expect(screen.getByText("The duet you kept")).toBeTruthy();
  act(() => vi.advanceTimersByTime(4000));
  expect(playPianoNote).not.toHaveBeenCalled();
  click("Wind up the music box");
  act(() => vi.advanceTimersByTime(4000));
  expect(playPianoNote).toHaveBeenCalledTimes(6);
  expect(save).not.toHaveBeenCalled();
});
