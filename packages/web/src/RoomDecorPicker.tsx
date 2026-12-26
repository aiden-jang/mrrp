import type { ReactElement } from "react";
import s from "./App.module.css";
import editor from "./CatSetupPanel.module.css";
import { EditorSprite } from "./EditorSprite.js";
import { sceneFor, type Scene } from "./hours.js";
import { roomArt } from "./roomArt.js";
import { decorateScene, mugColors, ROOM_ART, ROOM_PALETTES, rugColors, rugPattern } from "./roomDecor.js";
import d from "./RoomDecorPicker.module.css";
import { mugPalette, printPalette, rugSurface } from "./roomPolish.js";
import { MUG } from "./sprites.js";
import { rugStitches } from "./rugStitches.js";
import type { Clock, RoomDecor, RugStitches } from "./types.js";

const choices = {
  rug: [
    ["plain", "Plain"],
    ["stripe", "Stripes"],
    ["check", "Checks"],
  ],
  art: [
    ["fish", "Fish"],
    ["moon", "Moon"],
    ["flower", "Flower"],
  ],
  mug: [
    ["cloud", "Cloud"],
    ["rose", "Rose"],
    ["ink", "Ink"],
  ],
} as const;
const labels = { rug: "Rug", art: "Wall print", mug: "Mug" };

export function RugPreview({
  scene,
  decor,
  stitches,
}: {
  scene: Scene;
  decor: RoomDecor;
  stitches?: RugStitches;
}) {
  const { body, edge } = rugColors(scene, decor);
  const pixels: ReactElement[] = [];
  function paint(x: number, y: number, width: number, height: number, fill: string) {
    pixels.push(<rect key={pixels.length} x={x} y={y} width={width} height={height} fill={fill} />);
  }
  rugSurface(paint, scene, body, edge);
  rugPattern(paint, decor, body);
  rugStitches(paint, body, stitches);
  return (
    <svg aria-hidden="true" viewBox={stitches ? "28 58 54 20" : "32 60 46 16"}>
      {pixels}
    </svg>
  );
}

export function RoomDecorPicker({
  value,
  clock,
  onChange,
  disabled = false,
}: {
  value: RoomDecor;
  clock: Clock;
  onChange: (decor: RoomDecor) => void;
  disabled?: boolean;
}) {
  const light = sceneFor(clock);
  const scene = decorateScene(light, value);
  const frameColors = printPalette(scene);
  return (
    <fieldset className={editor.section} disabled={disabled}>
      <legend className={s.srOnly}>The room</legend>
      <fieldset className={d.group}>
        <legend>Room palette</legend>
        <div className={d.palettes}>
          {(Object.keys(ROOM_PALETTES) as RoomDecor["palette"][]).map((palette) => {
            const next = { ...value, palette };
            const { wallTop, wallBottom, floorNear } = decorateScene(light, next);
            return (
              <button
                type="button"
                key={palette}
                aria-pressed={value.palette === palette}
                onClick={() => onChange(next)}
              >
                <svg aria-hidden="true" viewBox="0 0 36 26">
                  <rect width="36" height="15" fill={wallTop} />
                  <rect y="15" width="36" height="2" fill={wallBottom} />
                  <rect y="17" width="36" height="9" fill={floorNear} />
                </svg>
                {ROOM_PALETTES[palette].label}
              </button>
            );
          })}
        </div>
      </fieldset>
      {(Object.keys(choices) as (keyof typeof choices)[]).map((kind) => (
        <fieldset className={d.group} key={kind}>
          <legend>{labels[kind]}</legend>
          <div className={d.objects}>
            {choices[kind].map(([key, label]) => {
              const next = { ...value, [kind]: key };
              return (
                <button
                  type="button"
                  key={key}
                  aria-pressed={value[kind] === key}
                  onClick={() => onChange(next)}
                >
                  {kind === "art" ? (
                    <EditorSprite rows={roomArt(ROOM_ART[next.art]).rows} colors={frameColors} />
                  ) : kind === "rug" ? (
                    <RugPreview scene={scene} decor={next} />
                  ) : (
                    <EditorSprite rows={roomArt(MUG).rows} colors={mugPalette(mugColors(next))} />
                  )}
                  {label}
                </button>
              );
            })}
          </div>
          {kind === "art" && <p className={d.hint}>Your drawing or cat photo gets the frame first.</p>}
        </fieldset>
      ))}
    </fieldset>
  );
}
