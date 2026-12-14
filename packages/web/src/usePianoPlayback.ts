import { useCallback, useEffect, useRef, useState } from "react";
import { playPianoNote } from "./sound.js";
import type { RoomView } from "./types.js";

export type Phrase = { notes: number[]; theirs: boolean };
type Note = { key: number; theirs: boolean; beat: number };
type Mode = "replay" | "wind";
const WINDER_MS = 585;

export function usePianoPlayback(partnerNotes: number[] = [], partnerStarts = true) {
  const timers = useRef<number[]>([]);
  const [active, setActive] = useState<Note | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const stop = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }, []);
  useEffect(() => stop, [stop]);

  const strike = useCallback((key: number, theirs: boolean, beat: number) => {
    playPianoNote(key, theirs);
    setActive({ key, theirs, beat });
    timers.current.push(window.setTimeout(() => setActive(null), 260));
  }, []);

  const play = useCallback(
    (phrases: Phrase[], mode: Mode = "replay", start = 0) => {
      stop();
      setActive(null);
      setMode(mode);
      let delay = mode === "wind" ? WINDER_MS : 0;
      let next = start;
      for (const { notes, theirs } of phrases) {
        for (const note of notes) {
          const beat = next++;
          timers.current.push(window.setTimeout(() => strike(note, theirs, beat), delay));
          delay += 340;
        }
        delay += 230;
      }
      timers.current.push(window.setTimeout(() => setMode(null), delay - 230));
    },
    [stop, strike],
  );

  // New snapshots can carry fresh arrays for the same three notes.
  const [a, b, c] = partnerNotes;
  useEffect(() => {
    if (c !== undefined) play([{ notes: [a, b, c], theirs: true }], "replay", partnerStarts ? 0 : 3);
  }, [a, b, c, partnerStarts, play]);

  function press(key: number) {
    stop();
    setMode(null);
    strike(key, false, -1);
  }

  const wind = useCallback(
    ({ notes, first }: NonNullable<RoomView["duet"]>) => {
      play(
        [
          { notes: notes.slice(0, 3), theirs: first === "them" },
          { notes: notes.slice(3), theirs: first === "you" },
        ],
        "wind",
      );
    },
    [play],
  );

  return { play, press, wind, playing: mode !== null, winding: mode === "wind", active };
}
