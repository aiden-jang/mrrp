import { useEffect, useId, useRef, useState } from "react";
import s from "./App.module.css";
import { Icon } from "./RoomMarks.js";
import { RoomTool } from "./RoomTool.js";
import d from "./FrameSheet.module.css";
import {
  BLANK,
  cellAt,
  DOODLE_CELLS,
  DOODLE_H,
  DOODLE_INK,
  DOODLE_NAMES,
  DOODLE_W,
  isBlank,
  withCell,
} from "./doodle.js";

export function FrameSheet({
  current,
  saving,
  onSave,
  onEditingChange,
  purpose = "frame",
}: {
  purpose?: "frame" | "reply";
  current: { cells: string; mine: boolean } | null;
  saving: boolean;
  onSave: (cells: string) => Promise<boolean>;
  onEditingChange?: (open: boolean) => void;
}) {
  const helpId = useId();
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(BLANK);
  const [ink, setInk] = useState(1);
  const [activeCell, setActiveCell] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);
  const sheetRef = useRef(BLANK);
  const trigger = useRef<HTMLButtonElement>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const wasOpen = useRef(false);
  const stroke = useRef<{ pointer: number; last: number; changed: boolean } | null>(null);
  useEffect(() => {
    onEditingChange?.(open);
    return () => onEditingChange?.(false);
  }, [open, onEditingChange]);
  useEffect(() => {
    if (open) cells.current[0]?.focus();
    else if (wasOpen.current) trigger.current?.focus();
    wasOpen.current = open;
  }, [open]);
  useEffect(() => {
    const up = (e: PointerEvent) => {
      if (e.pointerId === stroke.current?.pointer) stroke.current = null;
    };
    const blur = () => (stroke.current = null);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  function update(next: string) {
    sheetRef.current = next;
    setSheet(next);
  }

  if (!open) {
    return (
      <RoomTool
        ref={trigger}
        icon="draw"
        disabled={saving}
        onClick={() => {
          update(current?.cells ?? BLANK);
          setHistory([]);
          setFuture([]);
          stroke.current = null;
          setInk(1);
          setActiveCell(0);
          setOpen(true);
        }}
      >
        {current ? (
          <>
            <span>
              {purpose === "reply" ? "your drawing" : current.mine ? "you put this up" : "on the wall"}
            </span>
            <Sheet cells={current.cells} />
          </>
        ) : purpose === "reply" ? (
          "Draw a reply"
        ) : (
          "Draw something for the frame"
        )}
      </RoomTool>
    );
  }

  function change(next: string) {
    const previous = sheetRef.current;
    if (previous === next) return;
    if (!stroke.current?.changed) {
      setHistory((entries) => [...entries.slice(-49), previous]);
      setFuture([]);
      if (stroke.current) stroke.current.changed = true;
    }
    update(next);
  }

  function paint(i: number) {
    if (saving) return;
    const last = stroke.current?.last ?? i;
    const x = i % DOODLE_W;
    const y = Math.floor(i / DOODLE_W);
    const dx = x - (last % DOODLE_W);
    const dy = y - Math.floor(last / DOODLE_W);
    // A fast drag can cross several squares between pointer events.
    const steps = Math.max(1, Math.abs(dx), Math.abs(dy));
    let next = sheetRef.current;
    for (let k = 0; k < steps; k++) {
      next = withCell(next, Math.round(x - (k * dx) / steps), Math.round(y - (k * dy) / steps), ink);
    }
    if (stroke.current) stroke.current.last = i;
    change(next);
  }

  function move(redo = false) {
    const source = redo ? future : history;
    const next = source.at(-1);
    if (saving || !next) return;
    const previous = sheetRef.current;
    stroke.current = null;
    (redo ? setFuture : setHistory)(source.slice(0, -1));
    (redo ? setHistory : setFuture)((entries) => [...entries, previous]);
    update(next);
  }

  return (
    <div
      className={d.drawingPanel}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !saving) {
          e.stopPropagation();
          setOpen(false);
        }
        if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "z") {
          e.preventDefault();
          move(e.shiftKey);
        }
      }}
    >
      <div className={d.heading}>
        <div>
          <h2>{purpose === "reply" ? "For this reply" : "For the frame"}</h2>
          <p id={helpId}>
            Pick an ink and draw.{" "}
            <span className={s.keyboardHint}>Arrow keys move. Space paints. Escape closes.</span>
          </p>
        </div>
        <span className={d.framed} aria-label="Drawing preview" role="img">
          <svg viewBox={`0 0 ${DOODLE_W} ${DOODLE_H}`} shapeRendering="crispEdges" aria-hidden>
            {[...sheet].map(
              (n, i) =>
                n !== "0" && (
                  <rect
                    key={i}
                    width="1"
                    height="1"
                    x={i % DOODLE_W}
                    y={Math.floor(i / DOODLE_W)}
                    fill={DOODLE_INK[Number(n)]}
                  />
                ),
            )}
          </svg>
        </span>
      </div>
      <div className={d.toolbar} role="group" aria-label="Drawing history">
        <button type="button" disabled={saving || !history.length} onClick={() => move()}>
          <Icon id="reply" size={17} />
          Undo
        </button>
        <button type="button" disabled={saving || !future.length} onClick={() => move(true)}>
          <Icon id="reply" size={17} />
          Redo
        </button>
        <button
          type="button"
          disabled={saving || isBlank(sheet)}
          onClick={() => {
            stroke.current = null;
            change(BLANK);
          }}
        >
          Clear
        </button>
      </div>
      <div className={d.pad}>
        <div
          className={d.grid}
          role="group"
          aria-label={`Drawing, ${DOODLE_W} by ${DOODLE_H}`}
          aria-describedby={helpId}
          style={{ gridTemplateColumns: `repeat(${DOODLE_W}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: DOODLE_CELLS }, (_, i) => {
            const x = i % DOODLE_W;
            const y = Math.floor(i / DOODLE_W);
            const at = cellAt(sheet, x, y);
            return (
              <button
                key={i}
                type="button"
                ref={(node) => {
                  cells.current[i] = node;
                }}
                tabIndex={activeCell === i ? 0 : -1}
                disabled={saving}
                onFocus={() => setActiveCell(i)}
                onKeyDown={(e) => {
                  const next =
                    e.key === "ArrowRight"
                      ? Math.min(i + 1, DOODLE_CELLS - 1)
                      : e.key === "ArrowLeft"
                        ? Math.max(i - 1, 0)
                        : e.key === "ArrowDown"
                          ? Math.min(i + DOODLE_W, DOODLE_CELLS - 1)
                          : e.key === "ArrowUp"
                            ? Math.max(i - DOODLE_W, 0)
                            : null;
                  if (next !== null) {
                    e.preventDefault();
                    cells.current[next]?.focus();
                  }
                }}
                className={d.cell}
                style={{ background: DOODLE_INK[at] || "transparent" }}
                aria-label={`Row ${y + 1}, column ${x + 1}: ${DOODLE_NAMES[at]}`}
                onPointerDown={(e) => {
                  if (saving || stroke.current || e.button > 0) return;
                  if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  stroke.current = { pointer: e.pointerId, last: i, changed: false };
                  paint(i);
                }}
                onPointerEnter={(e) => stroke.current?.pointer === e.pointerId && paint(i)}
                onClick={(e) => {
                  if (e.detail === 0 && !stroke.current) paint(i);
                }}
              />
            );
          })}
        </div>
      </div>
      <div className={d.palette} role="group" aria-label="Drawing tools">
        {[1, 2, 3, 4, 0].map((i) => (
          <button type="button" key={i} disabled={saving} aria-pressed={ink === i} onClick={() => setInk(i)}>
            {i === 0 ? (
              <svg
                aria-hidden
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              >
                <path d="m3 14 11-11 7 7-10 10H9z" fill="#f2bbaf" />
                <path d="m3 14 6-6 7 7-5 5H9z" fill="#fff6de" />
                <path d="M10 20h12" />
              </svg>
            ) : (
              <span style={{ background: DOODLE_INK[i] }} />
            )}
            {i === 0 ? "Erase" : DOODLE_NAMES[i]}
          </button>
        ))}
      </div>

      <div className={d.actions}>
        <button type="button" className={s.btn} disabled={saving} onClick={() => setOpen(false)}>
          Cancel
        </button>
        <button
          type="button"
          className={`${s.btn} ${s.btnGo}`}
          disabled={saving}
          onClick={async () => {
            if (await onSave(sheet)) setOpen(false);
          }}
        >
          {purpose === "reply"
            ? "Attach drawing"
            : saving
              ? "Hanging…"
              : isBlank(sheet) && current
                ? "Take it down"
                : "Hang it up"}
        </button>
      </div>
    </div>
  );
}

export function Sheet({ cells }: { cells: string }) {
  return (
    <span className={s.sheetMini} style={{ gridTemplateColumns: `repeat(${DOODLE_W}, 1fr)` }} aria-hidden>
      {Array.from({ length: DOODLE_CELLS }, (_, i) => (
        <span
          key={i}
          style={{
            background: DOODLE_INK[cellAt(cells, i % DOODLE_W, Math.floor(i / DOODLE_W))] || "transparent",
          }}
        />
      ))}
    </span>
  );
}
