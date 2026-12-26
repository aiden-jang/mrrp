import type { Cat as CatLook } from "./types.js";
import { grid, pixels, type PixelArt } from "./pixelArt.js";
import { POSES, TAIL, type Pose, type Sprite } from "./sprites.js";
import { eyeHighlights } from "./overlays.js";

// prettier-ignore
export const CAT_HEAD = [
  "....ww.....................ww....",
  "...wffwww...............wwwffw...",
  "...wfffffww...........wwfffffw...",
  "...wfppffffww.......wwffffppfw...",
  "..wfppppfffffwwwwwwwfffffppppfw..",
  "..wfpppppffddffdddffddffpppppfw..",
  "..wfpppffffddffdddffddffffpppfw..",
  "..wfffffffffdfffdfffdfffffffffw..",
  ".wffffffffffffffdffffffffffffffw.",
  ".wfffffffffffffffffffffffffffffw.",
  ".wddfffffffffffffffffffffffffddw.",
  ".wdddfffffffffffffffffffffffdddw.",
  "wfffffffffffffffffffffffffffffffw",
  "wfffffffffffffffffffffffffffffffw",
  "wffpppfffffffffbbbfffffffffpppffw",
  "wffppppfffffbbbbbbbbbfffffppppffw",
  "wfbbbbbbbbbbbbbnnnbbbbbbbbbbbbbfw",
  ".wffbbbbbbbbbbbbmbbbbbbbbbbbbffw.",
  "..wwbbbbbbbbbbmmbmmbbbbbbbbbbww..",
  "....wwbbbbbbbbbbbbbbbbbbbbbww....",
  "......wwbbbbbbbbbbbbbbbbbww......",
  "........wwwwwwwwwwwwwwwww........",
];

// prettier-ignore
const SIT = [
  ".....wwwddddbbbbbbbbbddddwww.....",
  "....wffffffbbbbbbbbbbbffffffw....",
  "...wfffffffbbbbbbbbbbbfffffffw...",
  "...wffffffffbbbbbbbbbffffffffw...",
  "..wddfffffffbbbbbbbbbfffffffddw..",
  "..wddddffffffbbbbbbbffffffddddw..",
  ".wfffffffdfffbbbbbbbfffdfffffffw.",
  ".wfffffffdffffbbbbbffffdfffffffw.",
  ".wddfffffdfffffbbbfffffdfffffddw.",
  ".wddddfffdffffffbffffffdfffddddw.",
  ".wfffffffdfffffffffffffdfffffffw.",
  "..wfffffwbbbbbbbwbbbbbbbwfffffw..",
  "..wffffwbbbbbbbbwbbbbbbbbwffffw..",
  "...wwddwbbbbbbbbwbbbbbbbbwddww...",
  ".....wwwbbdbbdbbwbbdbbdbbwww.....",
  "........wwwwwwww.wwwwwwww........",
];

// prettier-ignore
const LOAF = [
  "....wwdddffbbbbbbbbbbbddwwwww..........",
  "...wfffffffbbbbbbbbbbbfffffffww........",
  "..wfffffffffbbbbbbbbbffffffffffww......",
  "..wfffffffffbbbbbbbbbffffffffffffww....",
  ".wdddffffffffbbbbbbbffffffddfffffffw...",
  ".wddddffffffffbbbbbfffffffdddfffffffw..",
  "wfffffffffffffbbbbbffffffffddffffffffw.",
  "wffffffffffffffbbbfffffffffffffddffffw.",
  "wddfffffffffffffbffffffffffffffdddffffw",
  "wddddfffffffffffffffffffffffffffddffffw",
  ".wfffffffddddfffffffffddddffffffffffffw",
  ".wffffffdbbbbddfffffddbbbbdffffffffffw.",
  "..wwfffdbbbbbbbdddddbbbbbbbdffffffffw..",
  "....wwwdbbdbbdbdddddbdbbdbbdddddddww...",
  ".......wwwwwwwwwwwwwwwwwwwwwwwwwww.....",
  ".......................................",
];

