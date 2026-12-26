import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ClockworkButton } from "./MusicBox.js";
import { type Phrase, usePianoPlayback } from "./usePianoPlayback.js";
import type { MemoryCommand, PlayCommand, RoomPlay, RoomView } from "./types.js";
import s from "./App.module.css";
import p from "./SharedPiano.module.css";

type Props = {
  game: Extract<RoomPlay, { kind: "piano" }>;
  partner: string;
  pending: boolean;
  send: (command: PlayCommand) => void;
  controls: HTMLElement | null;
  duet?: RoomView["duet"];
  save?: (command: MemoryCommand) => Promise<boolean>;
  saving?: boolean;
  paused?: boolean;
};
const keys = [0, 1, 2, 3, 4];

function PhraseScore({ label, notes, theirs, active }: Phrase & { label: string; active?: number }) {
  return (
    <div
      className={p.part}
      data-player={theirs ? "them" : "you"}
      role="group"
      aria-label={`${label}, ${notes.length ? notes.map((n) => n + 1).join(", ") : "no notes yet"}`}
    >
      <span>{label}</span>
      {[0, 1, 2].map((i) => (
        <b key={i} aria-hidden data-active={i === active} data-full={notes[i] !== undefined}>
          {notes[i] === undefined ? "·" : notes[i] + 1}
        </b>
      ))}
    </div>
  );
}

export function SharedPiano(props: Props) {
  return props.game.remainingMs > 0 ? <Round key={props.game.id} {...props} /> : null;
}

function Round(props: Props) {
  // Editing hides the keys and stops playback without ending this round's draft.
  const [draft, setDraft] = useState<number[]>([]);
  return props.paused ? null : <Board {...props} draft={draft} setDraft={setDraft} />;
}

