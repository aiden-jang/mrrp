import type { ReactNode, RefObject } from "react";
import s from "./App.module.css";
import { MoodFace } from "./faces.js";
import { fadeNote, listOf } from "./fades.js";
import { FrameSheet } from "./FrameSheet.js";
import { GiftExchange } from "./GiftExchange.js";
import { KeptGifts } from "./KeptGifts.js";
import { Pixel } from "./Pixels.js";
import { TheirRecent, whenish } from "./RoomArrival.js";
import { RoomLetter } from "./RoomLetter.js";
import { Icon } from "./RoomMarks.js";
import d from "./RoomSides.module.css";
import { RoomTool } from "./RoomTool.js";
import type { RoomView, Visit } from "./types.js";
import { MOODS, TREATS } from "./types.js";
import type { useCatSetup } from "./useCatSetup.js";
import type { useRoomNotes } from "./useRoomNotes.js";
import type { useRoomActions } from "./useRoomActions.js";
import type { useRoomHistory } from "./useRoomHistory.js";

export function CompanionRoom({
  view,
  actions,
  history,
  cat,
  setupTrigger,
  notes,
  notesTrigger,
  theirLive,
  now,
  mobileTools,
}: {
  view: RoomView;
  actions: ReturnType<typeof useRoomActions>;
  history: ReturnType<typeof useRoomHistory>;
  cat: ReturnType<typeof useCatSetup>;
  setupTrigger: RefObject<HTMLButtonElement>;
  notes: ReturnType<typeof useRoomNotes>;
  notesTrigger: RefObject<HTMLButtonElement>;
  theirLive: Pick<Visit, "at" | "action">[];
  now: number;
  mobileTools?: ReactNode;
}) {
  const { boxOut, leaveOut, drawing, hangUp } = actions;
  const name = view.them ?? view.cat.name;
  const hisMarks = listOf([
    view.brushed && "a tuft of her on the rug",
    view.satWith && "the dent beside her bed",
    view.framed && "the picture on the wall",
    view.boxOut && "a box",
  ]);
  const hisFades = fadeNote(view, "him", now);
  return (
    <>
      <section aria-label="How she’s doing">
        {view.herLine && (
          <RoomLetter
            from={name}
            text={view.herLine.text}
            drawing={view.herLine.drawing}
            when={whenish(view.herLine.at)}
          />
        )}
        {mobileTools}
        <div className={d.status}>
          {view.catMood ? (
            <>
              <span>
                <MoodFace mood={view.catMood} size={14} color="currentColor" />
              </span>
              <div>
                <strong>{name}</strong> is {MOODS.find((m) => m.id === view.catMood)?.said}
              </div>
              {view.catMoodAt && <small>{whenish(view.catMoodAt)}</small>}
            </>
          ) : (
            <div>
              <strong>{name}</strong> hasn’t shared a mood today.
            </div>
          )}
        </div>
        <div className={d.writing}>
          <div>
            <h2 className={d.heading}>Her notes</h2>
            {view.noteDay && !view.sheHasReadAll && <p>She’s on note {view.noteDay}.</p>}
            {view.sheHasReadAll && (
              <p>
                {view.notesInAll === 1
                  ? "Your note is available to her."
                  : `All ${view.notesInAll} notes have reached her side.`}{" "}
                You can leave more whenever you like.
              </p>
            )}
          </div>
          {!cat.open && (
            <button
              ref={notesTrigger}
              className={`${s.btn} ${s.btnGo}`}
              disabled={notes.loading}
              onClick={() => void notes.start()}
            >
              <Icon id="draw" size={16} />
              {notes.loading ? "Opening her notes…" : "Write her notes"}
            </button>
          )}
        </div>
        <TheirRecent subject="She" items={theirLive} />
      </section>

      <GiftExchange
        view={view}
        pending={actions.keepingGift}
        onKeep={actions.keepGift}
        error={actions.keepGiftError}
      />

      <section className={d.objects} aria-label="Leave something out">
        <h2 className={d.heading}>Leave something out</h2>
        <p className={d.description}>
          {view.forHer ? `The ${view.forHer} is out.` : "She’ll find it when she comes in."}
        </p>
        <div className={d.treats}>
          <button aria-pressed={view.boxOut} disabled={view.box} onClick={() => void boxOut(!view.boxOut)}>
            <Pixel kind="box" />
            {view.box ? "She’s in it" : view.boxOut ? "Box out" : "Box"}
          </button>
          {TREATS.map((t) => (
            <button key={t.id} aria-pressed={view.forHer === t.id} onClick={() => void leaveOut(t.id)}>
              <Pixel kind={t.id} />
              {t.id[0]!.toUpperCase() + t.id.slice(1)}
            </button>
          ))}
        </div>
        {hisMarks && <p className={d.marks}>She’ll find {hisMarks}.</p>}
        {hisFades && <p className={s.fades}>{hisFades}</p>}
      </section>

      <section className={d.tools} aria-label="Notes and room details">
        <KeptGifts view={view} save={actions.saveMemory} pending={actions.memoryPending} />
        <RoomTool
          icon="book"
          ref={history.trigger}
          disabled={history.loading}
          onClick={() => void history.open()}
        >
          Your notes &amp; replies
        </RoomTool>
        {history.panel}
        <FrameSheet
          current={view.doodle}
          saving={drawing}
          onSave={hangUp}
          onEditingChange={actions.setDrawingOpen}
        />
        <RoomTool icon="settings" ref={setupTrigger} disabled={notes.loading} onClick={cat.start}>
          Change the cat and room
        </RoomTool>
      </section>
    </>
  );
}
