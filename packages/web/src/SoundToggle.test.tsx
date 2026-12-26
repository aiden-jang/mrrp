// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SoundToggle } from "./RoomControls.js";
import { isMuted, primeOnFirstGesture } from "./sound.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("applies mute changes from another tab to the speaker and live audio without echoing them", () => {
  const target = vi.fn();
  vi.stubGlobal(
    "AudioContext",
    class {
      currentTime = 4;
      state = "running";
      createGain() {
        return {
          gain: { value: 0, cancelScheduledValues: vi.fn(), setTargetAtTime: target },
          connect: vi.fn(),
        };
      }
    },
  );
  primeOnFirstGesture();
  window.dispatchEvent(new Event("pointerdown"));
  const { getByRole } = render(<SoundToggle />);
  const key = "mrrp.muted.v1";
  const change = (key: string | null, newValue: string | null) =>
    act(() => {
      if (key === null) localStorage.clear();
      else if (newValue === null) localStorage.removeItem(key);
      else localStorage.setItem(key, newValue);
      window.dispatchEvent(new StorageEvent("storage", { key, newValue, storageArea: localStorage }));
    });
  change("unrelated", "1");
  expect(isMuted()).toBe(false);
  change(key, "1");
  expect(isMuted()).toBe(true);
  expect(target).toHaveBeenLastCalledWith(0, 4, 0.04);
  expect(getByRole("button", { name: "Turn sound on" })).toBeTruthy();
  change(key, "0");
  expect(target).toHaveBeenLastCalledWith(0.22, 4, 0.04);
  fireEvent.click(getByRole("button", { name: "Turn sound off" }));
  expect(localStorage.getItem(key)).toBe("1");
  expect(getByRole("button", { name: "Turn sound on" })).toBeTruthy();
  change(null, null);
  expect(isMuted()).toBe(false);
  expect(getByRole("button", { name: "Turn sound off" })).toBeTruthy();
});
