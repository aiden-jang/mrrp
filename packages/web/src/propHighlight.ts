import { propBounds } from "./roomGeometry.js";
import { PROPS } from "./roomTargets.js";
import { BOX_FRONT } from "./sprites.js";

type Paint = (x: number, y: number, width: number, height: number, color: string) => void;

export function paintPropHighlight(
  paint: Paint,
  key: string | null,
  time: number,
  reduced: boolean,
  boxHere: boolean,
) {
  if (!key || (key === "box" && !boxHere)) return;
  const prop = PROPS.find((item) => item.key === key);
  if (!prop) return;
  const bounds = propBounds(key, prop.x, prop.y, prop.sp.w, prop.sp.h);
  // Hit testing uses the back rim. The front wall overlaps its last row.
  const height = key === "box" ? bounds.h + BOX_FRONT.h - 1 : bounds.h;
  const pad = reduced ? 1.5 : 1.5 + Math.round(Math.sin(time / 380)) * 0.5;
  for (const right of [false, true]) {
    for (const bottom of [false, true]) {
      const x = bounds.x + (right ? bounds.w + pad : -pad);
      const y = bounds.y + (bottom ? height + pad : -pad);
      for (const [offset, color] of [
        [0.5, "#4a3520ac"],
        [0, "#fff4be"],
      ] as const) {
        paint(x - (right ? 2 : 0), y + offset, 3, 1, color);
        paint(x, y + offset - (bottom ? 2 : 0), 1, 3, color);
      }
    }
  }
}
