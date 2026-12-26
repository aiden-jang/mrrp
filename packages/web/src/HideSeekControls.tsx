import { useRef } from "react";
import { Pixel } from "./Pixels.js";
import { HIDE_SPOTS, type RoomView } from "./types.js";
import type { useRoomActions } from "./useRoomActions.js";
import s from "./App.module.css";
import d from "./RoomActionDock.module.css";

export function HideSeekControls({
  view,
  actions,
}: {
  view: RoomView;
  actions: ReturnType<typeof useRoomActions>;
}) {
  const game = view.hideSeek;
  // Keep the native disclosure open through live updates and the end of a round.
  const initiallyOpen = useRef(!!game || !view.youAreHer);
  if (!view.youAreHer && !game) return null;
  const hidden = game?.phase === "hiding";
  const place = HIDE_SPOTS.find((spot) => spot.id === game?.spot)?.place;
  const last = HIDE_SPOTS.find((spot) => spot.id === game?.checked.at(-1));
  const busy = actions.hideSeekPending;
  const blocked =
    busy ||
    !!view.play ||
    view.heldByThem ||
    !!actions.affection ||
    !!actions.reaction ||
    actions.affectionPending;
  return (
    <details
      id="seek-controls"
      open={initiallyOpen.current}
      className={game ? undefined : d.seek}
      onToggle={(event) => {
        if (!game && !event.currentTarget.open) document.getElementById("hide-trigger")?.focus();
      }}
    >
      <summary>
        <Pixel kind="peek" size={22} />
        Hiding spots
      </summary>
      <div>
        <p className={d.prompt} role="status">
          {game?.phase === "found" ? (
            `Found ${place}! There you are.`
          ) : hidden ? (
            view.youAreHer ? (
              `You’re hiding ${place}. He can look for you.`
            ) : last ? (
              `Not ${last.place}. Try another place.`
            ) : (
              <>
                <span>{view.cat.name} is hiding. Where could she be?</span> Tap a question mark to look.
              </>
            )
          ) : view.play ? (
            "Finish the game before hiding."
          ) : blocked ? (
            "You can hide once you’re done with pets or reacting."
          ) : (
            "Pick a hiding spot. He’ll have to find you."
          )}
        </p>
        <div
          className={d.choices}
          role="group"
          aria-label={view.youAreHer ? "Choose a hiding spot" : "Look for her"}
        >
          {HIDE_SPOTS.map((spot) => {
            const checked = !!game?.checked.includes(spot.id);
            const disabled = blocked || (view.youAreHer ? hidden : checked || !hidden);
            const label = view.youAreHer
              ? `Hide ${spot.place}`
              : `Look ${spot.place}${checked ? " · checked" : ""}`;
            return (
              <button
                key={spot.id}
                type="button"
                className={s.btn}
                aria-label={label}
                aria-disabled={!!disabled}
                aria-pressed={view.youAreHer ? game?.spot === spot.id : checked}
                onFocus={() => actions.setSeekFocus?.(spot.id)}
                onBlur={() => actions.setSeekFocus?.(null)}
                onPointerEnter={() => actions.setSeekFocus?.(spot.id)}
                onPointerLeave={() => actions.setSeekFocus?.(null)}
                onClick={() => {
                  if (!disabled) void actions.seek(view.youAreHer ? "hide" : "search", spot.id);
                }}
              >
                <Pixel kind={spot.id} size={26} />
                <span>
                  {spot.id[0]!.toUpperCase() + spot.id.slice(1)}
                  {!view.youAreHer && checked && " ✓"}
                </span>
              </button>
            );
          })}
          {game && (
            <button
              type="button"
              className={d.end}
              aria-disabled={busy}
              onClick={() => {
                if (!busy) void actions.seek("end");
              }}
            >
              {view.youAreHer && hidden ? "Come out" : "End hide-and-seek"}
            </button>
          )}
        </div>
        {busy && (
          <p className={d.feedback} role="status">
            Sharing…
          </p>
        )}
        {actions.hideSeekError && (
          <p className={d.seekError} role="alert">
            {actions.hideSeekError}
          </p>
        )}
      </div>
    </details>
  );
}