// prettier-ignore
const STAND = [
  "......wwwdddbbbbbbbbbdddwww......",
  ".....wfffffbbbbbbbbbbbfffffw.....",
  "....wffffffbbbbbbbbbbbffffffw....",
  "....wfffffffbbbbbbbbbfffffffw....",
  "....wddfffffdbbbbbbbdfffffddw....",
  "....wfffffffdbbbbbbbdfffffffw....",
  "....wfffffffdffbbbffdfffffffw....",
  "....wfffffffdfffdfffdfffffffw....",
  "...wffbbbbbfwwwwwwwwwfbbbbbffw...",
  "...wbbbbbbbbw.......wbbbbbbbbw...",
  "...wbbdbbdbbw.......wbbdbbdbbw...",
  "....wwwwwwww.........wwwwwwww....",
];

// prettier-ignore
const WALK = [
  "......wwwdddbbbbbbbbbdddwww......",
  ".....wfffffbbbbbbbbbbbfffffw.....",
  "....wffffffbbbbbbbbbbbffffffw....",
  "....wfffffffbbbbbbbbbfffffffw....",
  "....wddfffffdbbbbbbbdfffffddw....",
  "....wfffffffdbbbbbbbdfffffffw....",
  "....wfffffffdffbbbffdfffffffw....",
  "...wfffffffdfbbbbbbbdfffffffw....",
  "..wbbbbbbbfwwwwwwwwwwffffffw.....",
  ".wbbbbbbbbw..........wbbbbbbw....",
  ".wbbdbbdbbw.........wbbdbbdbbw...",
  "..wwwwwwww...........wwwwwwww....",
];

// prettier-ignore
const PLAY = [
  "..wwwww..........................",
  ".wbbbbbw.........................",
  "wbbbbbbbwdddbbbbbbbbbdddww.......",
  "wbdbbdbbfffbbbbbbbbbbbffffw......",
  ".wwwwffffffbbbbbbbbbbffffffw.....",
  "....wdddffffbbbbbbbbffffdddww....",
  ".....wfffffffbbbbbbffffffddfw....",
  ".....wfffffffbbbbbbfffffffffw....",
  ".....wddffffffbbbbffffddffffw....",
  ".....wffffffffbbbbfffwbbbbbww....",
  ".....wfffffffffbbfffwbbbbbbw.....",
  ".....wffffffffffffffwbdbbdbw.....",
  "....wddffffffdfffffffwwwwww......",
  "....wfffffffddfffffffffw.........",
  "...wwbbbbbbwwwwbbbbbbbfw.........",
  "...wbbbbbbbbw.wbbbbbbbbw.........",
  "...wbbdbbdbbw.wbbdbbdbbw.........",
  "....wwwwwwww...wwwwwwww..........",
];

// prettier-ignore
const POUNCE = [
  "..wwwwwwwdddbbbbbbbbbdddwwwwwww..",
  ".wbbbbbbfffbbbbbbbbbbbfffbbbbbbw.",
  "wbbbbbbbffffbbbbbbbbbffffbbbbbbbw",
  "wbbdbbdbfffffbbbbbbbfffffbdbbdbbw",
  "wbbbbbbbdfffffbbbbbfffffdbbbbbbbw",
  ".wwwwwwwdfffffbbbbbfffffdwwwwwww.",
  "........wffffddfffddffffw........",
  ".......wwbbbbbbwwwbbbbbbww.......",
  ".......wbbdbbdbbwbbdbbdbbw.......",
  "........wwwwwwww.wwwwwwww........",
];

// prettier-ignore
const PEEK = [
  "..wwww.......................wwww..",
  ".wbbbbw.....................wbbbbw.",
  "wbbbbbbw...................wbbbbbbw",
  "wbbdbdbw...................wbdbdbbw",
  ".wwwwww.....................wwwwww.",
];

