import { blanketPalette } from "./blanket.js";
import { DOODLE_INK } from "./doodle.js";
import { EditorSprite } from "./EditorSprite.js";
import type { Scene } from "./hours.js";
import { BED_STRIPES } from "./overlays.js";
import { Pixel } from "./Pixels.js";
import { roomArt } from "./roomArt.js";
import { DEFAULT_DECOR, ROOM_ART } from "./roomDecor.js";
import { bedPalette, doorPalette, printPalette, shelfPalette, windowPalette } from "./roomPolish.js";
import { plantPalette } from "./roomShell.js";
import { seasonFor, seasonalPlantColors } from "./season.js";
import { BED, DOOR, FRAME_CAT, FRAME_EMPTY, FRAME_HOLE, PLANT, SHELF, WINDOW } from "./sprites.js";
import type { RoomView } from "./types.js";
import { windowGlass } from "./windowGlass.js";

const ink = "#4a3520";
const frame = { w: ink, f: "#c69a63", h: "#cfe0e4", g: "#e2926f" };

function framePicture(view: RoomView, scene: Scene) {
  const cells = view.doodle?.cells;
  if (cells) {
    const { x, y, w, h } = FRAME_HOLE;
    const rows = FRAME_EMPTY.rows.map((row, i) => {
      if (i < y || i >= y + h) return row;
      const start = (i - y) * w;
      return row.slice(0, x) + cells.slice(start, start + w) + row.slice(x + w);
    });
    const colors = { ...frame, ...Object.fromEntries(DOODLE_INK.entries()), 0: frame.h };
    return <EditorSprite rows={rows} colors={colors} />;
  }
  if (view.framed) {
    return (
      <EditorSprite rows={FRAME_CAT.rows} colors={{ ...frame, c: view.cat.fur, e: ink, n: "#e79ba3" }} />
    );
  }
  return (
    <EditorSprite
      rows={roomArt(ROOM_ART[(view.decor ?? DEFAULT_DECOR).art]).rows}
      colors={printPalette(scene)}
    />
  );
}

const bed = roomArt(BED);
const striped = bed.rows.map((row, y) =>
  [...row]
    .map((cell, x) => {
      const col = Math.floor(x * bed.step);
      return BED_STRIPES.includes(col) && BED.rows[Math.floor(y * bed.step)]?.[col] === "b" ? "d" : cell;
    })
    .join(""),
);

export function ThingPicture({ item, view, scene }: { item: string; view: RoomView; scene: Scene }) {
  switch (item) {
    case "window": {
      const glass = windowGlass(scene, view.sky === "rain", view.sky === "snow");
      return <EditorSprite rows={roomArt(WINDOW).rows} colors={windowPalette(scene, glass)} />;
    }
    case "frame":
      return framePicture(view, scene);
    case "shelf":
      return <EditorSprite rows={roomArt(SHELF).rows} colors={shelfPalette(scene)} />;
    case "door":
      return <EditorSprite rows={roomArt(DOOR).rows} colors={doorPalette(scene)} />;
    case "plant": {
      const { leaf } = seasonalPlantColors(seasonFor(new Date(), view.clock?.tz));
      return <EditorSprite rows={roomArt(PLANT).rows} colors={plantPalette(scene, leaf)} />;
    }
    case "bed":
      return (
        <EditorSprite
          rows={view.blanket?.stripe ? striped : bed.rows}
          colors={bedPalette(blanketPalette(view.blanket?.key ?? null), scene)}
        />
      );
    case "box":
      return <Pixel kind="box" size={30} />;
    default:
      return null;
  }
}
