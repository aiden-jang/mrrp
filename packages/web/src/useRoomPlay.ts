import { useCallback, useEffect, useRef, useState } from "react";
import { doPlay } from "./api.js";
import type { PlayCommand, RoomPlay } from "./types.js";

export function useRoomPlay(id: string, game: RoomPlay | null | undefined, load: () => Promise<void>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inflight = useRef(false);
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (!game) return;
    const timer = window.setTimeout(() => void load(), game.remainingMs + 50);
    return () => window.clearTimeout(timer);
  }, [game, load]);
  useEffect(() => setError(null), [game?.id]);

  const send = useCallback(
    async (command: PlayCommand) => {
      if (inflight.current) return;
      inflight.current = true;
      setPending(true);
      setError(null);
      let message: string | null = null;
      try {
        await doPlay(id, command);
      } catch (cause) {
        message = cause instanceof Error ? cause.message : "Couldn’t share that move. Try again.";
      }
      try {
        if (alive.current) await load();
      } catch {
        message = "Couldn’t refresh the round. Try again.";
      } finally {
        inflight.current = false;
        if (alive.current) {
          setError(message);
          setPending(false);
        }
      }
    },
    [id, load],
  );

  return { pending, error, send };
}