// prettier-ignore
const FLOP = [
  ".......................................wwwww......wwwww.....",
  "......................................wbbbbbw....wbbbbbw....",
  ".....................................wbbbpbbbw..wbbbpbbbw...",
  ".....................................wbpbpbpbw..wbpbpbpbw...",
  ".....................................wbbbbbbbw..wbbbbbbbw...",
  ".....................................wbbpppbbw..wbbpppbbw...",
  "......................................wbpppbw....wbpppbw....",
  "..............................wwwwww..wfffffw....wfffffw....",
  "............................wwffffffwwwfffffwwwwwwfffffww...",
  "...........................wfffffffffffffffffffffffffffffw..",
  "...........................wbbbbbdddddbbbbbbffffffffffffffw.",
  "............................bbbbdbbbbbdbbbbbbbbffffffffdddw.",
  "............................bbbdfbbbbbbdbbbbbbbbbbfffffddddw",
  "............................bbbffbbdbbdbbbbbbbbbbbbbfffddffw",
  "............................bbbffdddddbbbbbbbbbbbbbbbffffffw",
  "............................bbbbbbbbbbbbbbbbbbbbbbbbbbfdddfw",
  "..........wffbbbbbbbbbbbbbbbbbbbbbbdddddbbbbbbbbbbbbbbfddfw.",
  "........wffffbbbbbbbbbbbbbbbbbbbbbdbbbbbdbbbbbbbbbbbbfffffw.",
  "......wffffffbbbbbbbbbbbbbbbbbbbbdfbbbbbbdbbbbbbbbbbfffffw..",
  "......wffffffbbbbbbbbbbbbbbbbbbbbffbbdbbdbbbbbbbbbffffffw...",
  ".......wfffffbbbbbbbbbbbbbbbbbbbbffdddddbbbbbbbffddddffw....",
  "........wffffbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbfffffddddfww.....",
  ".........wwffbbbbbbbbbbbbbbbbbbbbbbbbbbfffffffffddfww.......",
  "...........wwwfffffffffffffffffffffffffffffffffffww.........",
  "..............wwwwffffffffffffffffffffffffffffwww...........",
  "..................wwwwwwwwwwwwwwwwwwwwwwwwwwww..............",
];

// prettier-ignore
const STRETCH = [
  ".............................wwwwwwww...............",
  "............................wffffffffwww............",
  "...........................wffffffffffffww..........",
  "..........................wfffffffffffffffww........",
  "..........................wfffffffffffffffffw.......",
  "..........................wfffffffffffffffffdw......",
  ".........................wffffffffffffffffddddw.....",
  "........................wffffffffffffffffdddddfw....",
  ".......................wffffffffffffffffffddddfw....",
  "......................wffffffffffffffffffffffffw....",
  ".....................wfffffffffffffffffffffffffw....",
  "....................wfffffffffffffffffffffddddfw....",
  ".................wwwfffffffffffffffffffffdddddfw....",
  ".....wffffffffbbbbbbbbbbbbbbbbbbbbbfffffffddddfw....",
  ".....wffffffffbbbbbbbbbbbbbbbbbbbfffffffffffddfw....",
  "....wfffffffffbbbbbbbbbbbbbbbbbffffffffffffffww.....",
  "....wfffffffffbbbbbbbbbbbbbbfffffffffffffffffw......",
  "....wfffffffffbbbbbbbbbbbfffffffffwwwfwwwwwww.......",
  "..wwwwwwffffffbbbbbbbbfffffffwwwww...wbbbbbbw.......",
  ".wbbbbbbwffffffwwwwwwffffffww.......wbbbbbbbbw......",
  "wbbbbbbbbwffffwbbbbbbwffwww.........wbbdbbdbbw......",
  "wbbdbbdbbwfffwbbbbbbbbww.............wwwwwwww.......",
  ".wwwwwwwwffffwbbdbbdbbw.............................",
  "..wwwwwwwwwwwwwwwwwwww..............................",
];

// prettier-ignore
const TAIL_UP = [
  "......wwww..",
  ".....wbbbbw.",
  ".....wbbbbbw",
  ".....wbbbbbw",
  "....wffbbbbw",
  "....wddfffw.",
  "...wffddffw.",
  "..wffffddw..",
  "wwffddffw...",
  "wfffddfw....",
  "wffffww.....",
  ".wwww.......",
];

