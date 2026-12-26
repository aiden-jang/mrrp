import { useRef, useState, type RefObject, type SyntheticEvent } from "react";
import s from "./App.module.css";
import { catArtwork, catPalette, paintCatEyes } from "./catArt.js";
import editor from "./CatSetupPanel.module.css";
import { EditorSprite } from "./EditorSprite.js";
import { sceneFor } from "./hours.js";
import { EYES, LOOKS, timezones } from "./looks.js";
import { eyeHighlights } from "./overlays.js";
import { fill } from "./pixelArt.js";
import { Select } from "./RoomControls.js";
import { RoomDecorPicker } from "./RoomDecorPicker.js";
import { Clock } from "./RoomMarks.js";
import { POSES } from "./sprites.js";
import type { CatSetupDraft, useCatSetup } from "./useCatSetup.js";
import { useMinute } from "./useMinute.js";

const sections = [
  ["cat", "The cat"],
  ["room", "The room"],
  ["day", "Her day"],
] as const;

const pose = POSES.sit;
const portrait = catArtwork(pose)!.rows.map((row) => [...row]);
paintCatEyes(
  (x, y, width, height, color) => fill(portrait, x * 2, y * 2, width * 2, height * 2, color),
  "sit",
  -pose.ox,
  -pose.oy,
  { e: "e", w: "w", h: "h" },
  { awake: true, wink: false, gaze: 0 },
);
const rows = portrait.map((row) => row.join(""));
const face = rows.slice(0, 22);
const spot = eyeHighlights("sit");
const x = (spot.l - pose.ox - 1.5) * 2;
const y = (spot.row - 1) * 2;
const iris = rows.slice(y, y + 6).map((row) => row.slice(x, x + 6));

type Setup = ReturnType<typeof useCatSetup>;
type Fields = {
  draft: CatSetupDraft;
  setDraft: Setup["setDraft"];
  saving: boolean;
};

