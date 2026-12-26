// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { RoomActionDock } from "./RoomActionDock.js";
import type { RoomView } from "./types.js";
import type { useRoomActions } from "./useRoomActions.js";

afterEach(cleanup);

function dock(override: Partial<RoomView> = {}) {
  let view = { cat: { name: "Bean" }, youAreHer: false, sittingWith: false, ...override } as RoomView;
  const actions = {
    strokes: null,
    setStrokes: vi.fn(),
    sitWith: vi.fn(),
    act: vi.fn(),
    waitAtDoor: vi.fn(),
    settleIn: vi.fn(),
    catAct: vi.fn(),
    catGesture: vi.fn(),
    seek: vi.fn(),
  } as unknown as ReturnType<typeof useRoomActions>;
  const ui = () => <RoomActionDock view={view} actions={actions} did={null} />;
  const rendered = render(ui());
  return {
    actions,
    update(next: Partial<RoomView> = {}) {
      view = { ...view, ...next };
      rendered.rerender(ui());
    },
  };
}

it("lets her request pets and cancel, then offers nuzzling during contact", () => {
  const { actions, update } = dock({ youAreHer: true, bothHereNow: true });
  fireEvent.click(screen.getByRole("button", { name: "Ask for pets" }));
  expect(actions.catGesture).toHaveBeenLastCalledWith("ask-pets");
  actions.affection = { kind: "ask", at: 1, until: 20_000 };
  update();
  fireEvent.click(screen.getByRole("button", { name: "Never mind" }));
  expect(actions.catGesture).toHaveBeenLastCalledWith("cancel-pets");
  actions.affection = null;
  update({ heldByThem: true });
  fireEvent.click(screen.getByRole("button", { name: "Nuzzle" }));
  expect(actions.catGesture).toHaveBeenLastCalledWith("nuzzle");
});

