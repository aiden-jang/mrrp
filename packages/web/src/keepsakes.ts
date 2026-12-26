import { mixHex, type Scene } from "./hours.js";
import type { Paint } from "./roomLighting.js";
import type { Season } from "./season.js";

function motif(rows: string[]) {
  const runs = rows.flatMap((line, row) =>
    Array.from(line.matchAll(/([^.])\1*/g), (run) => ({
      x: run.index! / 2,
      y: row / 2,
      width: run[0].length / 2,
      key: run[0][0]!,
    })),
  );
  return (paint: Paint, x: number, y: number, palette: Record<string, string>) => {
    for (const run of runs) paint(x + run.x, y + run.y, run.width, 0.5, palette[run.key]!);
  };
}

// prettier-ignore
const bear = motif([
  "...wwww........wwww...",
  "..wffffw.wwww.wffffw..",
  ".wfhppffwffffwffpphfw.",
  ".wfppefffhhfffffeppfw.",
  ".wffeffhhhhhhffffeffw.",
  "..wfffhhffffffffffew..",
  "..wfhffffffffffffffw..",
  ".wfhfffffffffffffffew.",
  ".wffffiiffffffiifffew.",
  ".wffffiicccccciifffew.",
  ".wffpppcciiiiccpppeew.",
  ".wfffecccciiccccefeew.",
  "..weefccccicicccfeew..",
  "...weefccccccccfeew...",
  "....wweeffffffeeww....",
  "....wfgggdggdgggdw....",
  "...wfflgggllgggdffw...",
  "..whffgddggggddgffew..",
  "..wffewccggccggwefew..",
  "..wffewccgcccgcwefew..",
  "..weewccccccccccweew..",
  "..wwwffwccccccwffwww..",
  ".wfhffffwccccwffffhfw.",
  ".wfccccfwccccwfccccfw.",
  ".wfcpccfeeeeeefccpcfw.",
  ".wecppcfwwwwwwfcppcew.",
  "..weeeew......weeeew..",
  "...wwww........wwww...",
]);

// prettier-ignore
const slipper = motif([
  "....wwww...",
  "...wccccw..",
  "..wccssscw.",
  "..wcsssscw.",
  ".wccssscw..",
  ".wffffffw..",
  "wfhhffhfw..",
  "wfhcccffw..",
  "wffcccfeew.",
  ".wefffecw..",
  "..wcccww...",
  "...www.....",
]);

// prettier-ignore
const library = motif([
  ".......www....",
  ".......whhw...",
  "....wwwfggw...",
  "....wpwfggw...",
  ".wwwwpwfggww..",
  ".whhwhwfggwfw.",
  ".wbbwpwfhhwfw.",
  ".wbbwpwfggwfw.",
  ".wbbwhwfggwfw.",
  ".wwwwwwwwwwww.",
]);

// prettier-ignore
const ornaments = {
  spring: motif(["..ppp..", "pplllpp", "pllcllp", ".lcccl.", "pplclpp", ".plllp.", ".pp.pp."]),
  summer: motif(["...c...", ".cclcc.", ".cfffc.", "clffflc", ".cfffc.", ".cclcc.", "...c..."]),
  autumn: motif(["...f...", "..fcf..", "f.fcf.f", "fffcfff", ".ffcff.", "..fcf..", "...g..."]),
  winter: motif(["...l...", "...l...", "..lcl..", "llcccll", "..lcl..", "...l...", "...l..."]),
};

export function books(paint: Paint, scene: Scene, shake: number) {
  library(paint, 90.5 + shake, 19, {
    w: "#634336",
    p: "#b76970",
    g: "#628479",
    b: "#b28962",
    f: "#9c725a",
    h: mixHex("#efd4a6", scene.wallTop, 0.18),
  });
}