function Appearance({ draft, setDraft, saving }: Fields) {
  const fur = LOOKS.find((look) => look.id === draft.look)!;
  const eyes = EYES.find((color) => color.id === draft.eyes)!;
  const palette = catPalette({ ...fur.cat, eyes: eyes.hex, name: draft.name }, true, (color) => color);
  return (
    <fieldset className={editor.section} disabled={saving}>
      <legend className={s.srOnly}>The cat</legend>
      <div className={editor.profile}>
        <div className={editor.portrait} role="img" aria-label={`${fur.label} cat with ${eyes.label} eyes`}>
          <EditorSprite rows={rows} colors={palette} />
        </div>
        <label className={editor.label}>
          Her name
          <input
            id="setup-name"
            className={s.input}
            value={draft.name}
            maxLength={24}
            placeholder="Bean"
            onChange={(e) => setDraft((d) => ({ ...d!, name: e.target.value }))}
          />
        </label>
      </div>
      <div className={editor.selection}>
        <span id="setup-fur">Fur</span>
        <span>{fur.label}</span>
      </div>
      <div className={editor.coats} role="group" aria-labelledby="setup-fur">
        {LOOKS.map((look) => (
          <button
            type="button"
            key={look.id}
            title={look.label}
            aria-label={look.label}
            aria-pressed={draft.look === look.id}
            onClick={() => setDraft((d) => ({ ...d!, look: look.id }))}
          >
            <EditorSprite
              rows={face}
              colors={{ ...palette, f: look.cat.fur, c: look.cat.fur, d: look.cat.furDk, b: look.cat.belly }}
            />
          </button>
        ))}
      </div>
      <div className={editor.selection}>
        <span id="setup-eyes">Eyes</span>
        <span>{eyes.label}</span>
      </div>
      <div className={editor.eyes} role="group" aria-labelledby="setup-eyes">
        {EYES.map((color) => (
          <button
            type="button"
            key={color.id}
            title={color.label}
            aria-label={color.label}
            aria-pressed={draft.eyes === color.id}
            onClick={() => setDraft((d) => ({ ...d!, eyes: color.id }))}
          >
            <EditorSprite rows={iris} colors={{ e: color.hex, w: palette.w, h: palette.h }} />
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Day({ draft, setDraft, saving }: Fields) {
  const at = useMinute();
  const zones = timezones();
  if (!zones.includes(draft.tz)) zones.unshift(draft.tz);
  return (
    <fieldset className={editor.section} disabled={saving}>
      <legend className={s.srOnly}>Her day</legend>
      <div className={editor.clock}>
        <span>In her room now</span>
        <Clock scene={sceneFor(draft, at)} />
      </div>
      <label htmlFor="setup-timezone" className={editor.label}>
        Her timezone
      </label>
      <Select
        id="setup-timezone"
        value={draft.tz}
        onChange={(e) => setDraft((d) => ({ ...d!, tz: e.target.value }))}
      >
        {zones.map((z) => (
          <option key={z} value={z}>
            {z.replace(/_/g, " ")}
          </option>
        ))}
      </Select>
      <label htmlFor="setup-home-hour" className={editor.label}>
        Usually home around
      </label>
      <Select
        id="setup-home-hour"
        value={draft.homeHour}
        onChange={(e) => setDraft((d) => ({ ...d!, homeHour: Number(e.target.value) }))}
      >
        {Array.from({ length: 24 }, (_, h) => (
          <option key={h} value={h}>
            {h === 0 ? "midnight" : h < 12 ? `${h}am` : h === 12 ? "noon" : `${h - 12}pm`}
          </option>
        ))}
      </Select>
      <p className={s.small}>She may wait by the door around this time.</p>
    </fieldset>
  );
}

export function CatSetupPanel({
  cat,
  panelRef,
  previewRef,
  onSaved,
}: {
  cat: Setup;
  panelRef: RefObject<HTMLDivElement>;
  previewRef: RefObject<HTMLDivElement>;
  onSaved: () => void;
}) {
  const { draft, setDraft, saving, error } = cat;
  const [section, setSection] = useState<(typeof sections)[number][0]>("cat");
  const [previewing, setPreviewing] = useState(false);
  const lastEdit = useRef<HTMLElement | null>(null);
  if (!draft) return null;
  // Tabbing past another swatch on the way to Preview must not change the return point.
  const rememberEdit = (event: SyntheticEvent) => {
    if (!(event.target instanceof Element)) return;
    const field = event.target.closest<HTMLElement>("button[aria-pressed], input, select");
    if (!field) return;
    lastEdit.current = field;
    setPreviewing(false);
  };
  const returnToEdit = () => {
    setPreviewing(false);
    const target = lastEdit.current?.isConnected ? lastEdit.current : panelRef.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "center" });
  };
  return (
    <div
      className={editor.panel}
      role="region"
      id="setup-panel"
      ref={panelRef}
      onClickCapture={rememberEdit}
      onChangeCapture={rememberEdit}
      tabIndex={-1}
      aria-label="Edit cat appearance and room"
    >
      <div className={editor.heading}>
        <h2 className={editor.title}>Cat &amp; room</h2>
        {previewing && (
          <button type="button" className={editor.back} autoFocus onClick={returnToEdit} disabled={saving}>
            Back to edits
          </button>
        )}
      </div>
      <p className={s.small}>Preview changes in the room. Save to keep them.</p>
      <div className={editor.tabs} role="group" aria-label="Customize">
        {sections.map(([key, label]) => (
          <button
            type="button"
            key={key}
            aria-pressed={section === key}
            onClick={() => setSection(key)}
            disabled={saving}
          >
            {label}
          </button>
        ))}
      </div>
      {section === "cat" && <Appearance draft={draft} setDraft={setDraft} saving={saving} />}
      {section === "room" && (
        <RoomDecorPicker
          value={draft.decor}
          clock={draft}
          disabled={saving}
          onChange={(decor) => setDraft((d) => ({ ...d!, decor }))}
        />
      )}
      {section === "day" && <Day draft={draft} setDraft={setDraft} saving={saving} />}
      <div className={editor.actions}>
        {error && (
          <p role="alert" className={`${s.fieldError} ${editor.saveError}`}>
            {error}
          </p>
        )}
        <button
          type="button"
          className={`${s.btn} ${editor.preview}`}
          aria-label="Preview room"
          onClick={() => {
            previewRef.current?.scrollIntoView({ block: "start" });
            setPreviewing(true);
          }}
          disabled={saving}
        >
          Preview
        </button>
        <button type="button" className={s.btn} onClick={cat.close} disabled={saving}>
          Cancel
        </button>
        <button
          type="button"
          className={`${s.btn} ${s.btnGo}`}
          disabled={saving}
          onClick={async () => {
            if (await cat.save()) onSaved();
          }}
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
