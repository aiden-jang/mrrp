import { HIDE_SPOTS, type Cat, type HideSeek, type HideSpot } from "./types.js";
import { catArtwork, catPalette, paintCatEyes } from "./catArt.js";
import { POSES } from "./sprites.js";

const PLACES = {
  curtain: { x: 55, y: 29 },
  cushion: { x: 24, y: 72 },
  cabinet: { x: 32, y: 42 },
};
const HEAD = catArtwork(POSES.peek)!;
type Paint = (x: number, y: number, width: number, height: number, color: string) => void;

export function hideSeekLabel(game: HideSeek | null | undefined, role?: "him" | "her" | null) {
  if (!game) return null;
  const place = HIDE_SPOTS.find((s) => s.id === game.spot)?.place;
  return game.phase === "found"
    ? `Found ${place}. She peeks out.`
    : role === "her"
      ? `You’re hiding ${place}.`
      : "She’s hiding. Look around the room.";
}

function peek(rect: Paint, spot: HideSpot, look: Cat, found: boolean, progress: number) {
  const place = PLACES[spot];
  const curtain = spot === "curtain";
  const rows = found ? 20 : 6;
  const anchor = place.y + (found || curtain ? 0 : 7);
  const offset = Math.round((1 - progress) * (curtain ? 16 : rows)) * HEAD.step;
  const x = place.x - (curtain ? offset : 0);
  const y = anchor + (curtain ? 0 : offset);
  const rim = anchor + HEAD.oy + rows * HEAD.step;
  const paint: Paint = (left, top, width, height, color) => {
    const edge = curtain ? Math.max(left, 54) : left;
    if (left + width > edge && top < rim)
      rect(edge, top, left + width - edge, Math.min(height, rim - top), color);
  };
  const palette = catPalette(look, true, (c) => c);
  const colors: Record<string, string> = palette;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < HEAD.rows[row]!.length; col++) {
      const color = colors[HEAD.rows[row]![col]!];
      if (color)
        paint(x + HEAD.ox + col * HEAD.step, y + HEAD.oy + row * HEAD.step, HEAD.step, HEAD.step, color);
    }
  }
  if (found) paintCatEyes(paint, "peek", x, y, palette, { awake: true, wink: false, gaze: 0 });
}

export function createHidePeek() {
  let previous: HideSeek | null | undefined;
  let lastFrame = 0;
  let changed = -Infinity;
  let retreat: HideSpot | undefined;
  return (
    rect: Paint,
    game: HideSeek | null,
    look: Cat,
    time: number,
    reduced: boolean,
    role: "him" | "her" | null,
  ) => {
    if (game?.id !== previous?.id || game?.phase !== previous?.phase) {
      // Only a publicly revealed face can retreat when the next round starts.
      retreat = previous?.phase === "found" && game?.phase === "hiding" ? previous.spot : undefined;
      changed = previous === undefined ? -Infinity : lastFrame;
    }
    lastFrame = time;
    previous = game;
    if (!game || !role) return;
    const p = reduced ? 1 : Math.min(1, (time - changed) / 400);
    const ease = p * p * (3 - 2 * p);
    if (retreat && p < 1) {
      peek(rect, retreat, look, true, 1 - ease);
    } else if (game.spot && (game.phase === "found" || role === "her")) {
      peek(rect, game.spot, look, game.phase === "found", ease);
    }
  };
}
