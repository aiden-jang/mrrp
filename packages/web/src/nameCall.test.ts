import { expect, it } from "vitest";
import { sceneFor } from "./hours.js";
import { nameCallAt, startNameCall, type NameCall } from "./nameCall.js";
import type { Mood } from "./types.js";

function callAt(hour: number, mood: Mood | null, trait: "fed" | null = null) {
  const scene = sceneFor({ tz: "UTC", homeHour: 18 }, Date.UTC(2026, 3, 2, hour), mood);
  return startNameCall(100, 74, scene, trait);
}

it("takes her cue from mood and local time, with an eager greeting if she expects food", () => {
  expect(callAt(9, null).response).toBe("curious");
  expect(callAt(9, null, "fed").response).toBe("playful");
  expect(callAt(9, "sad", "fed").response).toBe("curious");
  expect(callAt(9, "tired").response).toBe("sleepy");
  expect(callAt(14, null, "fed").response).toBe("sleepy");
  expect(callAt(23, null).response).toBe("sleepy");
  expect(callAt(23, "feral").response).toBe("playful");
});

function moment(call: NameCall, elapsed: number, reduced = false) {
  return nameCallAt(call, call.at + elapsed, 50, reduced);
}

it("perks up, eases in from either side, and closes her eyes for a beat", () => {
  for (const from of [26, 74]) {
    const call = { ...callAt(9, null), from };
    expect(moment(call, 60)).toMatchObject({ x: from, listen: from < 50 ? 1 : -1 });
    expect(moment(call, 155)?.listen).toBe(0);
    expect(moment(call, 60, true)?.listen).toBe(0);
    expect(moment(call, 330)).toMatchObject({ x: from, pose: "perk" });
    const first = moment(call, 635)!;
    const middle = moment(call, 940)!;
    const last = moment(call, 1245)!;
    expect(middle).toMatchObject({ x: (from + 50) / 2, pose: "walk", lift: 1 });
    expect(Math.abs(first.x - from)).toBeLessThan(Math.abs(middle.x - first.x));
    expect(Math.abs(last.x - 50)).toBeLessThan(Math.abs(middle.x - last.x));
    expect(moment(call, 1550)).toMatchObject({ x: 50, pose: "sit", lift: 0, rise: null });
    expect(moment(call, 1550)?.tail).toBe(3);
    expect(moment(call, 1880)?.tail).toBe(0);
    expect(moment(call, 2750)).toMatchObject({ eyesClosed: true, rise: 3 });
    expect(moment(call, 3000)?.eyesClosed).toBe(false);
    expect(moment(call, 6200)).toBeNull();
  }
});

it("answers in place when the caller is already beside her", () => {
  for (const from of [49.8, 50, 50.2]) {
    const alert = { ...callAt(9, null), from };
    expect(moment(alert, 940)).toMatchObject({ pose: "perk", lift: 0 });
    expect(moment(alert, 2750)).toMatchObject({ pose: "sit", eyesClosed: true, rise: 3 });
    expect(moment({ ...callAt(23, null), from }, 1525)).toMatchObject({ pose: "loaf", lift: 0 });
    expect(moment({ ...callAt(9, "bored"), from }, 530)?.pose).toBe("pounce");
  }
});

it("arcs up to pounce, lands on her paws and sits", () => {
  const call = callAt(9, "bored");
  expect(moment(call, 180)).toMatchObject({ x: 74, pose: "perk", lift: 0 });
  expect(moment(call, 530)).toMatchObject({ x: 62, pose: "pounce", lift: 11 });
  expect(moment(call, 880)).toMatchObject({ x: 50, pose: "play", lift: 0 });
  expect(moment(call, 1510)?.pose).toBe("sit");
});

it("stretches, walks over and goes back to sleep", () => {
  const call = callAt(23, null);
  expect(moment(call, 600)).toMatchObject({ x: 74, pose: "stretch" });
  expect(moment(call, 1525)).toMatchObject({ x: 62, pose: "walk" });
  expect(moment(call, 2450)).toMatchObject({ x: 50, pose: "loaf" });
  expect(moment(call, 6100)).toMatchObject({ eyesClosed: true, rise: 0 });
});

it("holds one still response when motion is reduced", () => {
  for (const call of [callAt(9, null), callAt(9, "good"), callAt(23, null)]) {
    const still = moment(call, 0, true);
    expect(still).toMatchObject({ x: 50, lift: 0, rise: 0 });
    for (const at of [530, 940, 1525, 2750, 6199]) expect(moment(call, at, true)).toEqual(still);
  }
});
