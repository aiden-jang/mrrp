import { useState, useId } from "react";
import s from "./App.module.css";
import { Pixel } from "./Pixels.js";
import d from "./RoomActionDock.module.css";
import { CAT_REACTIONS, type RoomView } from "./types.js";
import type { useRoomActions } from "./useRoomActions.js";

export function CatReactionControls({
  view,
  actions,
}: {
  view: RoomView;
  actions: ReturnType<typeof useRoomActions>;
}) {
  const current = CAT_REACTIONS.find((reaction) => reaction.id === actions.reaction?.kind);
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!view.youAreHer)
    return current ? (
      <p className={d.feedback} role="status">
        {view.cat.name} {current.theirs}
      </p>
    ) : null;
  const disabled = actions.affectionPending || !!current || view.heldByThem;
  return (
    <>
      <button
        type="button"
        className={view.bothHereNow ? s.btn : `${s.btn} ${s.btnGo}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <Pixel kind={current?.id ?? "innocent"} size={32} />
        React
      </button>
      <div id={id} hidden={!open} className={d.reactions}>
        <div className={d.choices} role="group" aria-label="React as the cat">
          {CAT_REACTIONS.map((reaction) => (
            <button
              key={reaction.id}
              type="button"
              className={s.btn}
              aria-disabled={disabled}
              aria-pressed={current?.id === reaction.id}
              onClick={() => {
                if (!disabled) void actions.catGesture(reaction.id);
              }}
            >
              <Pixel kind={reaction.id} />
              <span>{actions.reactionPending === reaction.id ? "Sharing…" : reaction.label}</span>
            </button>
          ))}
        </div>
        {(current || view.heldByThem) && (
          <p className={d.feedback} role="status">
            {current?.mine ?? "You can react once he lets go."}
          </p>
        )}
      </div>
    </>
  );
}
