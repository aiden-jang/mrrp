import type { ReactNode } from "react";
import type { Mood, RoomView } from "./types.js";
import s from "./App.module.css";
import { Brand } from "./RoomMarks.js";

export function RoomWordmark() {
  return (
    <div className={s.roomWordmark}>
      <Brand />
      <span>A room for two</span>
    </div>
  );
}

export function RoomHeader({ view, children }: { view: RoomView; children: ReactNode }) {
  const presence = view.themHereNow
    ? "Both here. Excellent use of time."
    : view.youAreHer
      ? `${view.them ?? "Your person"} isn’t here right now. The room is.`
      : "Just you for now. Make yourself comfortable.";
  return (
    <header className={s.roomBar}>
      <Brand />
      <div className={s.roomHeader}>
        <h1 className={s.roomName}>{view.cat.name}’s room</h1>
        <p className={s.roomPresence}>
          {view.themHereNow && <span className={s.presenceDot} aria-hidden="true" />}
          {presence}
        </p>
      </div>
      <div className={s.roomUtilities}>{children}</div>
    </header>
  );
}

const replies: Record<Mood, string> = {
  good: "Good. We can work with good.",
  tired: "A fairly reasonable time to do nothing.",
  stressed: "Nothing else to handle in here.",
  sad: "Some quiet company, then.",
  lonely: "You can have some company.",
  bored: "The shelf is available for questioning.",
  feral: "A difficult afternoon for the furniture.",
  done: "That is enough for today.",
  horny: "A change of scenery, then.",
};
export function MoodResponse({ mood }: { mood: Mood | null }) {
  return (
    <p className={s.moodResponse} role="status">
      {mood ? replies[mood] : "How are you feeling? A word will do."}
    </p>
  );
}
