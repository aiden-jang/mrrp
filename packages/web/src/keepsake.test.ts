import { afterEach, describe, expect, it, vi } from "vitest";
import { dockPixels } from "./dockPixels.js";
import {
  keepsakeCaption,
  keepsakeDate,
  keepsakeImageBounds,
  makeKeepsake,
  POSTCARD_STAMPS,
} from "./keepsake.js";

describe("keepsake copy", () => {
  it("remembers rare time together instead of reducing it to the cat pose", () => {
    expect(keepsakeCaption({ catName: "Mochi", together: true })).toBe(
      "Both here with Mochi. Very little accomplished.",
    );
  });

  it("describes the captured room without guessing the animation pose", () => {
    expect(keepsakeCaption({ catName: "Bean", together: false })).toBe(
      "Bean’s room. A fairly good place to be.",
    );
  });

  it("formats the day as keepsake copy rather than a timestamp", () => {
    expect(keepsakeDate(new Date(2026, 7, 11))).toMatch(/August 11, 2026/);
  });
});

describe("the postcard she keeps", () => {
  const base = { catName: "Bean", together: false };

  it("does not caption her own picture with her name in the third person", () => {
    // This is the one thing in the app designed to leave the app, so it is the one most likely to
    // be seen by somebody who has no idea she is the cat.
    expect(keepsakeCaption({ ...base, youAreHer: true })).toBe("Your room. A fairly good place to be.");
    expect(keepsakeCaption(base)).toBe("Bean’s room. A fairly good place to be.");
  });

  it("does not tell her she was here with herself", () => {
    expect(keepsakeCaption({ ...base, together: true, youAreHer: true })).not.toMatch(/Bean/);
    expect(keepsakeCaption({ ...base, together: true })).toMatch(/Bean/);
  });
});

describe("the room inside the postcard", () => {
  it.each([
    [1200, 960],
    [480, 640],
    [480, 480],
  ])("preserves a %s by %s scene without stretching", (width, height) => {
    const bounds = keepsakeImageBounds(width, height);
    expect(bounds.width / bounds.height).toBeCloseTo(width / height);
    expect(bounds.x).toBeGreaterThanOrEqual(72);
    expect(bounds.y).toBeGreaterThanOrEqual(72);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(1128);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(1128);
    expect(bounds.x + bounds.width / 2).toBe(600);
    expect(bounds.y).toBe(72);
  });
});

describe("the exported postcard", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(POSTCARD_STAMPS)("prints the $id sprite and the captured room on the PNG canvas", async (stamp) => {
    const room = { width: 480, height: 640, close: vi.fn() };
    vi.stubGlobal("createImageBitmap", async () => room);
    const g = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      stroke: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      fillText: vi.fn(),
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      measureText: () => ({ width: 1600 }),
    };
    const canvas = {
      getContext: () => g,
      toBlob: (done: BlobCallback, type: string) => done(new Blob([], { type })),
    };
    vi.stubGlobal("document", { createElement: () => canvas, fonts: { load: vi.fn() } });
    const details = {
      catName: "Mochi the magnificent",
      together: true,
      night: true,
      capturedAt: new Date(2026, 7, 11),
      day: 8,
    };
    const png = await makeKeepsake(new Blob(), details, stamp);
    expect(png?.type).toBe("image/png");
    expect(g.drawImage).toHaveBeenCalledWith(room, 204, 72, 792, 1056);
    expect(room.close).toHaveBeenCalledOnce();
    const [title, subtitle, date] = g.fillText.mock.calls.map(([text]) => text);
    expect(`${title} ${subtitle}`).toBe(keepsakeCaption(details));
    expect(date).toMatch(/August 11, 2026.*Day 8/);
    const pixels = g.fillRect.mock.calls.filter(([, , w, h]) => w === 8 && h === 8);
    const expected = dockPixels[stamp.id].join("").replaceAll(".", "").length;
    expect(expected).toBeGreaterThan(100);
    expect(pixels).toHaveLength(expected);
  });
});
