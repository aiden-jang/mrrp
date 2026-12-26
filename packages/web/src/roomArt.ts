import {
  BED,
  SHELF,
  WINDOW,
  MUG,
  MUG_DOWN,
  PLANT,
  FRAME,
  FRAME_EMPTY,
  BOX_BACK,
  BOX_FRONT,
  DOOR_FRAMES,
  BIRD,
  type Sprite,
} from "./sprites.js";
import { enlarge, fill, grid, pixels, type PixelArt } from "./pixelArt.js";
import { ROOM_ART } from "./roomDecor.js";
import { catArtwork } from "./catArt.js";

const cache = new Map<Sprite, PixelArt>();

function windowArt() {
  const cells = grid(51, 33);
  fill(cells, 0, 0, 51, 33, "h");
  for (const x of [0, 24, 48]) {
    fill(cells, x, 0, 3, 33, "f");
    fill(cells, x, 0, 1, 33, "b");
    fill(cells, x + 2, 0, 1, 33, "d");
  }
  for (const y of [0, 15, 30]) {
    fill(cells, 0, y, 51, 3, "f");
    fill(cells, 0, y, 51, 1, "b");
    fill(cells, 0, y + 2, 51, 1, "d");
  }
  fill(cells, 0, 0, 1, 33, "w");
  fill(cells, 50, 0, 1, 33, "w");
  fill(cells, 0, 32, 51, 1, "w");
  return pixels(cells, 1 / 3);
}

function cabinetArt(): PixelArt {
  // prettier-ignore
  return {
    rows: [
      "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
      "fhhhhffffffbbbbbbbbfffffhhhhhhhhhbfw",
      "wdddddddddddddddddddddddddddddddddcw",
      ".wcwwwwwwwwwwwwwwwccwwwwwwwwwwwwcdw.",
      ".wdwwwwwwwwwwwwwwwdcfffffffffffdcdw.",
      ".wdwwwwwgggwwwwwwwdchbbbbbbbbbfdcdw.",
      ".wdwwppwhggwcbbwwwdchdddddddddcdcdw.",
      ".wdwwhpwgggwcbbwwwdchdddwwddddcdcdw.",
      ".wdwwppwgggwchhwwwdchddwhhwdddcdcdw.",
      ".wdwwppwghgwcbbwwwdchdddbbddddcdcdw.",
      ".wdwwhpwgggwcbbwwwdchdddddddddcdcdw.",
      ".wdwwppwgggwcbbwwwdccccccccccccdcdw.",
      ".wfdddddddddddddddfffddddddddddddcw.",
      ".wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww.",
      "..wcddw......................wcddw..",
      "..wwww.......................wwww...",
    ],
    step: 0.5, ox: 0, oy: 0,
  };
}

function mugArt(down: boolean) {
  const cells = grid(down ? 16 : 12, down ? 8 : 10);
  if (down) {
    fill(cells, 4, 0, 8, 1, "w");
    fill(cells, 2, 1, 12, 6, "w");
    fill(cells, 3, 2, 10, 4, "c");
    fill(cells, 4, 1, 7, 1, "b");
    fill(cells, 4, 2, 1, 3, "h");
    fill(cells, 3, 5, 10, 1, "d");
    fill(cells, 1, 2, 3, 4, "w");
    fill(cells, 2, 3, 1, 2, ".");
    fill(cells, 4, 7, 8, 1, "w");
  } else {
    fill(cells, 2, 0, 7, 1, "w");
    fill(cells, 1, 1, 9, 8, "w");
    fill(cells, 2, 1, 7, 7, "c");
    fill(cells, 2, 1, 7, 1, "b");
    fill(cells, 3, 2, 1, 4, "h");
    fill(cells, 2, 6, 5, 1, "b");
    fill(cells, 2, 7, 7, 1, "d");
    fill(cells, 7, 2, 2, 6, "d");
    fill(cells, 2, 8, 7, 1, "w");
    fill(cells, 9, 2, 3, 5, "w");
    fill(cells, 10, 3, 1, 3, ".");
  }
  // A tiny maker's mark belongs to the mug in either orientation.
  if (down) {
    fill(cells, 7, 3, 2, 1, "w");
    fill(cells, 8, 4, 1, 1, "w");
  } else {
    fill(cells, 4, 4, 3, 2, "b");
    fill(cells, 4, 3, 1, 1, "w");
    fill(cells, 6, 3, 1, 1, "w");
  }
  return pixels(cells, 0.5);
}

