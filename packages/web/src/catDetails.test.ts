import { expect, it } from "vitest";
import { boxEntry } from "./catDetails.js";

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
