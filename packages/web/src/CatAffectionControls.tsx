import { useId } from "react";
import s from "./App.module.css";
import { Pixel } from "./Pixels.js";
import d from "./RoomActionDock.module.css";
import type { RoomView } from "./types.js";
import type { useRoomActions } from "./useRoomActions.js";

export function CatAffectionControls({
  view,
  actions,
}: {
  view: RoomView;
  actions: ReturnType<typeof useRoomActions>;
}) {
  const statusId = useId();
  const asking = actions.affection?.kind === "ask";
  const nuzzling = actions.affection?.kind === "nuzzle";
  if (!view.youAreHer && (view.hideSeek || actions.hideSeekPending)) return null;
  if (!view.youAreHer)
    return actions.affection ? (
      <p className={d.feedback} role="status">
        {view.cat.name}
        {asking ? " is asking for pets." : " nuzzles into your hand."}
      </p>
    ) : null;
  return (
    <>
      <button
        type="button"
        className={view.bothHereNow || asking || view.heldByThem ? `${s.btn} ${s.btnGo}` : s.btn}
        aria-describedby={statusId}
        aria-pressed={asking ? true : undefined}
        disabled={
          actions.affectionPending ||
          !!actions.reaction ||
          nuzzling ||
          (!asking && !view.heldByThem && !view.bothHereNow)
        }
        onClick={() =>
          void actions.catGesture(asking ? "cancel-pets" : view.heldByThem ? "nuzzle" : "ask-pets")
        }
      >
        <Pixel kind="pet" size={32} />
        {actions.affectionPending && !actions.reactionPending
          ? "Sharing…"
          : asking
            ? "Never mind"
            : nuzzling
              ? "Nuzzling"
              : view.heldByThem
                ? "Nuzzle"
                : "Ask for pets"}
      </button>
      <p
        id={statusId}
        className={asking || nuzzling || view.heldByThem || !view.bothHereNow ? d.feedback : s.srOnly}
        role="status"
      >
        {asking
          ? "Paw up. Ready for pets."
          : nuzzling
            ? "You lean into his hand."
            : view.heldByThem
              ? (view.them ?? "Your person") + " is petting you."
              : !view.bothHereNow
                ? "You can ask when you’re both here."
                : "A little attention?"}
      </p>
    </>
  );
}
