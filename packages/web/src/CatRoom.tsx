import type { ReactNode } from "react";
import s from "./App.module.css";
import { BLANKET_KEYS, BLANKETS, type BlanketKey } from "./blanket.js";
import { MoodFace } from "./faces.js";
import { fadeNote, listOf } from "./fades.js";
import { FrameSheet } from "./FrameSheet.js";
import { GiftMark } from "./GiftMark.js";
import k from "./KeptGifts.module.css";
import { GiftExchange } from "./GiftExchange.js";
import { KeptGifts } from "./KeptGifts.js";
import { NoteLetter } from "./NoteLetter.js";
import { ReplyDrawing } from "./ReplyDrawing.js";
import { TheirRecent, whenish } from "./RoomArrival.js";
import { MoodResponse } from "./RoomChrome.js";
import { Icon } from "./RoomMarks.js";
import d from "./RoomSides.module.css";
import { RoomTool } from "./RoomTool.js";
import { SayBox } from "./screens.js";
import type { RoomView, Visit } from "./types.js";
import { GIFTS, LINE_MAX, MOODS } from "./types.js";
import type { useRoomActions } from "./useRoomActions.js";
import type { useRoomHistory } from "./useRoomHistory.js";
import type { useSayBox } from "./useSayBox.js";

export function CatRoom({
  view,
  actions,
  history,
  sayBox,
  theirLive,
  now,
  mobileTools,
}: {
  view: RoomView;
  actions: ReturnType<typeof useRoomActions>;
  history: ReturnType<typeof useRoomHistory>;
  sayBox: ReturnType<typeof useSayBox>;
  theirLive: Pick<Visit, "at" | "action">[];
  now: number;
  mobileTools?: ReactNode;
}) {
  const { drawing, hangUp, bedding, pickBlanket, giftWords, setGiftWords, leaveGift, tell } = actions;
  const herMarks = listOf([view.shelfDown && "the mug on the floor", view.box && "you in the box"]);
  const herFades = fadeNote(view, "her", now);
  return (
    <>
      <section className={d.notes} aria-label="Notes and replies">
        {view.note && (
          <NoteLetter note={view.note} from={view.them} replying={sayBox.open} onReply={sayBox.start} />
        )}
        {mobileTools}
        <div className={d.replies}>
          {sayBox.open ? (
            <SayBox
              drawing={sayBox.drawing}
              drawingOpen={sayBox.drawingOpen}
              onDrawing={sayBox.setDrawing}
              onDrawingOpen={sayBox.setDrawingOpen}
              value={sayBox.text}
              max={LINE_MAX}
              answering={sayBox.replyTo !== null && view.note ? view.note.text : null}
              him={view.them ?? "him"}
              saving={sayBox.saving}
              canClear={!!view.herLine}
              clearing={sayBox.clearing}
              boxRef={sayBox.boxRef}
              onChange={sayBox.setText}
              onSave={() => void sayBox.say()}
              onNeverMind={sayBox.neverMind}
              onClearTap={() => void sayBox.clearTap()}
            />
          ) : view.herLine ? (
            /* Opens empty. Saving adds a line rather than replacing this one, and a prefilled box says the opposite. */
            <button className={d.last} onClick={() => sayBox.start(null)}>
              <span>Your last reply</span>
              <span>
                {view.herLine.text}
                <ReplyDrawing cells={view.herLine.drawing} />
              </span>
              <Icon id="draw" size={18} />
            </button>
          ) : (
            <RoomTool icon="draw" onClick={() => sayBox.start(null)}>
              Leave {view.them ?? "him"} a line
            </RoomTool>
          )}

          {view.note && (
            <>
              <RoomTool
                icon="book"
                ref={history.trigger}
                disabled={history.loading}
                onClick={() => void history.open()}
              >
                Everything he's written you
              </RoomTool>
              {history.panel}
            </>
          )}
        </div>
        {theirLive.length > 0 ? (
          <TheirRecent subject={<b>{view.them}</b>} items={theirLive} />
        ) : view.themHereNow ? null : view.themLastAt ? (
          <p className={s.came}>
            <b>{view.them}</b> looked in {whenish(view.themLastAt)}.
          </p>
        ) : null}

        {view.theyCameAfter && !view.themHereNow && <p className={s.came}>He came in after you said that.</p>}
      </section>

      <section className={d.options} aria-label="How are you feeling?">
        <h2 className={d.heading}>How are you feeling?</h2>
        <div className={d.choices}>
          {MOODS.map((m) => (
            <button key={m.id} aria-pressed={view.catMood === m.id} onClick={() => void tell(m.id)}>
              <MoodFace mood={m.id} color="currentColor" size={14} />
              {m.label}
            </button>
          ))}
        </div>
        {actions.pendingMood ? (
          <p className={s.moodResponse} role="status">
            Sharing your mood…
          </p>
        ) : (
          <MoodResponse mood={view.catMood} />
        )}
      </section>

      <section className={d.options} aria-label="Leave him something" id="cat-gift" tabIndex={-1}>
        <h2 className={d.heading}>Leave him something</h2>
        <GiftExchange view={view} pending={false} onKeep={actions.keepGift} />
        <input
          value={giftWords}
          maxLength={LINE_MAX}
          placeholder="Say something with it, if you want"
          onChange={(e) => setGiftWords(e.target.value)}
          className={s.input}
          aria-label="Something to say with the thing you leave him"
        />
        <div className={`${d.treats} ${k.choices}`}>
          {GIFTS.map((g) => (
            <button
              key={g.id}
              disabled={actions.gifting}
              aria-pressed={view.gift === g.id}
              onClick={() => void leaveGift(g.id)}
            >
              <GiftMark gift={g.id} />
              {g.label[0]!.toUpperCase() + g.label.slice(1)}
            </button>
          ))}
        </div>
      </section>

      <section className={d.tools} aria-label="Room details">
        {herMarks && <p className={s.small}>He'll find {herMarks}.</p>}
        {herFades && <p className={s.fades}>{herFades}</p>}
        <KeptGifts view={view} save={actions.saveMemory} pending={actions.memoryPending} />
        <FrameSheet
          current={view.doodle}
          saving={drawing}
          onSave={hangUp}
          onEditingChange={actions.setDrawingOpen}
        />
        <BlanketRow current={view.blanket} busy={bedding} onPick={(k, st) => void pickBlanket(k, st)} />
      </section>
    </>
  );
}

function BlanketRow({
  current,
  busy,
  onPick,
}: {
  current: RoomView["blanket"];
  busy: boolean;
  onPick: (key: BlanketKey, stripe: boolean) => void;
}) {
  const key = current?.key ?? "rose";
  const stripe = current?.stripe ?? false;
  return (
    <div className={d.blanket}>
      <p>Your blanket</p>
      <div role="group" aria-label="Your blanket">
        {BLANKET_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            aria-label={k}
            aria-pressed={k === key}
            disabled={busy}
            style={{ backgroundColor: BLANKETS[k].b }}
            onClick={() => onPick(k, stripe)}
          />
        ))}
        <button
          type="button"
          className={d.stripe}
          aria-label="stripes"
          aria-pressed={stripe}
          disabled={busy}
          onClick={() => onPick(key, !stripe)}
        />
      </div>
    </div>
  );
}
