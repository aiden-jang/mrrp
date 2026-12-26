import { useEffect, useId, useRef, useState, type ReactElement } from "react";
import { roomScene } from "./hours.js";
import { DEFAULT_DECOR, decorateScene } from "./roomDecor.js";
import { RugPreview } from "./RoomDecorPicker.js";
import { RoomTool } from "./RoomTool.js";
import { stitchMotif } from "./rugStitches.js";
import { RUG_MOTIFS, type MemoryCommand, type RoomView, type RugMotif, type RugStitches } from "./types.js";
import s from "./App.module.css";
import r from "./RoomMemories.module.css";

type Props = {
  view: RoomView;
  stitches: RugStitches;
  pending: boolean;
  save: (command: MemoryCommand) => Promise<boolean>;
};

function Swatch({ motif }: { motif: RugMotif }) {
  const marks: ReactElement[] = [];
  stitchMotif(
    (x, y, width, height, fill) => marks.push(<rect key={marks.length} {...{ x, y, width, height, fill }} />),
    motif,
    0,
    0,
  );
  return (
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 3.5 3.5">
      {marks}
    </svg>
  );
}

function Preview({ view, stitches, caption }: { view: RoomView; stitches: RugStitches; caption: string }) {
  const decor = view.decor ?? DEFAULT_DECOR;
  const scene = decorateScene(roomScene(view, view.catMood, Date.now()), decor);
  const labels = [stitches.companion, stitches.cat].filter(Boolean);
  return (
    <figure className={r.preview}>
      <RugPreview scene={scene} decor={decor} stitches={stitches} />
      <figcaption>
        {caption} · {labels.length ? labels.join(" and ") : "No stitching"}
      </figcaption>
    </figure>
  );
}

export function RugEditor({ view, stitches, pending, save }: Props) {
  const slot = view.youAreHer ? "cat" : "companion";
  const current = stitches[slot];
  const [draft, setDraft] = useState<{ motif: RugMotif | null; revision: number } | null>(null);
  const [status, setStatus] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useId();
  const editing = draft !== null;
  const changed = draft && draft.revision !== stitches.revision;
  useEffect(() => {
    if (editing) heading.current?.focus();
  }, [editing]);

  function close(message = "") {
    setDraft(null);
    setStatus(message);
    button.current?.focus();
  }
  async function commit() {
    if (!draft || pending || draft.motif === current) return;
    if (await save({ kind: "stitch", motif: draft.motif, pair: stitches.pair, revision: stitches.revision }))
      close(draft.motif ? "Your stitch is on the rug." : "Your stitch is off the rug.");
    else setStatus("Your choice is still here. Check the rug and try again.");
  }
  return (
    <>
      <RoomTool
        ref={button}
        icon="draw"
        aria-expanded={editing}
        aria-controls={panel}
        disabled={pending}
        onClick={() => {
          if (editing) close();
          else {
            setDraft({ motif: current, revision: stitches.revision });
            setStatus("");
          }
        }}
      >
        Stitch the rug
      </RoomTool>
      {draft && (
        <section
          className={r.editor}
          id={panel}
          aria-label="Stitch the rug"
          onKeyDown={(event) => {
            if (event.key === "Escape" && !pending) close();
          }}
        >
          <h3 tabIndex={-1} ref={heading}>
            Your stitch
          </h3>
          <p>
            <bdi>{view.them}</bdi> can see what you stitch. You can change or remove yours anytime.
          </p>
          {changed && (
            <>
              <p role="alert">Your stitch changed on another device. Your preview is still here.</p>
              <Preview view={view} stitches={stitches} caption="On the rug now" />
            </>
          )}
          <Preview view={view} stitches={{ ...stitches, [slot]: draft.motif }} caption="Preview" />
          <div role="group" aria-label="Choose your stitch" className={r.motifs}>
            {RUG_MOTIFS.map((motif) => (
              <button
                type="button"
                key={motif}
                disabled={pending}
                aria-pressed={draft.motif === motif}
                onClick={() => {
                  setDraft({ ...draft, motif });
                  setStatus("");
                }}
              >
                <Swatch motif={motif} />
                {motif[0]!.toUpperCase() + motif.slice(1)}
              </button>
            ))}
          </div>
          {current && draft.motif && (
            <button
              type="button"
              className={s.quiet + " " + r.remove}
              disabled={pending}
              onClick={() => setDraft({ ...draft, motif: null })}
            >
              Preview without mine
            </button>
          )}
          <div className={r.actions}>
            <button type="button" className={s.btn} disabled={pending} onClick={() => close()}>
              Cancel
            </button>
            <button
              type="button"
              className={s.btn + " " + s.btnGo}
              disabled={pending || current === draft.motif}
              onClick={() => void commit()}
            >
              {draft.motif === null && current ? "Remove mine" : "Stitch mine"}
            </button>
          </div>
        </section>
      )}
      {status && (
        <p className={s.small} role="status">
          {status}
        </p>
      )}
    </>
  );
}
