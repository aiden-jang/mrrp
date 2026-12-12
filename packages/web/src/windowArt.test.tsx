// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { room } from "./canvasHarness.js";
import { paintWindowArt, projectDrawing } from "./windowArt.js";
import type { WindowDrawing } from "./types.js";

const mark: WindowDrawing = {
  revision: 1,
  strokes: [
    {
      id: "a",
      ink: "rose",
      points: [
        [32, 20],
        [34, 21],
      ],
    },
  ],
};

it("splits continuous strokes at the bars and keeps every edge inside the glass", () => {
  const runs = projectDrawing([
    {
      id: "one",
      ink: "leaf",
      points: [
        [0, 0],
        [63, 0],
        [63, 39],
        [0, 39],
        [0, 0],
      ],
    },
    {
      id: "two",
      ink: "ink",
      points: [
        [31, 19],
        [32, 20],
      ],
    },
    ...mark.strokes,
  ]);
  const colors = new Set<string>();
  paintWindowArt(
    (x, y, w, h, color) => {
      expect((x >= 57 && x + w <= 78) || (x >= 81 && x + w <= 102)).toBe(true);
      expect((y >= 7 && y + h <= 19) || (y >= 22 && y + h <= 34)).toBe(true);
      colors.add(color);
    },
    runs,
    60,
    false,
  );
  expect(colors).toEqual(new Set(["#ffe8bcdd", "#234f35", "#ae355b", "#4a3520"]));
  expect(runs.filter((run) => run.y === 0)).toHaveLength(2);
  expect(runs.find((run) => run.x === 24 && run.y === 15)?.ink).toBe("rose");
});

it.each([
  ["2026-04-02T09:00:00Z", "#ae355b", false],
  ["2026-04-02T23:00:00Z", "#ffadbb", true],
] as const)(
  "renders saved marks at %s without exporting glass or furniture feedback",
  async (when, color, reduce) => {
    let exportRoom!: () => Promise<Blob | null>;
    let focus!: (key: string | null) => void;
    const current = room(
      {
        windowArt: {
          revision: 1,
          strokes: [...mark.strokes, { id: "b", ink: "rose", points: [[14, 10]] }],
        },
        onCapture: (capture) => {
          exportRoom = capture;
        },
        onProps: (_props, _poke, highlight) => {
          focus = highlight;
        },
      },
      when,
      reduce,
    );
    try {
      const count = (ink: string) => current.count(ink, 0, 79);
      const pixels: number[][] = [];
      const blob = new Blob(["clean"]);
      vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) => {
        pixels.push([count(color), count("#fff4be")]);
        done(blob);
      });
      focus("window");
      current.frame(300);
      expect(count(color)).toBeGreaterThan(0);
      expect(count("#fff4be")).toBeGreaterThan(0);
      for (const t of [600, 900]) {
        const request = exportRoom();
        current.frame(t);
        expect(await request).toBe(blob);
        expect(count(color)).toBeGreaterThan(0);
      }
      expect(pixels).toEqual([
        [0, 0],
        [0, 0],
      ]);
      current.set({ windowArt: null });
      current.frame(1200);
      expect(count(color)).toBe(0);
      const after = exportRoom();
      current.frame(1500);
      expect(await after).toBe(blob);
      expect(pixels[2]).toEqual([0, 0]);
      focus(null);
      current.frame(1800);
      expect(count("#fff4be")).toBe(0);
    } finally {
      current.unmount();
    }
  },
);
