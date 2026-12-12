import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { playPianoNote } from "./sound.js";
import type { PlayCommand, RoomPlay } from "./types.js";
import s from "./App.module.css";
import p from "./SharedPiano.module.css";

type Props = {
  game: Extract<RoomPlay, { kind: "piano" }>;
  partner: string;
  pending: boolean;
  send: (command: PlayCommand) => void;
  controls: HTMLElement | null;
};
type Phrase = { notes: number[]; theirs: boolean };
const keys = [0, 1, 2, 3, 4];

function usePianoPlayback(partnerNotes: number[]) {
  const timers = useRef<number[]>([]);
  const [active, setActive] = useState<{ key: number; theirs: boolean } | null>(null);
  const [playing, setPlaying] = useState(false);
  const stop = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }, []);
  useEffect(() => stop, [stop]);

  const strike = useCallback((key: number, theirs: boolean) => {
    playPianoNote(key, theirs);
    setActive({ key, theirs });
    timers.current.push(window.setTimeout(() => setActive(null), 260));
  }, []);

  const play = useCallback(
    (phrases: Phrase[]) => {
      stop();
      setActive(null);
      setPlaying(true);
      let delay = 0;
      for (const { notes, theirs } of phrases) {
        for (const note of notes) {
          timers.current.push(window.setTimeout(() => strike(note, theirs), delay));
          delay += 340;
        }
        delay += 230;
      }
      timers.current.push(window.setTimeout(() => setPlaying(false), delay - 230));
    },
    [stop, strike],
  );

  // New snapshots can carry fresh arrays for the same three notes.
  const [a, b, c] = partnerNotes;
  useEffect(() => {
    if (c !== undefined) play([{ notes: [a, b, c], theirs: true }]);
  }, [a, b, c, play]);

  function press(key: number) {
    stop();
    setPlaying(false);
    strike(key, false);
  }
  return { play, press, playing, active };
}

function PhraseScore({ label, notes, theirs }: Phrase & { label: string }) {
  return (
    <div
      className={p.part}
      data-player={theirs ? "them" : "you"}
      role="group"
      aria-label={`${label}, ${notes.length ? notes.map((n) => n + 1).join(", ") : "no notes yet"}`}
    >
      <span>{label}</span>
      {[0, 1, 2].map((i) => (
        <b key={i} aria-hidden data-full={notes[i] !== undefined}>
          {notes[i] === undefined ? "·" : notes[i] + 1}
        </b>
      ))}
    </div>
  );
}

export function SharedPiano(props: Props) {
  return props.game.remainingMs > 0 ? <Round key={props.game.id} {...props} /> : null;
}

function Round({ game, partner, pending, send, controls }: Props) {
  const [draft, setDraft] = useState<number[]>([]);
  const firstKey = useRef<HTMLButtonElement>(null);
  function clearDraft() {
    setDraft([]);
    firstKey.current?.focus({ preventScroll: true });
  }
  const first = game.first === "you";
  const mine = first ? game.melody : game.answer;
  const theirs = first ? game.answer : game.melody;
  const complete = game.answer.length === 3;
  const myTurn = mine.length === 0 && (first || game.melody.length === 3);
  const ready = myTurn && draft.length === 3;
  const canPlay = myTurn && !pending && !ready;
  const { active, playing, press, play } = usePianoPlayback(theirs);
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
    if (playing) return complete ? "Playing your duet…" : "Playing the melody…";
    if (complete) return "A duet! Play it again or start a new one.";
    if (!myTurn) return `Waiting for ${partner} to ${first ? "answer" : "play"}.`;
    if (draft.length === 2) return "One more note to send.";
    if (draft.length === 1) return "Two more notes to send.";
    return first ? "Play three notes. Tap the keys or press 1–5." : "Your turn. Answer with three notes.";
  }

  return (
    <>
      <div className={p.field}>
        <div className={p.board} role="group" aria-label="Piano keys">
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
              {complete && (
                <button
                  type="button"
                  className={`${s.btn} ${s.btnGo}`}
                  disabled={pending}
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
