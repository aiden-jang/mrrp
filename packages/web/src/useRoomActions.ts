import { useRoomMemories } from "./useRoomMemories.js";
import type { PhotoCapture } from "./useCanvasCapture.js";
import { useWindowDrawing } from "./useWindowDrawing.js";
import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  doAct,
  doBlanket,
  doBoxOut,
  doCatAct,
  doDraw,
  doLeaveGift,
  doKeepGift,
  doLeaveOut,
  doPoke,
  doSettle,
  doSit,
  doTell,
  doTidy,
  doWait,
  doWindowLight,
  fetchRoom,
  roomFromPath,
} from "./api.js";
import type { BlanketKey } from "./blanket.js";
import { buzz, play, type Cue } from "./sound.js";
import type { Action, CatAct, Gift, Mood, RoomView, Treat } from "./types.js";
import { ACTIONS } from "./types.js";
import { useRoomPetting } from "./useRoomPetting.js";
import { useHideSeek } from "./useHideSeek.js";
import { useRoomAffection } from "./useRoomAffection.js";

const ACTION_SOUND: Record<Exclude<Action, "photo">, Cue> = {
  pet: "purr",
  brush: "brush",
  sit: "settle",
};

const MUG_AGAIN_MS = 1400;
const STROKES_NEEDED = 5;

