// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TogetherOverlay } from "./TogetherOverlay.js";
import { PROPS, PROP_LABELS } from "./roomTargets.js";
import { propBounds } from "./roomGeometry.js";
import type { RoomView } from "./types.js";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-12T17:00:00Z"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function overlay(props: Partial<RoomView>) {
  const onPoke = vi.fn();
  const onLight = vi.fn();
  let view = { seat: "one", them: "Sam", ...props } as RoomView;
  const element = (pending = false) => (
    <TogetherOverlay view={view} onPoke={onPoke} onLight={onLight} lightPending={pending} />
  );
  const { container, rerender } = render(element());
  return {
    onLight,
    onPoke,
    container,
    update(next: Partial<RoomView>, pending = false) {
      view = { ...view, ...next };
      rerender(element(pending));
    },
  };
}

it.each(PROPS)("joins a real tap on the projected $key, without announcing success early", (prop) => {
  const { onPoke } = overlay({ pokedByThem: { what: prop.key, at: Date.now() }, boxOut: true });
  const button = screen.getByLabelText(`Join in with Sam at ${PROP_LABELS[prop.key]}`, {
    selector: "button",
  });
  const bounds = propBounds(prop.key, prop.x, prop.y, prop.sp.w, prop.sp.h);
  expect(button.parentElement!.style.getPropertyValue("--target-x")).toBe(String(bounds.x + bounds.w / 2));
  fireEvent.click(button);
  expect(onPoke).toHaveBeenCalledExactlyOnceWith(prop.key);
  expect(screen.queryByText("Together")).toBeNull();
});

it("uses the server tap time, even after a rerender or a late click", () => {
  const poke = { what: "floor", at: Date.now() - 2500 };
  const { update, onPoke } = overlay({ pokedByThem: poke });
  const join = screen.getByRole("button");
  fireEvent.click(join);
  expect(onPoke).toHaveBeenCalledExactlyOnceWith("floor");
  act(() => vi.advanceTimersByTime(499));
  update({ pokedByThem: { ...poke } });
  expect(screen.getByRole("button")).toBe(join);
  vi.setSystemTime(Date.now() + 1);
  fireEvent.click(join);
  expect(onPoke).toHaveBeenCalledTimes(1);
  act(() => vi.advanceTimersByTime(1));
  expect(screen.queryByRole("button")).toBeNull();
});

it("shows a shared reach on both sides for its remaining lifetime, and lets a later tap replace it", () => {
  const reach = { what: "shelf", at: Date.now() - 3500 };
  const { update } = overlay({ reachedTogether: reach });
  expect(screen.getByText("Together")).toBeTruthy();
  update({ youAreHer: true, pokedByThem: reach });
  expect(screen.queryByRole("button")).toBeNull();
  act(() => vi.advanceTimersByTime(500));
  expect(screen.queryByText("Together")).toBeNull();
  update({ pokedByThem: { what: "door", at: Date.now() } });
  expect(screen.getByRole("button", { name: "Join in with Sam at the door" })).toBeTruthy();
});

it("offers a fresh tap on the same prop after a match", () => {
  const reach = { what: "plant", at: Date.now() - 1000 };
  const { update } = overlay({ reachedTogether: reach, pokedByThem: reach });
  expect(screen.getByText("Together")).toBeTruthy();
  update({ pokedByThem: { what: "plant", at: Date.now() } });
  expect(screen.queryByText("Together")).toBeNull();
  expect(screen.getByRole("button", { name: "Join in with Sam at the plant" })).toBeTruthy();
});

it("keeps the window available until a real reply arrives, then fades the pair together", () => {
  const { update, container, onLight } = overlay({ windowLight: true, them: "두부" });
  const reply = screen.getByRole("button", { name: "Send a light back to 두부" });
  fireEvent.click(reply);
  update({}, true);
  fireEvent.click(reply);
  expect(onLight).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("status").textContent).toContain("두부 left a light");
  update({ windowLight: false, lightsTogether: true, lightsRemainingMs: 1300 });
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("두부’s");
  expect(container.querySelectorAll("svg g[transform]")).toHaveLength(2);
  act(() => vi.advanceTimersByTime(1000));
  update({ bothHereNow: true });
  act(() => vi.advanceTimersByTime(300));
  expect(container.querySelector("svg")).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("");
});

it("does not offer hidden props, unknown keys, or stale requests", () => {
  const { update } = overlay({ pokedByThem: { what: "box", at: Date.now() } });
  expect(screen.queryByRole("button")).toBeNull();
  update({ pokedByThem: { what: "unknown", at: Date.now() } });
  expect(screen.queryByRole("button")).toBeNull();
  update({ pokedByThem: { what: "window", at: Date.now() - 3000 } });
  expect(screen.queryByRole("button")).toBeNull();
});

it("suppresses the prompts for spectators and during hide and seek", () => {
  const { update, container } = overlay({
    seat: null,
    windowLight: true,
    pokedByThem: { what: "plant", at: Date.now() },
  });
  expect(container.childElementCount).toBe(0);
  update({ seat: "two", hideSeek: { id: "game", phase: "hiding", checked: [] } });
  expect(container.childElementCount).toBe(0);
  update({ hideSeek: null });
  expect(screen.getAllByRole("button")).toHaveLength(2);
});
