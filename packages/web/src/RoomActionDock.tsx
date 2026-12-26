import { HideSeekControls } from "./HideSeekControls.js";
import s from "./App.module.css";
import { Pixel } from "./Pixels.js";
import d from "./RoomActionDock.module.css";
import type { Action, RoomView } from "./types.js";
import { ACTIONS } from "./types.js";
import type { useRoomActions } from "./useRoomActions.js";
import { CatAffectionControls } from "./CatAffectionControls.js";
import { CatReactionControls } from "./CatReactionControls.js";

export function RoomActionDock({
  view,
  actions,
  did,
}: {
  view: RoomView;
  actions: ReturnType<typeof useRoomActions>;
  did: string | null;
}) {
  const { setStrokes, sitWith, act, waitAtDoor, settleIn, catAct } = actions;
  const strokes = view.play || view.hideSeek ? null : actions.strokes;
  const priority = actions.affection?.kind === "ask" ? "pet" : "sit";
  return (
    <section className={d.dock} aria-label={view.youAreHer ? "Be a cat about it" : "Keep her company"}>
      <fieldset
        className={d.actions}
        data-cat={view.youAreHer || undefined}
        disabled={!!view.hideSeek || actions.hideSeekPending}
      >
        {view.youAreHer ? (
          <>
            <CatAffectionControls view={view} actions={actions} />
            <CatReactionControls view={view} actions={actions} />
            <button
              className={s.btn}
              aria-pressed={view.sittingWithYou ? view.settled : view.waitingAtDoor}
              onClick={() =>
                void (view.sittingWithYou ? settleIn(!view.settled) : waitAtDoor(!view.waitingAtDoor))
              }
            >
              <Pixel size={32} kind="door" />
              <span>
                {view.sittingWithYou
                  ? view.settled
                    ? "Settled"
                    : "Settle into it"
                  : view.waitingAtDoor
                    ? "Come away from the door"
                    : "Wait by the door"}
              </span>
            </button>
            <button className={s.btn} aria-pressed={view.shelfDown} onClick={() => void catAct("shelf")}>
              <Pixel size={32} kind="shelf" />
              <span>Knock the mug</span>
            </button>
          </>
        ) : (
          ACTIONS.map((a) => {
            const brushing = a.id === "brush" && strokes !== null;
            const sitting = a.id === "sit" && view.sittingWith;
            const on = a.id === "sit" ? sitting : brushing || (MARKS[a.id]?.(view) ?? false);
            return (
              <button
                key={a.id}
                disabled={
                  (a.id === "photo" && (actions.memoryPending || actions.drawing)) ||
                  (a.id === "brush" && !!view.play)
                }
                aria-pressed={on}
                className={a.id === priority ? `${s.btn} ${s.btnGo}` : s.btn}
                onClick={() => {
                  if (a.id === "sit") return void sitWith(!view.sittingWith);
                  if (a.id === "brush") return setStrokes(brushing ? null : 0);
                  void act(a.id);
                }}
              >
                <Pixel size={32} kind={a.id} />
                <span>
                  {sitting
                    ? "Get up"
                    : brushing
                      ? `Brushing${".".repeat(strokes)}`
                      : a.id === "photo" && actions.savingPhoto
                        ? "Saving…"
                        : a.label}
                </span>
              </button>
            );
          })
        )}
      </fieldset>
      {view.youAreHer && (view.boxOut || view.box) && (
        <button
          type="button"
          className={d.box}
          disabled={!!view.hideSeek || actions.hideSeekPending}
          aria-pressed={view.box}
          onClick={() => void catAct("box")}
        >
          <Pixel kind="box" size={26} />
          {view.box ? "Get out of the box" : "Get in the box"}
        </button>
      )}
      {strokes !== null && !view.youAreHer && (
        <p className={d.feedback} aria-live="polite">
          Brush her: drag across {view.cat.name}, back and forth, or focus the scene and press Enter.
        </p>
      )}
      {!view.youAreHer && (
        <p className={d.feedback} aria-live="polite">
          {actions.freshPhoto && view.picture?.id === actions.freshPhoto ? (
            <>
              On the wall and saved in the album.{" "}
              <button type="button" className={d.fresh} onClick={actions.openAlbum}>
                See photo
              </button>
            </>
          ) : did && did !== "saved" ? (
            `She'll see that you ${did}.`
          ) : null}
        </p>
      )}
      <div className={d.secondary}>
        {!view.youAreHer && (
          <>
            <CatAffectionControls view={view} actions={actions} />
            <CatReactionControls view={view} actions={actions} />
          </>
        )}
        <HideSeekControls view={view} actions={actions} />
      </div>
    </section>
  );
}

const MARKS: Partial<Record<Action, (v: RoomView) => boolean>> = {
  brush: (v) => v.brushed,
  photo: (v) => v.framed,
};
