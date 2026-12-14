import { PhotoAlbum } from "./PhotoAlbum.js";
import { WaterPlant } from "./RoomKeeps.js";
import { WindowDrawingPanel } from "./WindowDrawingPanel.js";
import { HideSeekControls } from "./HideSeekControls.js";
import s from "./App.module.css";
import { Pixel } from "./Pixels.js";
import d from "./RoomActionDock.module.css";
import type { Action, RoomView } from "./types.js";
import { ACTIONS, CAT_ACTS } from "./types.js";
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
  const { strokes, setStrokes, sitWith, act, waitAtDoor, settleIn, catAct } = actions;
  return (
    <section className={d.dock} aria-label={view.youAreHer ? "Be a cat about it" : "Keep her company"}>
      <fieldset
        className={d.actions}
        data-cat={view.youAreHer || undefined}
        disabled={!!view.hideSeek || actions.hideSeekPending}
      >
        {view.youAreHer ? (
          <>
            <button
              className={`${s.btn} ${s.btnGo}`}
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
            {CAT_ACTS.filter((a) => a.id !== "gift").map((a) => {
              const noBox = a.id === "box" && !view.boxOut;
              const done = a.id === "shelf" ? view.shelfDown : view.box;
              return (
                <button
                  key={a.id}
                  className={s.btn}
                  aria-pressed={done}
                  disabled={noBox}
                  onClick={() => void catAct(a.id)}
                >
                  <Pixel size={32} kind={a.id} />
                  <span>
                    {noBox
                      ? "No box out"
                      : a.id === "box" && view.box
                        ? "Get out of the box"
                        : a.id === "shelf"
                          ? "Knock the mug"
                          : a.label}
                  </span>
                </button>
              );
            })}
            <a href="#cat-gift" className={s.btn}>
              <Pixel size={32} kind="gift" />
              <span>Leave him something</span>
            </a>
          </>
        ) : (
          ACTIONS.map((a) => {
            const brushing = a.id === "brush" && strokes !== null;
            const sitting = a.id === "sit" && view.sittingWith;
            const on = a.id === "sit" ? sitting : brushing || (MARKS[a.id]?.(view) ?? false);
            return (
              <button
                key={a.id}
                disabled={a.id === "photo" && (actions.memoryPending || actions.drawing)}
                aria-pressed={on}
                className={a.id === "sit" ? `${s.btn} ${s.btnGo}` : s.btn}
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
      {strokes !== null && !view.youAreHer && !view.hideSeek && (
        <p className={d.feedback} aria-live="polite">
          Brush her: drag across {view.cat.name}, back and forth, or focus the scene and press Enter.
        </p>
      )}
      {!view.youAreHer && (
        <p className={d.feedback} aria-live="polite">
          {actions.freshPhoto && view.picture?.id === actions.freshPhoto
            ? "On the wall and saved in the album."
            : did && did !== "saved"
              ? `She'll see that you ${did}.`
              : null}
        </p>
      )}
      <div className={d.secondary}>
        <CatAffectionControls view={view} actions={actions} />
        <CatReactionControls view={view} actions={actions} />
        <HideSeekControls view={view} actions={actions} />
        <WindowDrawingPanel actions={actions} />
        <PhotoAlbum
          id={actions.roomId}
          view={view}
          save={actions.saveMemory}
          pending={actions.memoryPending}
          open={actions.albumOpen}
          onOpenChange={actions.setAlbumOpen}
        />
        <WaterPlant view={view} save={actions.saveMemory} pending={actions.memoryPending} />
      </div>
    </section>
  );
}

const MARKS: Partial<Record<Action, (v: RoomView) => boolean>> = {
  brush: (v) => v.brushed,
  photo: (v) => v.framed,
};
