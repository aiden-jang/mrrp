import { describe, expect, it } from "vitest";
import { catPalette } from "./catArt.js";
import { boundCatTarget, createWalk } from "./catMovement.js";
import { createStridePainter } from "./catStride.js";
import { touchResponse } from "./catComfort.js";

const coat = {
  name: "Bean",
  fur: "#747b86",
  furDk: "#505b6c",
  belly: "#fbf0dd",
  eyes: "#7cb342",
  tabby: true,
};
const palette = catPalette(coat, true, (c) => c);
const paint = createStridePainter();
type Motion = ReturnType<ReturnType<typeof createWalk>>;
const style = {
  t: 0,
  awake: true,
  tabby: true,
  band: "#9c5468",
  tag: "#e8ad55",
  left: false,
  rim: null,
  crossed: false,
};
function draw(frame: Motion, options: Partial<typeof style> = {}) {
  const marks: { x: number; y: number; w: number; h: number; color: string }[] = [];
  const box = paint(
    (x, y, w, h, color) => marks.push({ x, y, w, h, color }),
    Math.round(frame.x * 2) / 2,
    67,
    palette,
    frame,
    { ...style, clearance: Math.min(frame.x, 100 - frame.x), ...options },
  );
  return { box, marks };
}

describe("travel and turning", () => {
  it("anchors the gait to distance even when the monitor refresh changes", () => {
    const frames = [30, 60, 144].map((fps) => {
      const move = createWalk();
      let x = 20;
      for (let i = 1; i < fps; i++) x = move(x, 80, 1000 / fps, "walk").x;
      return move(x, 80, 1000 / fps, "walk");
    });
    for (const frame of frames) {
      expect(frame.x).toBeCloseTo(20 + 24 * (1 - 0.235 / 2));
      expect(frame.step).toBeCloseTo(((frame.x - 20) / 12) % 1);
      expect(frame.pace).toBe(1);
    }
  });

  it("stops at a reversal, shifts weight, then leads with the other side", () => {
    const move = createWalk();
    const start = move(50, 80, 240, "walk");
    const turning = move(start.x, 20, 120, "walk");
    const straight = move(turning.x, 20, 115, "walk");
    const back = move(straight.x, 20, 235, "walk");
    expect(start.yaw).toBe(1);
    expect(turning.x).toBe(start.x);
    expect(turning.lift).toBeGreaterThan(1);
    expect(straight.yaw).toBeCloseTo(0);
    expect(back.yaw).toBeCloseTo(-1);
    expect(back.x).toBeLessThan(start.x);
    expect(move(back.x, 40, 16, "still")).toEqual({ x: 40, step: 0, yaw: 0, pace: 0, lift: 0 });
  });

  it("continues a partial turn when the destination changes during braking", () => {
    const move = createWalk();
    const first = move(30, 40, 235, "walk");
    expect(first.yaw).toBeGreaterThan(0);
    expect(first.yaw).toBeLessThan(1);
    const back = move(first.x, 20, 16, "walk");
    expect(back.yaw).toBeLessThan(first.yaw);
    expect(back.yaw).toBeGreaterThan(0);
    expect(back.x).toBe(first.x);
  });

  it("turns gradually when a new target is just ahead of her paws", () => {
    const move = createWalk();
    const first = move(30, 70, 235, "walk");
    const closer = move(first.x, first.x + 2, 16, "walk");
    expect(closer.yaw).toBeGreaterThan(0.9);
    expect(closer.yaw).toBeLessThan(first.yaw);
  });

  it("reaches the mug from the opposite wall before it falls", () => {
    const move = createWalk();
    let x = boundCatTarget(200);
    for (let i = 0; i < 40; i++) x = move(x, 26, 32, "hurry").x;
    expect(x).toBe(26);
  });
});

