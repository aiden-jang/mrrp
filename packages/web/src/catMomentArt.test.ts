import { describe, expect, it } from "vitest";
import { catPalette } from "./catArt.js";
import { paintCatMoment } from "./catMomentArt.js";
import { createCatMoments, type CatMoment } from "./catMoments.js";
import { toyAt } from "./catToys.js";

const scene = { x: 48, loaf: false, asleep: false, reduced: false, busy: false, side: null };
const look = {
  name: "Bean",
  fur: "#ffffff",
  furDk: "#c2cdd1",
  belly: "#e9e6e0",
  eyes: "#5796a9",
  tabby: true,
};
const coat = { ...catPalette(look, true, (color) => color), n: "#ea9976" };
const style = { left: true, rim: "#fdf7d3", tabby: true, band: "#ffe039", tag: "#ffaa99" };

function draw(moment: CatMoment) {
  const pixels = new Map<number, string>();
  const box = paintCatMoment(
    (x, y, w, h, color) => {
      for (let i = x; i < x + w; i += 0.5)
        for (let j = y; j < y + h; j += 0.5) pixels.set(i + j * 200, color);
    },
    moment,
    scene.x,
    67,
    coat,
    style,
  );
  const at = (x: number, y: number) => pixels.get(x + 200 * y);
  const toes = [...pixels.entries()]
    .filter(([key, color]) => color === coat.b && key >= 65 * 200)
    .map(([key]) => key);
  return { box, at, toes, pixels };
}

describe("planted toes and a moving face", () => {
  it.each([30, 60, 144])("keeps the pet target on a custom coat at %i Hz", (fps) => {
    const sample = createCatMoments();
    const cue = { kind: "welcome", trait: "petted", at: 0 } as const;
    const toes = draw(sample(0, cue, scene)!).toes;
    expect(toes.length).toBeGreaterThan(8);
    for (let frame = 1; frame < 1.85 * fps; frame++) {
      const moment = sample((1000 * frame) / fps, cue, scene)!;
      const image = draw(moment);
      expect(image.at(image.box.noseX, image.box.noseY - 0.25)).toBe(coat.n);
      expect(image.toes).toEqual(toes);
      if (frame === fps) expect([...image.pixels.values()]).toContain(style.tag);
    }
  });

  it("keeps the cream toes still as her haunches rock before a jump", () => {
    const toes = (time: number) => draw(toyAt({ kind: "mouse", start: 0 }, time, 23)!.moment!).toes;
    expect(toes(1110).length).toBeGreaterThan(8);
    expect(toes(1380)).toEqual(toes(1110));
    expect(toes(1540)).toEqual(toes(1110));
  });

  it("catches two colors in each eye, then tucks one paw before the other", () => {
    const sample = createCatMoments();
    const lights = { at: 0, kind: "lights" } as const;
    const at = (ms: number) => draw(sample(ms, lights, scene)!);
    const eyeColors = [...at(460).pixels.values()];
    for (const glint of ["#ffd391", "#b7e8ff"])
      expect(eyeColors.filter((pixel) => pixel === glint)).toHaveLength(8);
    const both = at(980).toes;
    expect(at(1300).toes.length).toBeGreaterThan(0);
    expect(at(1300).toes.length).toBeLessThan(both.length);
    expect(at(1720).toes).toHaveLength(0);
  });
});
