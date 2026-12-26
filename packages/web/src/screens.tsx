import { FrameSheet } from "./FrameSheet.js";
import { GiftMark } from "./GiftMark.js";
import { ReplyDrawing } from "./ReplyDrawing.js";
import { Icon } from "./RoomMarks.js";
import k from "./KeptGifts.module.css";
import h from "./RoomHistory.module.css";
import { isBlank } from "./doodle.js";
import type { SaidSoFar } from "./types.js";
import { GIFTS } from "./types.js";
import s from "./App.module.css";

export function PawMark() {
  return (
    <svg viewBox="0 0 22 22" width="11" height="11" aria-hidden focusable="false" className={s.paw}>
      <g fill="currentColor">
        <ellipse cx="4" cy="5" rx="2.6" ry="3" />
        <ellipse cx="10" cy="3" rx="2.8" ry="3.2" />
        <ellipse cx="16" cy="5" rx="2.6" ry="3" />
        <ellipse cx="20.5" cy="10" rx="2.2" ry="2.5" />
        <ellipse cx="11" cy="15" rx="7.5" ry="5.8" />
      </g>
    </svg>
  );
}

const dayOf = (at: number) => new Date(at).toLocaleDateString(undefined, { month: "long", day: "numeric" });

// No cat on this screen. Every other empty state draws her asleep and promises to keep trying,
// because those are bad connections. This one is an answer.
export function GoneCard({
  undoUntil,
  undoing,
  err,
  onPutBack,
  onHome,
}: {
  undoUntil: number | null;
  undoing: boolean;
  err: string | null;
  onPutBack: () => void;
  onHome: () => void;
}) {
  if (undoUntil) {
    return (
      <div className={`${s.card} ${s.doorNotice}`}>
        <h1 className={s.h1}>you deleted this room</h1>
        <p className={s.small} style={{ marginTop: 12 }}>
          It is gone for both of you already. Nothing is erased until {dayOf(undoUntil)}, so if you did not
          mean it, you can still put it back exactly as it was.
        </p>
        <button
          className={`${s.btn} ${s.btnGo}`}
          style={{ width: "100%", marginTop: 18 }}
          disabled={undoing}
          onClick={onPutBack}
        >
          {undoing ? "putting it back…" : "Put the room back"}
        </button>
        {err && (
          <p className={s.small} style={{ marginTop: 10, color: "var(--error)" }} role="status">
            {err}
          </p>
        )}
        <button className={s.quiet} onClick={onHome}>
          Back to mrrp
        </button>
      </div>
    );
  }

  return (
    <div className={`${s.card} ${s.doorNotice}`}>
      <h1 className={s.h1}>this room is gone</h1>
      <p className={s.small} style={{ marginTop: 12 }}>
        It was deleted. The room and its contents have been erased for both of you. They can’t be restored.
      </p>
      <button className={`${s.btn} ${s.btnGo}`} style={{ width: "100%", marginTop: 18 }} onClick={onHome}>
        Start a new one
      </button>
    </div>
  );
}

