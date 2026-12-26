import type { Cat } from "./Cat.js";
import type { RoomTargets } from "./RoomStage.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { heard } from "./heard.js";
import { play } from "./sound.js";
import type { RoomView } from "./types.js";

export function useRoomFeedback(view: RoomView | null, setup: boolean, draftName?: string) {
  const [roomProps, setRoomProps] = useState<RoomTargets | null>(null);
  const [found, setFound] = useState("");
  // Keep this stable to avoid remounting the canvas.
  const handleRoomProps = useCallback<NonNullable<React.ComponentProps<typeof Cat>["onProps"]>>(
    (props, poke, highlight, call) => setRoomProps({ props, poke, highlight, call }),
    [],
  );
  const [did, onDid] = useState<string | null>(null);
  useEffect(() => {
    if (did !== "saved") return;
    const timer = setTimeout(() => onDid(null), 2600);
    return () => clearTimeout(timer);
  }, [did]);
  const [nudge, setNudge] = useState(0);
  const [shelfAt, setShelfAt] = useState<number | null>(null);

  const wasTogether = useRef<boolean | null>(null);
  useEffect(() => {
    const now = view?.bothHereNow ?? false;
    const prev = wasTogether.current;
    wasTogether.current = now;
    if (!now) {
      setArriving(false);
      return;
    }
    if (prev === null || prev) return;
    play("mrrp");
    setNudge((v) => v + 1);
    setArriving(true);
    stage.current?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "nearest",
    });
    const done = window.setTimeout(() => setArriving(false), 2000);
    return () => window.clearTimeout(done);
  }, [view?.bothHereNow]);

  const [arriving, setArriving] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  const inRoom = !!view;
  useEffect(() => {
    const column = stage.current?.parentElement;
    if (!column || typeof ResizeObserver === "undefined") return;
    // Let taller columns scroll until their last control is visible.
    const observer = new ResizeObserver(() =>
      column.style.setProperty("--scene-height", `${column.offsetHeight}px`),
    );
    observer.observe(column);
    return () => observer.disconnect();
  }, [inRoom]);

  const heardName = useRef<string | null>(null);
  useEffect(() => {
    const called = draftName?.trim() ?? "";
    if (!setup) {
      heardName.current = null;
      return;
    }
    if (heardName.current === null) {
      heardName.current = called;
      return;
    }
    if (!called || called === heardName.current) return;
    const t = setTimeout(() => {
      heardName.current = called;
      play("chirp");
      setNudge((v) => v + 1);
    }, 900);
    return () => clearTimeout(t);
  }, [setup, draftName]);

  // Null means no snapshot yet. Zero is an open room with no events so far.
  const heardMood = useRef<number | null>(null);
  const moodAt = view?.catMoodAt ?? 0;
  const mine = view?.youAreHer;
  useEffect(() => {
    if (!inRoom) return;
    const before = heardMood.current;
    if (before !== null && moodAt <= before) return;
    heardMood.current = moodAt;
    if (before === null || mine) return;
    play("chirp");
    setNudge((v) => v + 1);
  }, [inRoom, moodAt, mine]);

  const heardAt = useRef<number | null>(null);
  const theirLastAt = view?.theirRecent[0]?.at ?? 0;
  const theirLastAction = view?.theirRecent[0]?.action ?? null;
  useEffect(() => {
    if (!inRoom) return;
    const cue = heard(heardAt.current, theirLastAt, theirLastAction);
    heardAt.current = Math.max(heardAt.current ?? 0, theirLastAt);
    if (cue === false) return;
    if (theirLastAction === "shelf") setShelfAt(theirLastAt);
    if (cue) play(cue);
    setNudge((v) => v + 1);
  }, [inRoom, theirLastAt, theirLastAction]);

  return {
    nudge,
    setNudge,
    shelfAt,
    setShelfAt,
    arriving,
    stage,
    roomProps,
    handleRoomProps,
    found,
    setFound,
    did,
    onDid,
  };
}