function bedArt(): PixelArt {
  // prettier-ignore
  return {
    rows: [
      "........wwww..wwwwwwwwwwww..wwww........",
      ".....wwwccccwwccccccccccccwwccccwww.....",
      "...wwcccccccccccccttttcccccccccccccww...",
      "..wccttccctttttttddddddtttttttcccttccw..",
      ".wcccccttdddbbbbbbbbbbbbbbbbdddttcccccw.",
      ".wccttddbbbbbbbbbbbbbbbbbbbbbbbbddttccw.",
      "wccctdbbbbffffffbbbbbbbbffffffbbbbdtcccw",
      "wcctctbbbbbbffffbbbbbbbbffffbbbbbbtctccw",
      "wtcccttttbbbbbbbbbbbbbbbbbbbbbbttttccctw",
      "wfctcccccttttttttttttttttttttttccccctcfw",
      "wdffhttccctccccccccddcccccccctccctthffdw",
      ".wdfffhhttctttcttddffddttctttctthhfffdw.",
      ".wwbdfffdfffffhffdffffdffhfffffdfffdbww.",
      "...wdbddfddfffffffdffdfffffffddfddbdw...",
      ".....wwdddddfddddffddffddddfdddddww.....",
      "........wwwwwwwwwwwwwwwwwwwwwwww........",
    ],
    step: 0.5, ox: BED.ox, oy: BED.oy,
  };
}

function plantArt() {
  const cells = grid(32, 40);
  fill(cells, 15, 6, 2, 24, "s");
  for (let i = 0; i < 8; i++) {
    fill(cells, 8 + i, 11 + i, 2, 2, "s");
    fill(cells, 22 - i, 14 + i, 2, 2, "s");
    fill(cells, 8 + i, 19 + i, 2, 2, "s");
  }
  // prettier-ignore
  const leaf = [
    "lllllggg.....",
    ".lgllllggg...",
    ".lggggllggg..",
    ".ggsgggggggg.",
    "..ggssggggggs",
    "..sgggssggggs",
    "...sggggssggs",
    "....ssggggsss",
    "......sssssss",
  ];
  for (const [x, y, flip] of [
    [6, 0, false],
    [18, 4, true],
    [1, 7, false],
    [12, 10, true],
    [0, 15, false],
    [19, 14, true],
    [9, 17, false],
    [16, 20, true],
  ] as const) {
    for (const [dy, line] of leaf.entries())
      for (const [dx, key] of [...line].entries())
        if (key !== ".") cells[y + dy]![x + (flip ? line.length - dx - 1 : dx)] = key;
  }
  fill(cells, 7, 27, 18, 4, "w");
  fill(cells, 8, 28, 16, 2, "f");
  fill(cells, 20, 28, 3, 2, "h");
  fill(cells, 8, 31, 16, 5, "w");
  fill(cells, 9, 31, 14, 6, "c");
  fill(cells, 10, 32, 13, 4, "d");
  fill(cells, 10, 36, 12, 1, "d");
  fill(cells, 20, 32, 2, 4, "f");
  for (const x of [11, 15, 19]) {
    fill(cells, x, 33, 2, 1, "h");
    fill(cells, x + 1, 34, 2, 1, "h");
  }
  fill(cells, 9, 37, 14, 1, "c");
  fill(cells, 10, 38, 12, 2, "w");
  fill(cells, 11, 38, 10, 1, "d");
  return pixels(cells, 0.5, -3, -7);
}

function birdArt() {
  const cells = grid(15, 15);
  for (const [row, left, right] of [
    [2, 6, 8],
    [3, 5, 9],
    [4, 4, 10],
    [5, 3, 11],
    [6, 3, 11],
    [7, 3, 11],
    [8, 3, 11],
    [9, 3, 11],
    [10, 4, 10],
    [11, 5, 9],
  ] as const) {
    fill(cells, left, row, right - left + 1, 1, "w");
    if (right - left > 2) fill(cells, left + 1, row, right - left - 1, 1, "b");
  }
  fill(cells, 9, 4, 1, 1, "w");
  fill(cells, 11, 6, 3, 2, "o");
  fill(cells, 5, 7, 2, 3, "w");
  fill(cells, 6, 12, 1, 2, "w");
  fill(cells, 9, 12, 1, 2, "w");
  return pixels(cells, 1 / 3);
}