const bodies = new Map([
  [POSES.sit, SIT],
  [POSES.perk, SIT],
  [POSES.loaf, LOAF],
  [POSES.stand, STAND],
  [POSES.walk, WALK],
  [POSES.play, PLAY],
  [POSES.pounce, POUNCE],
  [POSES.peek, PEEK],
  [POSES.flop, FLOP],
  [POSES.stretch, STRETCH],
]);

// The perk sprite has an extra row above the eyes. Stretch only the ears.
const ALERT = [...CAT_HEAD.slice(0, 3), CAT_HEAD[2]!, CAT_HEAD[2]!, ...CAT_HEAD.slice(3)];

function stamp(cells: string[][], rows: string[], x: number, y: number) {
  for (const [i, row] of rows.entries()) {
    for (const [j, key] of [...row].entries()) {
      if (key !== ".") cells[y + i]![x + j] = key;
    }
  }
}

export function catArtwork(sprite: Sprite): PixelArt | null {
  if (sprite === TAIL) return { rows: TAIL_UP, step: 0.5, ox: sprite.ox, oy: sprite.oy };
  const body = bodies.get(sprite);
  if (!body) return null;
  const cells = grid(sprite.w * 2, sprite.h * 2);
  const nose = sprite.rows.findIndex((row) => row.includes("nn"));
  const left = (sprite.rows[nose]!.indexOf("nn") + 1) * 2 - 16;
  const head = sprite === POSES.perk ? ALERT : CAT_HEAD;
  stamp(cells, body, 0, cells.length - body.length);
  stamp(cells, head, left, (nose - 8) * 2 + CAT_HEAD.length - head.length);
  return pixels(cells, 0.5, sprite.ox, sprite.oy);
}

export function catPalette(look: CatLook, awake: boolean, light: (color: string) => string) {
  const belly = light(look.belly);
  return {
    w: "#4a3520",
    f: light(look.fur),
    d: light(look.furDk),
    b: belly,
    p: "#e79ba3",
    n: "#e79ba3",
    m: "#4a3520",
    c: light(look.fur),
    h: awake ? "#fffdf6" : light(look.fur),
    e: awake ? look.eyes : light(look.fur),
  };
}

type Paint = (x: number, y: number, width: number, height: number, color: string) => void;
type EyeColors = { e: string; w: string; h: string };

export function paintRoundEye(
  paint: Paint,
  x: number,
  y: number,
  palette: EyeColors,
  awake: boolean,
  gaze: number,
  innocent = false,
) {
  if (!awake) {
    paint(x + 0.5, y + 1.5, 2.5, 0.5, palette.w);
    paint(x, y + 2, 0.5, 0.5, palette.w);
    paint(x + 3, y + 2, 0.5, 0.5, palette.w);
    return;
  }
  paint(x + 1, y, 1.5, 0.5, palette.w);
  paint(x + 0.5, y + 0.5, 2.5, 0.5, palette.w);
  paint(x, y + 1, 3.5, 1.5, palette.e);
  paint(x + 0.5, y + 2.5, 2.5, 0.5, palette.e);
  paint(x + 1, y + 3, 1.5, 0.5, palette.e);
  if (innocent) {
    paint(x, y + 1, 3.5, 1.5, palette.w);
    paint(x + 1, y + 2.5, 1.5, 0.5, palette.w);
  } else paint(x + 0.5 + gaze * 0.5, y + 1, 2.5, 1.5, palette.w);
  paint(x + 1, y + 0.5, 1, 1, palette.h);
  paint(x + 2, y + 2, 0.5, 0.5, palette.h);
}

export function paintCatEyes(
  paint: Paint,
  pose: Pose,
  x: number,
  y: number,
  palette: EyeColors,
  expression: { awake: boolean; wink: boolean; gaze: number; crossed?: boolean; innocent?: boolean },
) {
  const spot = eyeHighlights(pose);
  const top = y + POSES[pose].oy + spot.row - 1.5;
  for (const [side, col] of [spot.l, spot.r].entries()) {
    const gaze = expression.crossed ? (side === 0 ? 1 : -1) : expression.gaze;
    const closed = expression.wink && !expression.innocent && side === 1;
    paintRoundEye(paint, x + col - 1.5, top, palette, expression.awake && !closed, gaze, expression.innocent);
  }
}