function garland(p: Paint, scene: Scene, season: Season) {
  const wire = mixHex(scene.wallTop, "#684538", 0.53);
  const night = scene.lightPhase === "night" || scene.lightPhase === "evening";
  const bulb = night ? "#ffe6a0" : "#fff3cd";
  const palette = { p: "#dc8f8d", g: wire, l: "#fff4dd", c: "#f6c565", f: "#bb6240" };
  for (const start of [-14, 12]) {
    const sag = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3, 3.5, 3.5, 4, 4, 4];
    for (const [i, y] of sag.entries()) {
      p(start + i, 2 + y, 1, 0.5, wire);
      p(start + 25 - i, 2 + y, 1, 0.5, wire);
    }
    p(start + 13, 6.5, 0.5, 1.5, wire);
    ornaments[season](p, start + 11.5, 7.5, palette);
    for (const [x, y] of [
      [2, 3],
      [7, 5],
      [18, 5],
      [23, 3],
    ] as const) {
      const left = start + x;
      p(left, y, 1, 1, wire);
      if (night) {
        p(left - 1.5, y + 0.5, 4, 2.5, "#ffae4c24");
        p(left - 0.5, y, 2, 3.5, "#ffaf4860");
      }
      p(left - 0.5, y + 1, 2, 1, "#e5ab61");
      p(left, y + 1, 1, 1.5, bulb);
    }
  }
}

// prettier-ignore
const snapshots = [
  motif([
    "....gggg....",
    "ccccggggcccc",
    "cssssssssssc",
    "csssssssllsc",
    "csssggssllsc",
    "cssggggssssc",
    "csggggggggsc",
    "cgggddddgggc",
    "cddddddddddc",
    "cccccccccccc",
    "cccccccccccc",
  ]),
  motif([
    "....pppp....",
    "ccccppppcccc",
    "csssshhssssc",
    "cssshhhhsssc",
    "cssshhhhsssc",
    "cgssshhsssgc",
    "cggssssssggc",
    "cggggssggggc",
    "cddddddddddc",
    "cccccccccccc",
    "cccccccccccc",
  ]),
  motif([
    "....hhhh....",
    "cccchhhhcccc",
    "cdlddddddddc",
    "cddddllldddc",
    "cdddllsddldc",
    "cdddllsddddc",
    "cddddllldddc",
    "cgggddddgggc",
    "cggggggggggc",
    "cccccccccccc",
    "cccccccccccc",
  ]),
];

const heart = motif([".pp.pp.", "ppppppp", "ppppppp", ".ppppp.", "..ppp..", "...p..."]);

export function keepsakes(p: Paint, scene: Scene, season: Season, months: number, named: boolean) {
  garland(p, scene, season);
  const tint = (color: string) => mixHex(color, scene.wallBottom, 0.05 + (1 - scene.sun) * 0.36);
  const seam = tint("#704132");
  const cream = tint("#fff0d2");
  for (const [i, photo] of snapshots.entries()) {
    if (i + 1 > months) break;
    const x = [6, 1, 8][i]!;
    const y = [15, 21, 23][i]!;
    p(x + 0.5, y + 1, 6, 5, "#3e192e28");
    photo(p, x, y, {
      c: cream,
      g: tint("#78936b"),
      d: tint("#555978"),
      s: tint("#9fc5cc"),
      l: tint("#ffefc3"),
      p: tint("#d68979"),
      h: tint("#efb455"),
    });
  }
  const wool = {
    w: seam,
    h: cream,
    c: tint("#ebc598"),
    s: tint("#844f47"),
    f: tint("#dd8a7c"),
    e: tint("#b26160"),
  };
  for (const [x, y] of [
    [3.5, 50],
    [9, 51],
  ] as const) {
    p(x - 1, y + 5, 5, 1, "#47243a27");
    p(x, y + 5, 4.5, 1.5, "#3f1f3647");
    p(x + 1, y + 5.5, 3, 0.5, "#35172565");
    slipper(p, x, y, wool);
  }
  p(13, 75, 19, 2, "#31192924");
  p(15, 77, 15, 1, "#31192936");
  p(17.5, 77.5, 11, 1, "#28132647");
  p(83, 70, 13, 1, "#47243a22");
  p(84.5, 69.5, 11, 1, "#47243a35");
  bear(p, 84.5, 56.5, {
    w: seam,
    i: tint("#492b23"),
    f: tint("#dea266"),
    h: tint("#f7c880"),
    e: tint("#b9764c"),
    c: cream,
    p: tint("#e7817d"),
    g: tint("#689077"),
    d: tint("#416858"),
    l: tint("#afbf8e"),
  });
  if (named) heart(p, 88, 65.5, { p: tint("#ae475d") });
}
