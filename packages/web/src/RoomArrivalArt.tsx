import { useMemo, useState } from "react";
import { DOODLE_H, DOODLE_INK, DOODLE_W, widen } from "./doodle.js";
import { EditorSprite } from "./EditorSprite.js";
import { Pixel } from "./Pixels.js";
import type { Arrival } from "./types.js";
import s from "./RoomArrival.module.css";

const ink = Object.fromEntries(DOODLE_INK.map((v, i) => [String(i), v]));

// prettier-ignore
const piano = [
  "................",
  ".11111111111111.",
  "1555555555555551",
  "1544444444444451",
  "1555555555555551",
  "1511111111111151",
  "1516161661616151",
  "1516161661616151",
  "1516666666666151",
  "1511111111111151",
  "1555555555555551",
  ".11111111111111.",
  "..151......151..",
  "..111......111..",
];

export function ArrivalDrawing({ cells, label }: { cells: string; label: string }) {
  const [large, setLarge] = useState(false);
  const rows = useMemo(() => {
    const sheet = widen(cells);
    return Array.from({ length: DOODLE_H }, (_, y) => sheet.slice(y * DOODLE_W, (y + 1) * DOODLE_W));
  }, [cells]);

  return (
    <button
      type="button"
      className={s.print}
      aria-expanded={large}
      aria-label={`${large ? "Shrink" : "Enlarge"} ${label}`}
      onClick={() => setLarge(!large)}
      onKeyDown={(event) => {
        if (large && event.key === "Escape") {
          event.stopPropagation();
          setLarge(false);
        }
      }}
    >
      <EditorSprite rows={rows} colors={ink} />
    </button>
  );
}

type Marked = Exclude<Arrival, { kind: "drawn" | "line" }>;

function mark(item: Marked) {
  switch (item.kind) {
    case "action":
      return item.action === "boxout" ? "box" : item.action === "leaveout" ? "gift" : item.action;
    case "kept":
      return "gift";
    case "undrawn":
      return "photo";
    case "brought":
    case "took":
      return item.treat;
    case "found":
      if (item.what === "box" || item.what === "yarn" || item.what === "treat" || item.what === "catnip")
        return item.what;
      return item.what === "belly" ? "flop" : "peek";
    case "first":
    case "mood":
      return "innocent";
  }
}

export function ArrivalMark({ item }: { item: Marked }) {
  return (
    <span className={s.mark} aria-hidden="true">
      {item.kind === "found" && item.what === "piano" ? (
        <EditorSprite
          rows={piano}
          colors={{ "1": "#493331", "4": "#cb8155", "5": "#946449", "6": "#fff4d6" }}
        />
      ) : (
        <Pixel kind={mark(item)} size={47} />
      )}
    </span>
  );
}