export function LeftCard({
  catName,
  undoUntil,
  theyWereTold,
  seatFree,
  undoing,
  err,
  onPutBack,
  onStartFresh,
}: {
  catName: string;
  undoUntil: number | null;
  theyWereTold: string | null;
  seatFree: boolean;
  undoing: boolean;
  err: string | null;
  onPutBack: () => void;
  onStartFresh: () => void;
}) {
  return (
    <div className={`${s.card} ${s.doorNotice}`}>
      <h1 className={s.h1}>you left this room</h1>
      {undoUntil ? (
        <>
          <p className={s.small} style={{ marginTop: 12 }}>
            Your side is out of the room: the moods, the visits, the days. It is kept until {dayOf(undoUntil)}
            , so you can still put it back exactly as it was, as long as nobody else has taken the seat by
            then.
          </p>
          {theyWereTold && (
            <p className={s.small} style={{ marginTop: 10 }}>
              {theyWereTold} has been told the same thing: that you left, and until when you can put it back.
            </p>
          )}
          <button
            className={`${s.btn} ${s.btnGo}`}
            style={{ width: "100%", marginTop: 18 }}
            disabled={undoing}
            onClick={onPutBack}
          >
            {undoing ? "putting it back…" : "Put my side back"}
          </button>
          {err && (
            <p className={s.small} style={{ marginTop: 10, color: "var(--error)" }} role="status">
              {err}
            </p>
          )}
        </>
      ) : (
        <p className={s.small} style={{ marginTop: 12 }}>
          Your side of it is gone: the moods, the visits, the days.{" "}
          {seatFree
            ? `${catName} is still in there and the seat is empty, so you can take it again. You would be starting from the beginning.`
            : "Somebody else is the cat now, so there is no seat to come back to."}
        </p>
      )}
      {(undoUntil || seatFree) && (
        <button
          className={undoUntil ? s.quiet : `${s.btn} ${s.btnGo}`}
          style={undoUntil ? undefined : { width: "100%", marginTop: 18 }}
          onClick={onStartFresh}
        >
          {undoUntil ? "Start fresh instead" : "Take the seat again"}
        </button>
      )}
    </div>
  );
}

export function TheyLeftNotice({ name, until }: { name: string; until: number }) {
  return (
    <>
      <p className={s.newsMain}>{name} left this room.</p>
      <p className={s.small} style={{ textAlign: "center" }}>
        Her side of it is kept until {dayOf(until)}, so she can put it back if she changes her mind. Sending
        this link to somebody else gives the seat away, and that ends it.
      </p>
    </>
  );
}

