import { describe, expect, it } from "vitest";
import src from "./Cat.tsx?raw";

const lineOf = (needle: string): number => {
  const i = src.split("\n").findIndex((l: string) => l.includes(needle));
  expect(i, `not found: ${needle}`).toBeGreaterThan(-1);
  return i;
};

describe("the box's near wall", () => {
  // The front wall spans x 44–71, overlapping the treat, catnip and rolling yarn.
  it("is drawn before the floor props it would otherwise cover", () => {
    const front = lineOf("blit(BOX_FRONT");
    expect(lineOf("if (treating) {")).toBeGreaterThan(front);
    expect(lineOf("paintToy(rect,")).toBeGreaterThan(front);
    expect(lineOf("blit(MUG_DOWN")).toBeGreaterThan(front);
  });

  it("is tappable under the same condition it is drawn under", () => {
    // A box he put out is drawn from `boxOut`, so the hit test has to agree or it cannot be tapped.
    const draw = /const boxHere =\s*([^;]+);/.exec(src)?.[1] ?? "";
    const hit = /const boxIsHere =\s*([^;]+);/.exec(src)?.[1] ?? "";
    // Rendering snapshots the same input that taps read live, with a frame or event timestamp.
    const rule = hit.replaceAll("latest.current.", "input.").replace("performance.now()", "t");
    expect(draw).toContain("!input.sharedGame");
    expect(draw).toContain("input.boxOut || input.box || t < secretBoxUntil.current");
    expect(rule.replace(/\s+/g, " ")).toBe(draw.replace(/\s+/g, " "));
  });
});