export function useRoomActions({
  id,
  view,
  setView,
  onError,
  onDid,
  load,
  setNudge,
  setShelfAt,
  capturePhoto,
}: {
  capturePhoto?: PhotoCapture;
  id: string;
  view?: RoomView | null;
  setView: Dispatch<SetStateAction<RoomView | null>>;
  onError: (message: string | null) => void;
  onDid: (message: string | null) => void;
  load: () => Promise<void>;
  setNudge: Dispatch<SetStateAction<number>>;
  setShelfAt: Dispatch<SetStateAction<number | null>>;
}) {
  const memories = useRoomMemories(id, setView, load, onError, capturePhoto);
  const { petAt, hold, pet } = useRoomPetting(id);
  const windowDrawing = useWindowDrawing(id, view?.windowDrawing, load);
  const hideSeek = useHideSeek(id, view, load);
  const { searchProp } = hideSeek;
  const affection = useRoomAffection({ id, view, load, onError });
  const alive = useRef(false);
  const queuedMood = useRef<Mood | null>(null);
  const telling = useRef(false);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const pendingTimers = timers.current;
    alive.current = true;
    return () => {
      alive.current = false;
      queuedMood.current = null;
      for (const timer of pendingTimers) clearTimeout(timer);
    };
  }, []);
  const later = useCallback((callback: () => void, delay: number) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      callback();
    }, delay);
    timers.current.add(timer);
  }, []);
  const tidy = useCallback(async () => {
    const r = roomFromPath();
    if (!r) return;
    try {
      const { again } = await doTidy(r);
      if (!again) {
        setView(await fetchRoom(r));
        return;
      }
      setView((v) => (v ? { ...v, shelfDown: false } : v));
      later(() => {
        play("thump");
        setMugFell(Date.now());
        void fetchRoom(r)
          .then(setView)
          .catch(() => {});
      }, MUG_AGAIN_MS);
    } catch {
      // The mug can fall again tomorrow.
    }
  }, [later, setView]);
  const [bedding, setBedding] = useState(false);
  const pickBlanket = async (key: BlanketKey, stripe: boolean) => {
    setBedding(true);
    setView((v) => (v ? { ...v, blanket: { key, stripe } } : v));
    try {
      setView(await doBlanket(id, key, stripe));
    } catch {
      await load();
      onError("Couldn’t save that blanket. Try again.");
    }
    setBedding(false);
  };

  const [lightPending, setLightPending] = useState(false);
  const windowLightPending = useRef(false);
  const touchWindowLight = useCallback(async () => {
    if (windowLightPending.current) return;
    windowLightPending.current = true;
    setLightPending(true);
    try {
      setView(await doWindowLight(id));
    } catch {
      if (alive.current) await load();
      if (alive.current) onError("Couldn’t confirm the light. Check the window and try again.");
    } finally {
      windowLightPending.current = false;
      if (alive.current) setLightPending(false);
    }
  }, [id, setView, load, onError]);

  const [mugFell, setMugFell] = useState<number | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [drawingOpen, setDrawingOpen] = useState(false);
  const hangUp = async (cells: string) => {
    setDrawing(true);
    try {
      setView(await doDraw(id, cells));
      play("settle");
      return true;
    } catch (e) {
      onError(e instanceof Error ? e.message : "Couldn't hang that up.");
      return false;
    } finally {
      setDrawing(false);
    }
  };

  const [giftWords, setGiftWords] = useState("");
  const giftPending = useRef(false);
  const [gifting, setGifting] = useState(false);
  const [keepingGift, setKeepingGift] = useState(false);
  const [keepGiftError, setKeepGiftError] = useState<string | null>(null);
  const [strokes, setStrokes] = useState<number | null>(null);
  const brushPaused = !!(view?.play || view?.hideSeek);
  // One per prop per second. Somebody drumming on the plant is not a request per tap.
  const lastPoke = useRef<Record<string, number>>({});
  const sharePoke = useCallback(
    (what: string) => {
      if (view?.hideSeek) return searchProp(what);
      const now = Date.now();
      if (now - (lastPoke.current[what] ?? 0) < 1000) return;
      lastPoke.current[what] = now;
      doPoke(id, what);
    },
    [id, view?.hideSeek, searchProp],
  );

  const stroke = () => {
    if (brushPaused) return;
    setStrokes((n) => {
      if (n === null) return null;
      const next = n + 1;
      if (next < STROKES_NEEDED) {
        play("brush");
        buzz("brush");
        return next;
      }
      void act("brush");
      return null;
    });
  };

  const waitAtDoor = async (on: boolean) => {
    setNudge((v) => v + 1);
    play(on ? "settle" : "chirp");
    try {
      setView(await doWait(id, on));
    } catch (e) {
      onError(e instanceof Error ? e.message : "Couldn’t save that change. Try again.");
    }
  };

  const settleIn = async (on: boolean) => {
    setNudge((v) => v + 1);
    play("purr");
    try {
      setView(await doSettle(id, on));
    } catch (e) {
      onError(e instanceof Error ? e.message : "Couldn’t save that change. Try again.");
    }
  };

  const sitWith = async (on: boolean) => {
    setNudge((v) => v + 1);
    play(on ? "settle" : "thump");
    try {
      setView(await doSit(id, on));
    } catch (e) {
      onError(e instanceof Error ? e.message : "Couldn’t save that change. Try again.");
    }
  };

  const act = async (a: Action, fromTouch = false) => {
    if (a === "photo") {
      if (await memories.saveMemory({ kind: "photo" })) {
        onDid("took her photo");
        later(() => onDid(null), 2600);
      }
      return;
    }
    onError(null);
    setNudge((v) => v + 1);
    play(ACTION_SOUND[a]);
    if (a === "pet" || a === "brush") buzz(a);
    if (a === "pet" && !fromTouch) pet();
    try {
      setView(await doAct(id, a));
      const said = ACTIONS.find((x) => x.id === a)?.mine;
      if (said) {
        onDid(said);
        later(() => onDid(null), 2600);
      }
    } catch {
      onError("That didn't reach her. Try it again.");
    }
  };

  const catAct = async (act: CatAct) => {
    play("mrrp");
    if (act === "shelf") setShelfAt(Date.now());
    try {
      setView(await doCatAct(id, act));
    } catch (e) {
      onError(e instanceof Error ? e.message : "Couldn’t save that change. Try again.");
    }
  };

  const boxOut = async (on: boolean) => {
    play("thump");
    try {
      setView(await doBoxOut(id, on));
    } catch (e) {
      onError(e instanceof Error ? e.message : "Couldn't put the box out.");
    }
  };

  const leaveOut = async (treat: Treat) => {
    play("settle");
    try {
      setView(await doLeaveOut(id, treat));
    } catch (e) {
      onError(e instanceof Error ? e.message : "Couldn't leave that out.");
    }
  };

  const leaveGift = async (gift: Gift) => {
    if (giftPending.current) return;
    giftPending.current = true;
    setGifting(true);
    play("settle");
    const words = giftWords;
    try {
      setView(await doLeaveGift(id, gift, words));
      setGiftWords((current) => (current === words ? "" : current));
    } catch (e) {
      onError(e instanceof Error ? e.message : "Couldn't leave that.");
    } finally {
      giftPending.current = false;
      setGifting(false);
    }
  };

  const keepGift = async (giftId: string) => {
    if (giftPending.current) return;
    giftPending.current = true;
    setKeepingGift(true);
    setKeepGiftError(null);
    try {
      const kept = await doKeepGift(id, giftId);
      if (!alive.current) return;
      await load();
      if (!kept && alive.current) setKeepGiftError("That gift changed. Check what’s here now.");
    } catch {
      if (alive.current) setKeepGiftError("Couldn’t keep that. Try again.");
    } finally {
      giftPending.current = false;
      if (alive.current) setKeepingGift(false);
    }
  };

  const [pendingMood, setPendingMood] = useState<Mood | null>(null);
  const tell = async (m: Mood) => {
    queuedMood.current = m;
    setPendingMood(m);
    onError(null);
    play("chirp");
    setNudge((v) => v + 1);
    if (telling.current) return;
    telling.current = true;
    while (queuedMood.current && alive.current) {
      const choice = queuedMood.current;
      queuedMood.current = null;
      try {
        const next = await doTell(id, choice);
        if (alive.current && !queuedMood.current) setView(next);
      } catch {
        if (!alive.current || queuedMood.current) continue;
        await load();
        if (alive.current && !queuedMood.current) onError("Couldn’t save your mood. Try again.");
      }
    }
    telling.current = false;
    if (alive.current) setPendingMood(null);
  };

  return {
    ...affection,
    ...hideSeek,
    ...windowDrawing,
    tidy,
    bedding,
    pickBlanket,
    touchWindowLight,
    lightPending,
    mugFell,
    petAt,
    hold,
    drawing,
    drawingOpen,
    setDrawingOpen,
    hangUp,
    giftWords,
    gifting,
    keepingGift,
    keepGiftError,
    keepGift,
    setGiftWords,
    strokes: brushPaused ? null : strokes,
    setStrokes,
    ...memories,
    sharePoke,
    stroke,
    waitAtDoor,
    settleIn,
    sitWith,
    act,
    catAct,
    boxOut,
    leaveOut,
    leaveGift,
    pendingMood,
    tell,
  };
}