describe("the walking silhouette", () => {
  it.each([-1, 1])("puts the nose and working touch bounds on the visible face with yaw %i", (yaw) => {
    const frame = { x: 50, yaw, step: 0.2, pace: 1, lift: 0 };
    const { box, marks } = draw(frame);
    const { noseX: x, noseY: y } = box;
    expect((x - 50) * yaw).toBeGreaterThan(6);
    expect(touchResponse(box, { x, y }).nose).toBe(true);
    expect(
      marks.some((m) => m.color === palette.n && x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.h),
    ).toBe(true);
    expect(
      marks.every((m) => m.x >= box.x0 && m.y >= box.y0 && m.x + m.w <= box.x1 && m.y + m.h <= box.y1),
    ).toBe(true);
    for (const c of [palette.f, palette.b, palette.d, palette.e, style.band, style.tag]) {
      expect(
        marks.some((m) => m.color === c),
        c,
      ).toBe(true);
    }
    const area = (color: string) => marks.reduce((size, m) => size + (m.color === color ? m.w * m.h : 0), 0);
    expect(area(palette.e)).toBe(7);
    expect(area(palette.h)).toBe(2.5);
    expect(draw(frame, { awake: false }).marks.some((m) => m.color === palette.e)).toBe(false);
  });

  it.each([-1, 1])("keeps the muzzle moving forward as she settles facing %i", (direction) => {
    const move = createWalk();
    const target = 50 + direction * 20;
    let x = 50 - direction * 20;
    let nose = x - 0.75;
    for (let frame = 0; frame < 90 && x !== target; frame++) {
      const stride = move(x, target, 1000 / 30, "walk");
      const { box } = draw(stride);
      expect((box.noseX - nose) * direction).toBeGreaterThanOrEqual(0);
      nose = box.noseX;
      x = stride.x;
    }
    expect(x).toBe(target);
    expect(nose).toBe(target - 0.75);
  });

  it.each([-1, 1])("holds each planted paw on the same floorboard while travelling %i", (yaw) => {
    for (const front of [false, true]) {
      const contacts = new Set<number>();
      for (let frame = 0; frame < 15; frame++) {
        const step = (front ? 0.25 : 0) + 0.04 + frame * 0.032;
        const x = 44.1 + yaw * step * 12;
        const { marks } = draw({ x, yaw, step, pace: 1, lift: 0 });
        const pad = marks.find(
          (m) => m.color === palette.b && m.y === 65.5 && (m.x + m.w / 2 - x) * yaw > 0 === front,
        );
        expect(pad).toBeDefined();
        contacts.add(pad!.x + pad!.w / 2);
      }
      expect(contacts.size).toBe(1);
    }
  });

  it("keeps the seated forehead shading on coats without body stripes", () => {
    const stride = { x: 50, yaw: 1, step: 0.2, pace: 1, lift: 0 };
    const { marks, box } = draw(stride, { tabby: false });
    expect(marks.some((m) => m.color === palette.d && m.y === box.noseY - 5.75 && m.x > stride.x)).toBe(true);
  });

  it("plants paws on the floor as the opposite pair lifts", () => {
    const steps = Array.from({ length: 16 }, (_, index) => {
      const frame = { x: 50, yaw: 1, step: index / 16, pace: 1, lift: 0 };
      const { box, marks } = draw(frame);
      const toes = marks.filter((m) => m.color === palette.b && m.y > 64);
      return { ground: box.y1, front: toes.some((m) => m.x > 50), rear: toes.some((m) => m.x < 50) };
    });
    expect(steps.every((s) => s.ground >= 66.5 && s.ground <= 68)).toBe(true);
    expect(steps.some((s) => s.front && !s.rear)).toBe(true);
    expect(steps.some((s) => s.rear && !s.front)).toBe(true);
  });

  it("fits the whole walk between the two room edges, including her tail", () => {
    const move = createWalk();
    let x = boundCatTarget(-1);
    let left = Infinity,
      right = -Infinity;
    for (const target of [boundCatTarget(200), boundCatTarget(-1)]) {
      for (let i = 0; i < 130 && x !== target; i++) {
        const stride = move(x, target, 32, "walk");
        x = stride.x;
        const { box } = draw(stride, { t: i * 32 });
        left = Math.min(left, box.x0);
        right = Math.max(right, box.x1);
      }
      expect(x).toBe(target);
    }
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(100);
  });
});
