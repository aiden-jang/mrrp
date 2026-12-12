// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  vi.resetModules();
});

it("keeps the original keys, plays the partner one octave down and mutes both parts", async () => {
  const pitches = vi.fn();
  vi.stubGlobal(
    "AudioContext",
    class {
      currentTime = 0;
      createGain() {
        return {
          gain: {
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
            cancelScheduledValues: vi.fn(),
            setTargetAtTime: vi.fn(),
          },
          connect: vi.fn(),
        };
      }
      createOscillator() {
        return {
          frequency: { setValueAtTime: pitches, exponentialRampToValueAtTime: vi.fn() },
          connect: (node: GainNode) => node,
          start: vi.fn(),
          stop: vi.fn(),
        };
      }
    },
  );
  const { playPianoNote, toggleMuted } = await import("./sound.js");
  playPianoNote(0);
  playPianoNote(0, true);
  toggleMuted();
  playPianoNote(4);
  playPianoNote(4, true);
  expect(pitches.mock.calls.map(([frequency]) => frequency)).toEqual([392, 196]);
});