// Notes carry no timestamp and her lines do, so the two cannot be ordered into one list. Her answers
// hang off the notes they answer, which is the only real link between them.
export function SaidPanel({
  said,
  youAreHer,
  them,
  onClose,
  onUnsay,
  takingBack = null,
  panelRef,
}: {
  said: SaidSoFar;
  youAreHer: boolean;
  them: string;
  onClose: () => void;
  // Hers only. He has no business taking her words out of the room.
  onUnsay?: (at: number) => void;
  takingBack?: number | null;
  panelRef?: React.Ref<HTMLElement>;
}) {
  const wrote = youAreHer ? "notes left for you" : "notes on her side of the room";
  const back = youAreHer ? "you said back" : `${them} said back`;
  const message = (line: SaidSoFar["lines"][number], reply: boolean, showDate = true) => (
    <div className={h.message}>
      <div className={h.meta}>
        {reply && (
          <span>
            <Icon id="reply" size={15} />
            {back}
          </span>
        )}
        {line.gift && (
          <span>
            <GiftMark gift={line.gift} size={20} />
            with {GIFTS.find((g) => g.id === line.gift)?.label ?? "something"}
          </span>
        )}
        {showDate && <time dateTime={new Date(line.at).toISOString()}>{dayOf(line.at)}</time>}
      </div>
      {line.about && <p className={h.about}>answering &ldquo;{line.about}&rdquo;</p>}
      {line.text && <p className={h.words}>&ldquo;{line.text}&rdquo;</p>}
      <ReplyDrawing cells={line.drawing} />
      {youAreHer && onUnsay && (
        <button
          type="button"
          className={h.takeBack}
          disabled={takingBack !== null}
          onClick={() => onUnsay(line.at)}
        >
          {takingBack === line.at ? "Taking it back…" : "take it back"}
        </button>
      )}
    </div>
  );

  return (
    <section ref={panelRef} className={k.panel} aria-label="Your notes & replies" tabIndex={-1}>
      <div className={k.heading}>
        <h2>{wrote}</h2>
        <button type="button" onClick={onClose} className={s.arrivalClose} aria-label="Close">
          ×
        </button>
      </div>

      <ol className={h.letters}>
        {said.notes.map((note) => (
          <li key={note.day}>
            <div className={h.paper}>
              <h3>day {note.day}</h3>
              <p>{note.text}</p>
            </div>
            {note.answers.map((answer) => (
              <div key={answer.at} className={h.answer}>
                {message(answer, true)}
              </div>
            ))}
          </li>
        ))}
      </ol>

      {said.total > said.notes.length ? (
        <p className={h.progress}>
          {youAreHer
            ? `${said.total} notes in this room.`
            : `${said.total} notes. Her current note is ${said.notes.length}.`}
        </p>
      ) : (
        <p className={h.progress}>
          <PawMark />{" "}
          {youAreHer
            ? `That is all of them.${said.total > 1 ? ` ${said.total} notes.` : ""}`
            : `All notes have reached her side.${said.total > 1 ? ` All ${said.total}.` : ""}`}
        </p>
      )}

      {said.lines.length > 0 && (
        <>
          <h3 className={h.other}>{youAreHer ? "Your other messages" : `${them}’s other messages`}</h3>
          <ul className={h.lines}>
            {said.lines.map((line, i) => (
              <li key={line.at}>
                {message(line, false, i === 0 || dayOf(line.at) !== dayOf(said.lines[i - 1]!.at))}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/* Out here so a test can click it: an empty save clears every line she has ever left him. */
export function SayBox({
  value,
  max,
  answering,
  him,
  saving,
  canClear,
  clearing,
  onChange,
  onSave,
  onNeverMind,
  onClearTap,
  boxRef,
  drawing = null,
  drawingOpen = false,
  onDrawing,
  onDrawingOpen,
}: {
  drawing?: string | null;
  drawingOpen?: boolean;
  onDrawing?: (cells: string | null) => void;
  onDrawingOpen?: (open: boolean) => void;
  value: string;
  max: number;
  answering: string | null;
  him: string;
  saving: boolean;
  canClear: boolean;
  clearing: boolean;
  onChange: (next: string) => void;
  onSave: () => void;
  onNeverMind: () => void;
  onClearTap: () => void;
  boxRef?: React.Ref<HTMLTextAreaElement>;
}) {
  return (
    <div className={s.sayBox}>
      {answering !== null && (
        <p className={s.answerMine} style={{ marginBottom: 6 }}>
          answering &ldquo;{answering}&rdquo;
        </p>
      )}
      {onDrawing && (
        <FrameSheet
          purpose="reply"
          current={drawing ? { cells: drawing, mine: true } : null}
          saving={saving}
          onEditingChange={onDrawingOpen}
          onSave={async (cells) => {
            onDrawing(isBlank(cells) ? null : cells);
            return true;
          }}
        />
      )}
      {drawing && !drawingOpen && (
        <button className={s.quiet} disabled={saving} onClick={() => onDrawing?.(null)}>
          Remove drawing
        </button>
      )}
      <textarea
        autoFocus
        ref={boxRef}
        value={value}
        readOnly={saving}
        maxLength={max}
        placeholder={answering !== null ? "Say it back to him" : `Something for ${him} to find`}
        onChange={(e) => onChange(e.target.value)}
        className={s.sayInput}
        aria-label={answering !== null ? "Your answer" : "Something to leave him"}
      />
      {max - value.length <= 20 && (
        <p className={s.small} style={{ textAlign: "right", margin: "6px 2px 0" }}>
          {max - value.length} left
        </p>
      )}
      <div className={s.row} style={{ marginTop: 8 }}>
        <button className={s.btn} onClick={onNeverMind} disabled={saving}>
          Never mind
        </button>
        <button
          className={`${s.btn} ${s.btnGo}`}
          disabled={saving || drawingOpen || (value.trim() === "" && !drawing)}
          onClick={onSave}
        >
          {saving ? "Leaving it..." : "Leave it"}
        </button>
      </div>
      {canClear && (
        <button className={s.quiet} onClick={onClearTap} disabled={saving || drawingOpen}>
          {clearing ? "Clear replies? Kept gift messages stay." : "Take back your replies"}
        </button>
      )}
    </div>
  );
}