it("explains why she cannot ask when the companion is away", () => {
  dock({ youAreHer: true, bothHereNow: false });
  expect((screen.getByRole("button", { name: "Ask for pets" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByText("You can ask when you’re both here.")).toBeTruthy();
});

it("keeps reactions in a secondary group and sends only her selected reaction", () => {
  const { actions, update } = dock({ youAreHer: true, bothHereNow: true });
  fireEvent.click(screen.getByText("React", { exact: true }));
  const choice = screen.getByRole("button", { name: "Hide your face" });
  choice.focus();
  fireEvent.click(choice);
  expect(actions.catGesture).toHaveBeenLastCalledWith("hide-face");
  actions.reaction = { kind: "hide-face", at: 1, until: 3600 };
  update();
  expect(document.activeElement).toBe(choice);
  for (const name of ["Dramatic flop", "Hide your face", "Look innocent"]) {
    const button = screen.getByRole("button", { name });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.querySelector('svg[aria-hidden="true"] path')).toBeTruthy();
  }
  expect((screen.getByRole("button", { name: "Ask for pets" }) as HTMLButtonElement).disabled).toBe(true);
  vi.mocked(actions.catGesture).mockClear();
  fireEvent.click(screen.getByRole("button", { name: "Look innocent" }));
  expect(actions.catGesture).not.toHaveBeenCalled();
});

it("explains why reactions wait during petting", () => {
  dock({ youAreHer: true, heldByThem: true });
  fireEvent.click(screen.getByText("React", { exact: true }));
  expect(screen.getByRole("button", { name: "Dramatic flop" }).getAttribute("aria-disabled")).toBe("true");
  expect(screen.getByText("You can react once he lets go.")).toBeTruthy();
});

it("takes a photo in one tap and prevents duplicates during the save", () => {
  const { actions, update } = dock({ doodle: { cells: "1".repeat(135), mine: true, at: 1 } });
  fireEvent.click(screen.getByRole("button", { name: "Take her photo" }));
  expect(actions.act).toHaveBeenCalledWith("photo");
  actions.memoryPending = true;
  update();
  expect((screen.getByRole("button", { name: "Take her photo" }) as HTMLButtonElement).disabled).toBe(true);
  actions.savingPhoto = true;
  update();
  expect((screen.getByRole("button", { name: "Saving…" }) as HTMLButtonElement).disabled).toBe(true);
});

it("keeps sitting reversible and starts brushing without sending an action", () => {
  const { actions, update } = dock();
  fireEvent.click(screen.getByRole("button", { name: "Sit with her" }));
  expect(actions.sitWith).toHaveBeenLastCalledWith(true);
  update({ sittingWith: true });
  fireEvent.click(screen.getByRole("button", { name: "Get up" }));
  expect(actions.sitWith).toHaveBeenLastCalledWith(false);
  fireEvent.click(screen.getByRole("button", { name: "Brush her" }));
  expect(actions.setStrokes).toHaveBeenCalledWith(0);
  expect(actions.act).not.toHaveBeenCalled();
});

it("settles into company instead of sending the cat to the door", () => {
  const { actions, update } = dock({ youAreHer: true, sittingWithYou: true, settled: false });
  fireEvent.click(screen.getByRole("button", { name: "Settle into it" }));
  expect(actions.settleIn).toHaveBeenLastCalledWith(true);
  expect(actions.waitAtDoor).not.toHaveBeenCalled();
  update({ settled: true });
  fireEvent.click(screen.getByRole("button", { name: "Settled" }));
  expect(actions.settleIn).toHaveBeenLastCalledWith(false);
});

it("requires a box to be out and offers a way out once she is inside", () => {
  const { actions, update } = dock({ youAreHer: true, boxOut: false, box: false });
  expect(screen.queryByRole("button", { name: /box/i })).toBeNull();
  expect(actions.catAct).not.toHaveBeenCalled();
  update({ boxOut: true, box: true });
  fireEvent.click(screen.getByRole("button", { name: "Get out of the box" }));
  expect(actions.catAct).toHaveBeenCalledWith("box");
});

it("keeps the four illustrated actions separate from her hiding spots through a round", () => {
  const { actions, update } = dock({ youAreHer: true, bothHereNow: true });
  const primary = screen.getByRole("button", { name: "Wait by the door" }).closest("fieldset")!;
  expect(primary.querySelectorAll(':scope > button > svg[aria-hidden="true"]')).toHaveLength(4);
  fireEvent.click(screen.getByText("Hiding spots"));
  const choices = screen.getByRole("group", { name: "Choose a hiding spot" });
  expect(choices.querySelectorAll('button > svg[aria-hidden="true"]')).toHaveLength(3);
  const cushion = screen.getByRole("button", { name: "Hide behind the cushion" });
  cushion.focus();
  fireEvent.click(cushion);
  expect(actions.seek).toHaveBeenCalledWith("hide", "cushion");
  actions.hideSeekPending = true;
  update();
  expect(primary.disabled).toBe(true);
  expect(document.activeElement).toBe(cushion);
  fireEvent.click(cushion);
  expect(actions.seek).toHaveBeenCalledTimes(1);
  actions.hideSeekPending = false;
  update({ hideSeek: { id: "one", phase: "hiding", spot: "cushion", checked: [] } });
  expect(cushion.getAttribute("aria-pressed")).toBe("true");
  expect(document.activeElement).toBe(cushion);
  fireEvent.click(screen.getByRole("button", { name: "Come out" }));
  expect(actions.seek).toHaveBeenLastCalledWith("end");
  update({ hideSeek: null });
  expect(primary.disabled).toBe(false);
  expect(screen.getByRole("button", { name: "Hide behind the cushion" })).toBe(cushion);
});

it("opens the search on his side and keeps focus on a checked spot", () => {
  const { update, actions } = dock();
  actions.strokes = 1;
  const hiding = { id: "one", phase: "hiding" as const, checked: [] };
  update({ hideSeek: hiding });
  expect(screen.queryByText(/Brush her: drag/)).toBeNull();
  const curtain = screen.getByRole("button", { name: "Look behind the curtain" });
  curtain.focus();
  fireEvent.click(curtain);
  expect(actions.seek).toHaveBeenCalledWith("search", "curtain");
  update({ hideSeek: { ...hiding, checked: ["curtain"] } });
  expect(screen.getByRole("button", { name: "Look behind the curtain · checked" })).toBe(curtain);
  expect(document.activeElement).toBe(curtain);
  expect(curtain.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(curtain);
  expect(actions.seek).toHaveBeenCalledTimes(1);
});

it("disables brushing while the shared board covers the cat", () => {
  const { actions, update } = dock();
  actions.strokes = 2;
  update({
    play: { kind: "bubbles", id: "game", remainingMs: 30000, popped: [null, null, null, null, null] },
  });
  const brush = screen.getByRole("button", { name: "Brush her" });
  expect(brush.hasAttribute("disabled")).toBe(true);
  fireEvent.click(brush);
  expect(actions.setStrokes).not.toHaveBeenCalled();
  expect(screen.queryByText(/Brush her: drag/)).toBeNull();
  update({ play: null });
  expect(screen.getByRole("button", { name: "Brushing.." })).toBeTruthy();
});