function Board({
  game,
  partner,
  pending,
  send,
  controls,
  duet,
  save,
  saving,
  draft,
  setDraft,
}: Props & { draft: number[]; setDraft: (notes: number[]) => void }) {
  const firstKey = useRef<HTMLButtonElement>(null);
  function clearDraft() {
    setDraft([]);
    firstKey.current?.focus({ preventScroll: true });
  }
  const first = game.first === "you";
  const mine = first ? game.melody : game.answer;
  const theirs = first ? game.answer : game.melody;
  const complete = game.melody.length === 3 && game.answer.length === 3;
  const myTurn = mine.length === 0 && (first || game.melody.length === 3);
  const ready = myTurn && draft.length === 3;
  const canPlay = myTurn && !pending && !ready;
  const playback = usePianoPlayback(theirs, !first);
  const { active, playing, press, play, wind, winding } = playback;
  const kept = duet?.round === game.id;
  const completedBox = complete && !!save;
  const field = useRef<HTMLDivElement>(null);
  const focusedKeys = useRef(false);
  const requested = useRef(false);
  useEffect(() => {
    if (completedBox && focusedKeys.current) {
      field.current?.querySelector("button")?.focus({ preventScroll: true });
    }
  }, [completedBox]);
  useEffect(() => {
    if (requested.current && kept && duet) {
      requested.current = false;
      wind(duet);
    }
  }, [duet, kept, wind]);

  async function keep() {
    if (!save || !complete || pending || saving || requested.current || kept) return;
    requested.current = true;
    if (!(await save({ kind: "duet", round: game.id }))) requested.current = false;
  }
  const phrases = [
    { notes: game.melody, theirs: !first },
    { notes: game.answer, theirs: first },
  ];
  function submit(notes: number[]) {
    send({ kind: "tune", round: game.id, notes });
  }
  function playKey(key: number) {
    if (!canPlay) return;
    press(key);
    const next = [...draft, key];
    setDraft(next);
    if (next.length === 3) submit(next);
  }

  useEffect(() => {
    if (!canPlay) return;
    function onKey(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.repeat ||
        event.isComposing ||
        !/^[1-5]$/.test(event.key)
      )
        return;
      if (
        event.target instanceof Element &&
        event.target.closest(
          'input,textarea,select,[contenteditable],[role="textbox"],dialog,[role="dialog"]',
        )
      )
        return;
      event.preventDefault();
      playKey(Number(event.key) - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function hint() {
    if (ready) return pending ? "Sending your notes…" : "Your three notes are ready to retry.";
    if (completedBox && saving && requested.current) return "Saving your duet…";
    if (winding) return "The music box is playing your saved duet.";
    if (playing) return complete ? "Playing your duet…" : "Playing the melody…";
    if (completedBox) {
      if (kept) return "Duet saved. Wind the key to play it again.";
      return duet
        ? "Keep this duet instead, or wind up the old one."
        : "Save your duet in the little music box.";
    }
    if (complete) return "A duet! Play it again or start a new one.";
    if (!myTurn) return `Waiting for ${partner} to ${first ? "answer" : "play"}.`;
    if (draft.length === 2) return "One more note to send.";
    if (draft.length === 1) return "Two more notes to send.";
    return first ? "Play three notes. Tap the keys or press 1–5." : "Your turn. Answer with three notes.";
  }

  return (
    <>
      <div className={p.field} ref={field}>
        {completedBox ? (
          <ClockworkButton
            playback={playback}
            kept={!!duet}
            partnerStarts={winding && duet ? duet.first === "them" : !first}
            pending={pending || saving}
            onClick={() => (duet ? wind(duet) : void keep())}
          />
        ) : (
          <div
            className={p.board}
            role="group"
            aria-label="Piano keys"
            onFocus={() => {
              focusedKeys.current = true;
            }}
            onBlur={() => {
              focusedKeys.current = false;
            }}
          >
            {keys.map((key) => {
              const down = active?.key === key;
              return (
                <button
                  type="button"
                  key={key}
                  ref={key === 0 ? firstKey : undefined}
                  aria-label={`Piano key ${key + 1}`}
                  aria-keyshortcuts={String(key + 1)}
                  aria-disabled={!canPlay}
                  data-player={down ? (active.theirs ? "them" : "you") : undefined}
                  onClick={() => playKey(key)}
                >
                  <span aria-hidden>{key + 1}</span>
                  {down && (
                    <svg
                      className={p.note}
                      width="8"
                      height="10"
                      viewBox="0 0 8 10"
                      shapeRendering="crispEdges"
                      aria-hidden
                    >
                      <path fill="#573b31" d="M3 0h4v1h1v4H6V4H5v5H4v1H1V9H0V6h1V5h2z" />
                      <path fill="currentColor" d="M4 1h2v1h1v1H5v5H4v1H1V7h1V6h2z" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {controls &&
        createPortal(
          <div className={p.footer}>
            <p role="status" className={p.hint}>
              {hint()}
            </p>
            <div className={p.actions}>
              <div className={p.score}>
                {phrases.map(({ notes, theirs }) => (
                  <PhraseScore
                    key={String(theirs)}
                    label={theirs ? partner : "You"}
                    theirs={theirs}
                    active={
                      active && playing && (!winding || kept) && active.theirs === theirs
                        ? active.beat % 3
                        : undefined
                    }
                    notes={!theirs && myTurn ? draft : notes}
                  />
                ))}
              </div>
              {game.melody.length > 0 && (
                <button
                  type="button"
                  className={s.btn}
                  disabled={playing}
                  onClick={() => play(phrases.filter(({ notes }) => notes.length))}
                >
                  Replay
                </button>
              )}
              {canPlay && draft.length > 0 && (
                <button type="button" className={s.btn} onClick={clearDraft}>
                  Clear
                </button>
              )}
              {ready && !pending && (
                <button type="button" className={`${s.btn} ${s.btnGo}`} onClick={() => submit(draft)}>
                  Retry
                </button>
              )}
              {completedBox && (
                <button
                  type="button"
                  className={duet && !kept ? s.btn : `${s.btn} ${s.btnGo}`}
                  aria-disabled={pending || saving || (kept && winding)}
                  onClick={() => {
                    if (pending || saving) return;
                    if (!kept) void keep();
                    else if (duet && !winding) wind(duet);
                  }}
                >
                  {kept ? "Wind up" : duet ? "Replace tune" : "Save duet"}
                </button>
              )}
              {completedBox && duet && !kept && (
                <button
                  type="button"
                  className={`${s.btn} ${s.btnGo}`}
                  aria-disabled={winding || saving || pending}
                  onClick={() => {
                    if (!winding && !saving && !pending) wind(duet);
                  }}
                >
                  Wind up
                </button>
              )}
              {complete && (
                <button
                  type="button"
                  className={completedBox ? s.btn : `${s.btn} ${s.btnGo}`}
                  disabled={pending || saving}
                  onClick={() => send({ kind: "start", game: "piano", round: game.id })}
                >
                  New duet
                </button>
              )}
            </div>
          </div>,
          controls,
        )}
    </>
  );
}
