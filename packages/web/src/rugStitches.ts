import { mixHex } from "./hours.js";
import type { Paint } from "./roomLighting.js";
import type { RugMotif, RugStitches } from "./types.js";

// Seven half-cells span the rug binding, ending before the first patterned row.
const stitches = {
  moon: ["..ddd..", ".dha...", "dha....", "dh....d", "dhaa.ad", ".dhhha.", "..ddd.."],
  star: ["...d...", "..dhd..", "ddahadd", ".dhhhd.", "..aha..", ".ahdha.", ".d...d."],
  leaf: ["dd.....", "dhddd..", ".dhhad.", ".dahad.", ".daahd.", "..dddd.", "......d"],
  paw: ["..d.d..", "..h.h..", "d.....d", "h.dhd.h", ".dhhhd.", ".daaad.", "..d.d.."],
} as const;

const colors = { moon: "#ffe688", star: "#ffb44c", leaf: "#91cf84", paw: "#ff9585" };
export function stitchMotif(paint: Paint, motif: RugMotif, x: number, y: number, mirror = false) {
  const thread = { h: "#fff1ce", a: colors[motif], d: "#553535" };
  const rows = stitches[motif];
  for (let row = 0; row < rows.length; row++) {
    const line = rows[row]!;
    for (let col = 0; col < line.length; col++) {
      const yarn = line[col];
      if (yarn === "h" || yarn === "a" || yarn === "d")
        paint(x + (mirror ? 6 - col : col) / 2, y + row / 2, 0.5, 0.5, thread[yarn]);
    }
  }
}

export function rugStitches(paint: Paint, body: string, pair?: RugStitches | null) {
  const one = pair?.companion ?? pair?.cat;
  if (!one) return;
  const both = pair?.companion && pair.cat;
  const x = both ? 37.5 : 39;
  const width = both ? 9 : 6;
  paint(x, 59.5, width, 3.5, mixHex(body, "#fff0d3", 0.17));
  paint(x, 59.5, 0.5, 3.5, "#eed5ac");
  paint(x + width - 0.5, 59.5, 0.5, 3.5, "#eed5ac");
  stitchMotif(paint, one, both ? 38 : 40, 59.5);
  if (both) {
    const joined = one === "leaf" && both === "leaf";
    stitchMotif(paint, both, 42.5, 59.5, joined);
    if (joined) paint(41.5, 62.5, 1, 0.5, "#553535");
  }
}
