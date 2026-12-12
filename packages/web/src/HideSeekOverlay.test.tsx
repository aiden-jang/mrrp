// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { HideSeekOverlay } from "./HideSeekOverlay.js";
import { HideSeekControls } from "./HideSeekControls.js";
import { HIDE_SPOTS, type RoomView } from "./types.js";
import type { useRoomActions } from "./useRoomActions.js";

afterEach(cleanup);

function setup() {
  const actions = { searchProp: vi.fn(), seek: vi.fn(), setSeekFocus: vi.fn() } as unknown as ReturnType<
    typeof useRoomActions
  >;
  let view = {
    cat: { name: "Bean" },
    seat: "first",
    youAreHer: false,
    hideSeek: { id: "round", phase: "hiding", checked: [] },
  } as unknown as RoomView;
  const ui = () => (
    <>
      <HideSeekOverlay view={view} actions={actions} />
      <HideSeekControls view={view} actions={actions} />
    </>
  );
  const rendered = render(ui());
  return {
    actions,
    update(next: Partial<RoomView> = {}) {
      view = { ...view, ...next };
      rendered.rerender(ui());
    },
  };
}

it("shows identical search markers for every possible spot and keeps them off her screen", () => {
  const { update } = setup();
  const buttons = () => Array.from(document.querySelectorAll('button[aria-label^="Search behind"]'));
  const original = buttons().map((button) => button.outerHTML);
  expect(original).toHaveLength(3);
  for (const { id } of HIDE_SPOTS) {
    update({ hideSeek: { id: "round", phase: "hiding", checked: [], spot: id } });
    expect(buttons().map((button) => button.outerHTML)).toEqual(original);
  }
  update({ youAreHer: true });
  expect(buttons()).toHaveLength(0);
  update({ youAreHer: false, seat: null });
  expect(buttons()).toHaveLength(0);
});

it.each(HIDE_SPOTS)("shares $id with the canvas and keeps focus after a miss", ({ id, place, prop }) => {
  const { actions, update } = setup();
  const marker = screen.getByRole("button", { name: "Search " + place });
  marker.focus();
  fireEvent.click(marker);
  expect(actions.searchProp).toHaveBeenCalledExactlyOnceWith(prop);
  actions.hideSeekPending = true;
  update();
  fireEvent.click(marker);
  actions.hideSeekPending = false;
  update({ hideSeek: { id: "round", phase: "hiding", checked: [id] } });
  expect(document.activeElement).toBe(marker);
  expect(marker.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(marker);
  expect(actions.searchProp).toHaveBeenCalledTimes(1);
});

it("replaces the successful search with a heart and leaves no further active spots", () => {
  const { actions, update } = setup();
  const marker = screen.getByRole("button", { name: "Search behind the cushion" });
  marker.focus();
  update({ hideSeek: { id: "round", phase: "found", checked: ["cushion"], spot: "cushion" } });
  expect(screen.queryByRole("button", { name: /^Search behind/ })).toBeNull();
  expect(screen.getByRole("button", { name: "Found behind the cushion" })).toBe(marker);
  expect(document.activeElement).toBe(marker);
  fireEvent.click(marker);
  expect(actions.searchProp).not.toHaveBeenCalled();
});

it("keeps hiding unavailable while the pair are playing another game", () => {
  const { actions, update } = setup();
  update({
    youAreHer: true,
    hideSeek: null,
    play: { id: "pair", remainingMs: 1000, kind: "piano", first: "you", melody: [], answer: [] },
  });
  const hide = screen.getByRole("button", { name: "Hide behind the cabinet" });
  expect(hide.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(hide);
  expect(actions.seek).not.toHaveBeenCalled();
});
