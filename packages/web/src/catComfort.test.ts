import { describe, expect, it } from "vitest";
import {
  gesturePose,
  bodyOffset,
  brushTravel,
  catTouchBounds,
  comfortMoment,
  peekRise,
  paintRaisedPaw,
  recordBrush,
  tailAnchor,
  touchResponse,
} from "./catComfort.js";
import { roomArt } from "./roomArt.js";
import { POSES, TAIL, type Pose } from "./sprites.js";
import { NUZZLE_MS } from "./types.js";

const rest = {
  time: 0,
  brushAt: { started: 0, last: 0 },
  petDepth: 0,
  stayDepth: 0,
  side: 1,
  busy: false,
  reduced: false,
};

describe("pleasure without a needs meter", () => {
  it("follows the cheek with a delayed tail curl and settles on interruption", () => {
    const affection = { kind: "nuzzle" as const, at: 0, until: NUZZLE_MS };
    const peak = (NUZZLE_MS + 160) / 2;
    const moment = (time: number, busy = false, reduced = false) =>
      comfortMoment({ ...rest, affection, time, busy, reduced });
    expect(moment(160).curl).toBe(0);
    expect(moment(peak)).toMatchObject({ curl: 4, softEyes: true });
    expect(moment(peak, true).curl).toBe(0);
    expect(moment(peak, false, true).curl).toBe(0);
    expect(moment(NUZZLE_MS).curl).toBe(0);
  });

  it("raises a paw from resting poses and preserves movement and box peeks", () => {
    const affection = { kind: "ask" as const, at: 1, until: 20_000 };
    for (const pose of ["sit", "loaf", "perk", "stand", "flop", "play"] as Pose[]) {
      expect(gesturePose(pose, affection, 100)).toBe("sit");
      expect(gesturePose(pose, affection, 20_001)).toBe(pose);
    }
    for (const pose of ["walk", "peek", "pounce", "stretch"] as Pose[])
      expect(gesturePose(pose, affection, 100)).toBe(pose);
  });

  it("paints the raised paw in her colors and above the box rim", () => {
    const palette = { w: "#402010", f: "#987654", b: "#ffeedd", p: "#e79ba3" };
    for (const inBox of [false, true]) {
      const cells: { y: number; color: string }[] = [];
      const pads = new Set<string>();
      paintRaisedPaw(
        (x, y, w, h, color) => {
          cells.push({ y, color });
          for (let row = y; row < y + h; row += 0.5) {
            for (let col = x; col < x + w; col += 0.5) {
              const key = `${col},${row}`;
              if (color === palette.p) pads.add(key);
              else pads.delete(key);
            }
          }
        },
        50,
        67,
        palette,
        inBox,
      );
      expect(cells.length).toBeGreaterThan(0);
      expect(cells.every((cell) => Object.values(palette).includes(cell.color))).toBe(true);
      const top = inBox ? 54.5 : 59.5;
      expect(cells.find((cell) => cell.color === palette.b)!.y).toBe(top);
      const line = (y: number) =>
        Array.from({ length: 8 }, (_, i) => (pads.has(`${54.5 + i / 2},${top + y}`) ? "p" : ".")).join("");
      expect(line(1)).toBe(".p.pp.p.");
      expect(line(2.5)).toBe("..pppp..");
    }
  });
  it.each(["play", "stand", "pounce", "stretch", "flop"] as const)(
    "keeps the free tail connected to her %s silhouette even at full wag",
    (pose) => {
      const body = roomArt(POSES[pose]);
      const tail = roomArt(TAIL);
      const at = tailAnchor(pose, 0, 0);
      for (let wag = -4; wag <= 4; wag++) {
        const overlaps = tail.rows.some((row, y) => {
          const line = body.rows[(at.y - body.oy) * 2 + y + wag];
          if (!line) return false;
          return [...row].some((key, x) => {
            const col = (at.x - body.ox) * 2 + (at.flip ? row.length - x - 1 : x);
            return key !== "." && line[col] !== undefined && line[col] !== ".";
          });
        });
        expect(overlaps, `wag ${wag}`).toBe(true);
      }
    },
  );

  it("makes a single nuzzle lean and settle, with a still reduced-motion expression", () => {
    const affection = { kind: "nuzzle" as const, at: 1, until: 3600 };
    const options = { ...rest, affection };
    const start = comfortMoment({ ...options, time: 2000 });
    const middle = comfortMoment({ ...options, time: 2800 });
    const end = comfortMoment({ ...options, time: 3600 });
    expect(start.lean).toBe(0);
    expect(middle.lean).toBe(2);
    expect(middle.lift).toBe(1);
    expect(end.lean).toBe(0);
    expect(end.softEyes).toBe(false);
    const reduced = comfortMoment({ ...options, time: 2800, reduced: true });
    expect(reduced.lean).toBe(0);
    expect(reduced.lift).toBe(0);
    expect(reduced.softEyes).toBe(true);
    expect(comfortMoment({ ...options, time: 2800, busy: true }).softEyes).toBe(false);
  });
  it.each(Object.keys(POSES) as Pose[])("keeps touch landmarks on the %s face", (pose) => {
    const bounds = catTouchBounds(pose, 40, 50);
    expect(bounds.noseX).toBeGreaterThan(bounds.x0);
    expect(bounds.noseX).toBeLessThan(bounds.x1);
    expect(bounds.noseY).toBeGreaterThan(bounds.y0);
    expect(bounds.noseY).toBeLessThan(bounds.y1);
    expect(touchResponse(bounds, { x: bounds.noseX, y: bounds.noseY }).nose).toBe(true);
    const chin = touchResponse(bounds, { x: bounds.noseX, y: bounds.noseY + 3 });
    const cheek = touchResponse(bounds, { x: bounds.noseX + 6, y: bounds.noseY });
    expect(chin.chin).toBe(1);
    expect(cheek.side).toBe(1);
    const options = { ...rest, time: 1900, petDepth: 1 };
    expect(comfortMoment({ ...options, touch: chin }).lift).toBeGreaterThan(
      comfortMoment({ ...options, touch: cheek }).lift,
    );
    expect(comfortMoment({ ...options, touch: cheek }).lean).toBeGreaterThan(0);
  });

  it("counts brush distance rather than the number of pointer events", () => {
    const bounds = catTouchBounds("sit", 40, 50);
    const start = { x: bounds.x0 + 1, y: bounds.noseY };
    const mid = { x: start.x + 3, y: start.y };
    const end = { x: start.x + 6, y: start.y };
    expect(brushTravel(bounds, start, end)).toBe(
      brushTravel(bounds, start, mid) + brushTravel(bounds, mid, end),
    );
    expect(brushTravel(bounds, { x: -100, y: -100 }, end)).toBe(0);
  });
  it("leans into a stroke, enjoys it briefly, then returns to herself", () => {
    const start = comfortMoment(rest);
    const pleased = comfortMoment({ ...rest, time: 300 });
    const settled = comfortMoment({ ...rest, time: 1900 });
    expect(start.lean).toBe(0);
    expect(pleased.lean).toBe(1);
    expect(pleased.lift).toBe(1);
    expect(pleased.softEyes).toBe(true);
    expect(settled.lean).toBe(0);
    expect(settled.lift).toBe(0);
    expect(settled.softEyes).toBe(false);
    expect(comfortMoment({ ...rest, time: 300, side: -1 }).lean).toBe(-1);
  });

  it("keeps leaning through continuous strokes rather than restarting anticipation on every move", () => {
    const brushAt = { started: -1e9, last: -1e9 };
    for (let time = 0; time <= 1200; time += 100) recordBrush(brushAt, time);
    expect(comfortMoment({ ...rest, brushAt, time: 1200 }).lean).toBe(1);
    expect(comfortMoment({ ...rest, brushAt, time: 3001 }).lean).toBe(0);
    recordBrush(brushAt, 3100);
    expect(comfortMoment({ ...rest, brushAt, time: 3100 }).lean).toBe(0);
  });

  it("keeps the content expression but removes motion for reduced motion", () => {
    const still = comfortMoment({ ...rest, time: 300, reduced: true });
    expect(still.softEyes).toBe(true);
    expect(still.lean).toBe(0);
    expect(still.lift).toBe(0);
    expect(comfortMoment({ ...rest, time: 300, busy: true }).softEyes).toBe(false);
    expect(comfortMoment({ ...rest, time: 1900, stayDepth: 0.8 }).softEyes).toBe(true);
  });

  it("reveals ears before the held peek, then disappears behind the rim", () => {
    expect(peekRise(1200, false)).toBe(0);
    expect(peekRise(1080, false)).toBeLessThan(peekRise(800, false));
    expect(peekRise(800, false)).toBe(peekRise(500, false));
    expect(peekRise(0, false)).toBe(0);
    expect(new Set([1200, 800, 0].map((time) => peekRise(time, true))).size).toBe(1);
  });

  it("holds the settled body still instead of bouncing in reduced motion", () => {
    const state = {
      reduced: true,
      loaf: true,
      settled: true,
      bounce: 1,
      dancing: true,
      boxPlaying: false,
      peeking: false,
      peekUntil: 0,
    };
    for (const time of [100, 400, 1200]) expect(bodyOffset(time, state)).toBe(0);
  });
});
