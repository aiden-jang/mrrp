import { useEffect, useRef, useState, type RefObject } from "react";
import s from "./App.module.css";
import editor from "./CatSetupPanel.module.css";
import { Pixel } from "./Pixels.js";
import { Icon } from "./RoomMarks.js";
import paper from "./RoomNotesPanel.module.css";
import { NOTE_MAX, NOTES_KEPT, type RoomView } from "./types.js";
import type { useRoomNotes } from "./useRoomNotes.js";

export function RoomNotesPanel({
  notes,
  view,
  panelRef,
  onSaved,
}: {
  notes: ReturnType<typeof useRoomNotes>;
  view: RoomView;
  panelRef: RefObject<HTMLDivElement>;
  onSaved: () => void;
}) {
  const [day, setDay] = useState(view.noteDay ?? 1);
  const field = useRef<HTMLTextAreaElement>(null);
  const added = useRef(false);
  useEffect(() => {
    if (added.current) field.current?.focus();
    added.current = false;
  }, [notes.draft?.length]);
  const { draft, saving } = notes;
  if (!draft) return null;
  const total = draft.length;
  const current = Math.min(day, total);
  const note = draft[current - 1] ?? "";
  const count = draft.filter((line) => line.trim()).length;
  return (
    <div
      ref={panelRef}
      id="notes-panel"
      role="region"
      aria-label={`Notes for ${view.cat.name}`}
      tabIndex={-1}
      className={editor.panel}
    >
      <h2 className={editor.title}>
        <Pixel kind="letter" size={36} />
        <span>Notes for {view.cat.name}</span>
      </h2>
      <p className={s.small}>
        {count
          ? "One note a day. The last one stays until you add more."
          : "Write a first note. One is enough."}
      </p>
      {total > 0 && (
        <fieldset className={paper.sheet} disabled={saving}>
          <legend className={s.srOnly}>Her notes</legend>
          <div className={paper.navigation}>
            <button
              type="button"
              aria-label="Previous day"
              aria-disabled={current === 1}
              onClick={() => setDay(Math.max(1, current - 1))}
            >
              <Icon id="chevron" size={20} />
            </button>
            <label className={paper.jump}>
              <span className={s.srOnly}>Jump to day</span>
              <select value={current} onChange={(event) => setDay(Number(event.target.value))}>
                {draft.map((_, index) => (
                  <option key={index} value={index + 1}>
                    Day {index + 1} of {total}
                  </option>
                ))}
              </select>
              <Icon id="down" size={16} />
            </label>
            <button
              type="button"
              aria-label="Next day"
              aria-disabled={current === total}
              onClick={() => setDay(Math.min(total, current + 1))}
            >
              <Icon id="chevron" size={20} />
            </button>
          </div>
          <span aria-live="polite" className={s.srOnly}>
            Day {current} of {total}
          </span>
          <textarea
            key={current}
            ref={field}
            id={`room-note-${current - 1}`}
            className={paper.words}
            rows={5}
            value={note}
            maxLength={NOTE_MAX}
            aria-label={`Note for day ${current}`}
            aria-describedby="room-note-count"
            placeholder="Write her a note…"
            onChange={(event) =>
              notes.setDraft(draft.map((line, index) => (index === current - 1 ? event.target.value : line)))
            }
          />
          <div className={paper.caption}>
            {view.noteDay && current <= view.noteDay ? (
              <span>{current === view.noteDay ? "On her side now" : "Already reached her"}</span>
            ) : null}
            <span id="room-note-count">{NOTE_MAX - note.length} characters left</span>
          </div>
        </fieldset>
      )}
      <div className={paper.manage}>
        <span>
          {count} {count === 1 ? "note" : "notes"}
        </span>
        <button
          type="button"
          className={s.btn}
          disabled={saving || total >= NOTES_KEPT}
          onClick={() => {
            added.current = true;
            notes.setDraft([...draft, ""]);
            setDay(total + 1);
          }}
        >
          <span aria-hidden="true">+</span> Add a note
        </button>
      </div>
      <p className={s.small}>
        {total >= NOTES_KEPT && `You can keep up to ${NOTES_KEPT} notes. `}
        Leave a day blank to remove it when you save. Clear every day to restore the original notes.
      </p>
      <div className={editor.actions}>
        {notes.error && (
          <p className={`${s.fieldError} ${editor.saveError}`} role="alert">
            {notes.error}
          </p>
        )}
        <button type="button" className={s.btn} disabled={saving} onClick={notes.close}>
          Cancel
        </button>
        <button
          type="button"
          className={`${s.btn} ${s.btnGo}`}
          disabled={saving}
          onClick={async () => {
            if (await notes.save()) onSaved();
          }}
        >
          {saving ? "Saving…" : "Save notes"}
        </button>
      </div>
    </div>
  );
}