function doorArt(frame: number) {
  const cells = grid(24, 32);
  fill(cells, 1, 0, 22, 32, "w");
  fill(cells, 0, 1, 24, 31, "w");
  fill(cells, 1, 1, 22, 30, "f");
  fill(cells, 2, 2, 20, 29, "s");
  fill(cells, 3, 3, 18, 28, "o");
  const leaf = 18 - frame * 4;
  fill(cells, 3, 3, leaf, 28, "d");
  fill(cells, leaf + 2, 3, 1, 28, "b");
  if (leaf > 6) {
    for (const [y, height] of [
      [5, 10],
      [20, 9],
    ] as const) {
      fill(cells, 5, y, leaf - 5, height, "b");
      fill(cells, 6, y + 1, leaf - 6, height - 1, "f");
      fill(cells, 6, y + 1, leaf - 7, height - 2, "d");
      fill(cells, 7, y + 2, 1, height - 4, "b");
    }
  }
  const knob = leaf - 1;
  fill(cells, knob, 15, 2, 4, "s");
  fill(cells, knob - 1, 16, 4, 2, "s");
  fill(cells, knob, 15, 2, 3, "h");
  fill(cells, knob - 1, 16, 1, 1, "f");
  fill(cells, 2, 9, 1, 3, "w");
  fill(cells, 2, 23, 1, 3, "w");
  fill(cells, 1, 31, 22, 1, "s");
  return pixels(cells, 0.5);
}

function printArt(sprite: Sprite) {
  const cells = enlarge(FRAME_EMPTY);
  // prettier-ignore
  const moon = [
    "............yyyy.........",
    "...c......yyyyyy.........",
    "..ccc....yyyc........c...",
    "...c....yyy.........ccc..",
    "........yyc..........c...",
    ".......yyyc..............",
    ".......yyy...............",
    ".......yyyc.........c....",
    "...c...yyyy..............",
    ".......cyyyy......y......",
    ".....c..cyyyyyyyyyc......",
    ".........cyyyyyyyc.......",
    "...........ccccc.....c...",
  ];
  // prettier-ignore
  const flower = [
    "..........ggggg..........",
    ".........gpppppg.........",
    "........ggpppppgg........",
    "......gppppyyyppppg......",
    "......gpppyycyypppg......",
    "......gppppyyyppppg......",
    "........ggpppppgg........",
    "....vv...gpppppg.........",
    "....vvvv..ggggg..........",
    ".....vvvvv.vv...vvvvv....",
    ".......vvvvvv.vvvvvv.....",
    "...........vvvvvv........",
    "...........vv............",
  ];
  // prettier-ignore
  const koi = [
    "..........ggggg............",
    ".........gggggg.........ff.",
    "......ggggffggggg......ggf.",
    "....ggggggccggggggg...gggf.",
    "...gggggggcccgggggggggggg..",
    "..ggwwggggcccgggggggggf....",
    "..ggwwggggcccggggffffgf....",
    "...gggggggccggggggggggggg..",
    "....fgggggcccgggggg...gggf.",
    "......ffffggfffff......ggf.",
    "........gggg............ff.",
    "........ggg................",
  ];
  const print = sprite === FRAME ? koi : sprite === ROOM_ART.moon ? moon : flower;
  if (print === moon) fill(cells, 6, 6, 30, 18, "k");
  if (print === koi) {
    fill(cells, 9, 10, 1, 1, "f");
    fill(cells, 11, 8, 1, 1, "f");
  }
  const top = print === koi ? 9 : 8;
  for (const [y, line] of print.entries())
    for (const [x, key] of [...line].entries()) if (key !== ".") cells[top + y]![8 + x] = key;
  for (const side of [0, 41]) {
    fill(cells, side, 0, 1, 1, ".");
    fill(cells, side, 29, 1, 1, ".");
  }
  return pixels(cells, 0.5);
}

function outlined(sprite: Sprite) {
  const cells = enlarge(sprite);
  const original = cells.map((row) => [...row]);
  for (let y = 1; y < cells.length - 1; y++) {
    for (let x = 1; x < cells[y]!.length - 1; x++) {
      if (original[y]![x] !== "w") continue;
      const inside = [original[y]![x + 1], original[y + 1]![x]].find((c) => c !== "w" && c !== ".");
      if (inside) cells[y]![x] = inside;
    }
  }
  return pixels(cells, 0.5, sprite.ox, sprite.oy);
}

const drawings = new Map<Sprite, () => PixelArt>([
  [WINDOW, windowArt],
  [SHELF, cabinetArt],
  [MUG, () => mugArt(false)],
  [MUG_DOWN, () => mugArt(true)],
  [BED, bedArt],
  [PLANT, plantArt],
  [BIRD, birdArt],
]);
for (const print of Object.values(ROOM_ART)) drawings.set(print, () => printArt(print));
for (const [i, door] of DOOR_FRAMES.entries()) drawings.set(door, () => doorArt(i));
for (const sprite of [FRAME_EMPTY, BOX_BACK, BOX_FRONT]) drawings.set(sprite, () => outlined(sprite));

export function roomArt(sprite: Sprite): PixelArt {
  const saved = cache.get(sprite);
  if (saved) return saved;
  const art = catArtwork(sprite) ??
    drawings.get(sprite)?.() ?? {
      rows: sprite.rows,
      step: 1,
      ox: sprite.ox,
      oy: sprite.oy,
    };
  cache.set(sprite, art);
  return art;
}
