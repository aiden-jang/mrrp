import s from "./App.module.css";
import { MoodFace } from "./faces.js";
import { fadeNote, listOf } from "./fades.js";
import { GiftMark } from "./GiftMark.js";
import k from "./KeptGifts.module.css";
import { GiftExchange } from "./GiftExchange.js";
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
import type { useSayBox } from "./useSayBox.js";

export function CatRoom({
  view,
  actions,
  sayBox,
  theirLive,
  now,
}: {
  view: RoomView;
  actions: ReturnType<typeof useRoomActions>;
  sayBox: ReturnType<typeof useSayBox>;
  theirLive: Pick<Visit, "at" | "action">[];
  now: number;
}) {
  const { giftWords, setGiftWords, leaveGift, tell } = actions;
  const herMarks = listOf([view.shelfDown && "the mug on the floor", view.box && "you in the box"]);
  const herFades = fadeNote(view, "her", now);
  return (
    <>
      <section className={d.notes} aria-label="Notes and replies">
        {view.note && (
          <NoteLetter note={view.note} from={view.them} replying={sayBox.open} onReply={sayBox.start} />
        )}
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
        </div>
        {theirLive.length > 0 ? (
          <TheirRecent subject={<b>{view.them}</b>} items={theirLive} />
        ) : view.themHereNow ? null : view.themLastAt ? (
          <p className={s.came}>
            <b>{view.them}</b> looked in {whenish(view.themLastAt)}.
          </p>
        ) : null}

        {view.theyCameAfter && !view.themHereNow && (
          <p className={s.came}>{view.them ?? "Your person"} came in after you said that.</p>
        )}
      </section>

      <section className={d.options} aria-label="How are you feeling?">
        <h2 className={d.heading}>How are you feeling?</h2>
        <div className={d.choices}>
          {MOODS.map((m) => (
            <button key={m.id} aria-pressed={view.catMood === m.id} onClick={() => void tell(m.id)}>
              <MoodFace mood={m.id} color="currentColor" size={26} />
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

      <section className={d.options} aria-labelledby="gift-heading" id="cat-gift" tabIndex={-1}>
        <h2 className={d.heading} id="gift-heading">
          Leave {view.them ?? "your person"} a gift
        </h2>
        <GiftExchange view={view} pending={false} onKeep={actions.keepGift} />
        <input
          value={giftWords}
          maxLength={LINE_MAX}
          placeholder="Say something with it, if you want"
          onChange={(e) => setGiftWords(e.target.value)}
          className={s.input}
          aria-label="A message with your gift"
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
        {herMarks && (
          <p className={s.small}>
            {view.them ?? "Your person"} will find {herMarks}.
          </p>
        )}
        {herFades && <p className={s.fades}>{herFades}</p>}
      </section>
    </>
  );
}
