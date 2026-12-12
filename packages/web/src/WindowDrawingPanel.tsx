import { useId, useState } from "react";
import { WINDOW_BATCH_MAX, WINDOW_INKS } from "./types.js";
import type { WindowStroke } from "./types.js";
import type { useRoomActions } from "./useRoomActions.js";
import { WindowDrawingSurface, WindowPreview, windowColor } from "./WindowDrawingSurface.js";
import s from "./App.module.css";
import d from "./WindowDrawing.module.css";

const LABEL = { ink: "Brown", rose: "Rose", leaf: "Leaf" };

export function WindowDrawingPanel({ actions }: { actions: ReturnType<typeof useRoomActions> }) {
  const helpId = useId();
  const [ink, setInk] = useState<WindowStroke["ink"]>("ink");
  if (!actions.windowDrawingReady) return null;
  const busy = actions.windowDrawingPending;
  const error = actions.windowDrawingError;
  const count = actions.windowDraft.length;
  const full = count >= WINDOW_BATCH_MAX;
  const draft = count ? `${count} unsaved stroke${count === 1 ? "" : "s"}` : "";
  const badge = busy ? "Saving…" : error ? "Not saved" : count ? `${count} unsaved` : "";
  return (
    <details
      open={actions.windowDrawingOpen}
      onToggle={(event) => actions.setWindowDrawingOpen(event.currentTarget.open)}
    >
      <summary aria-description={busy ? "Saving…" : error || draft || undefined}>
        <WindowPreview strokes={actions.windowStrokes} />
        Draw on the window
        {badge && !actions.windowDrawingOpen && (
          <span aria-hidden="true" className={d.badge} data-label={badge} data-error={!!error || undefined} />
        )}
      </summary>
      <div className={d.panel}>
        <div className={d.workspace}>
          <div className={d.inks} role="group" aria-label="Window drawing ink">
            {WINDOW_INKS.map((color) => (
              <button
                key={color}
                type="button"
                className={s.btn}
                aria-pressed={ink === color}
                disabled={busy}
                onClick={() => setInk(color)}
              >
                <span className={d.swatch} style={{ backgroundColor: windowColor(color) }} aria-hidden />
                {LABEL[color]}
              </button>
            ))}
          </div>
          <div className={d.frame}>
            <WindowDrawingSurface
              strokes={actions.windowStrokes}
              ink={ink}
              disabled={busy || full}
              onStroke={actions.addWindowStroke}
              helpId={helpId}
            />
          </div>
          <p id={helpId} className={d.help}>
            Drag to draw. Arrow keys move the point. Enter starts or finishes a stroke.
          </p>
          <div className={d.actions}>
            <button
              type="button"
              className={s.btn}
              disabled={busy || !actions.windowDrawingDirty}
              onClick={actions.undoWindowStroke}
              aria-label="Undo unsaved stroke"
            >
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden>
                <path
                  d="M6 3 2 7l4 4M2 7h8a4 4 0 0 1 4 4v2"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Undo
            </button>
            <button
              type="button"
              className={`${s.btn} ${s.btnGo}`}
              disabled={busy || !actions.windowDrawingDirty}
              onClick={() => void actions.saveWindowDrawing()}
            >
              {busy ? "Saving…" : "Save strokes"}
            </button>
          </div>
          {error ? (
            <p className={d.error} role="alert">
              {error}
            </p>
          ) : (
            <p className={d.status} role="status">
              {busy
                ? "Saving your strokes…"
                : full
                  ? "Save these strokes before drawing more."
                  : draft ||
                    (actions.windowStrokes.length
                      ? "Your saved marks are here for both of you."
                      : "The window is yours to draw on.")}
            </p>
          )}
        </div>
      </div>
    </details>
  );
}
