import { expect, it } from "vitest";
import { catPalette } from "./catArt.js";
import { LOOKS } from "./looks.js";
import { boxEntry, curledTail } from "./catDetails.js";

it("leads with one ear and then two before the face clears the rim", () => {
  expect(boxEntry(0, false)).toEqual({ ears: 1, offset: 0 });
  expect(boxEntry(179, false).ears).toBe(1);
  expect(boxEntry(180, false)).toEqual({ ears: 2, offset: 0 });
  const rising = boxEntry(440, false);
  expect(rising.ears).toBe(0);
  expect(rising.offset).toBeLessThan(0);
  expect(rising.offset).toBeGreaterThan(-4);
  const peek = { offset: -4, ears: 0 };
  expect(boxEntry(680, false)).toEqual(peek);
  expect(boxEntry(0, true)).toEqual(peek);
});

it.each(["sit", "perk", "loaf"] as const)("tucks the cream tip under the %s paws during a nuzzle", (pose) => {
  const look = { name: "Nori", ...LOOKS[2]!.cat, eyes: "#8e9aa0" };
  const coat = catPalette(look, true, (color) => color);
  function tip(curl: number, wag: number) {
    let left = Infinity;
    const drawn = curledTail(
      (x, y, w, h, color) => {
        expect([x, y, w, h].every((n) => Number.isInteger(n * 2))).toBe(true);
        expect(Math.min(w, h)).toBeGreaterThan(0);
        if (color === look.belly) left = Math.min(left, x);
      },
      pose,
      50,
      67,
      curl,
      wag,
      coat,
    );
    expect(drawn).toBe(true);
    return left;
  }
  for (const wag of [-4, 0, 4]) expect(tip(0, wag) - tip(4, wag)).toBe(4);
});
