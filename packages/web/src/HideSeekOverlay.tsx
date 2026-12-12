import { HIDE_SPOTS, type RoomView } from "./types.js";
import type { useHideSeek } from "./useHideSeek.js";
import s from "./HideSeekOverlay.module.css";

const markers = {
  curtain: { x: 62, y: 12, heartX: 67, heartY: 14 },
  cushion: { x: 23, y: 64, heartX: 28, heartY: 57 },
  cabinet: { x: 34, y: 33, heartX: 36, heartY: 27 },
};

function Mark({ checked }: { checked: boolean }) {
  return (
    <svg className={s.mark} viewBox="-7 -13 14 16" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M-4 -12h8v1h1v1h1v7H5v1H4v1H2v1H1v1h-2V0h-1v-1h-2v-1h-1v-1h-1v-7h1v-1h1Z" fill="#513524" />
      <path d="M-4 -11h8v1h1v7H4v1H1v1h-2v-1h-3v-1h-1v-7h1Z" fill={checked ? "#dce8d1" : "currentColor"} />
      {checked ? (
        <path fill="#355338" d="M-3 -7h1v1h1v1h1v-1h1v-1h1v-1h1v2H2v1H1v1H0v1h-2v-1h-1Z" />
      ) : (
        <path fill="#60391d" d="M-2 -10h4v1h1v3H1v1h-2v-2h2v-2h-2v1h-2v-1h1ZM-1 -4h2v1h-2Z" />
      )}
    </svg>
  );
}

function Heart() {
  return (
    <svg className={s.heart} viewBox="-5 -3 18 14" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#8f3a35" d="M1 0h2v1h1V0h2v1h1v3H6v1H5v1H4v1H3V6H2V5H1V4H0V1h1Z" />
      <path fill="#ff8979" d="M1 1h2v1h1V1h2v3H5v1H4v1H3V5H2V4H1Z" />
      <path fill="#fff7db" d="M1 2h1v1H1ZM-4 3h1v1h1v1h-1v1h-1V5h-1V4h1ZM10 0h1v1h1v1h-1v1h-1V2H9V1h1Z" />
    </svg>
  );
}

export function HideSeekOverlay({
  view,
  actions,
}: {
  view: RoomView;
  actions: Pick<ReturnType<typeof useHideSeek>, "searchProp" | "hideSeekPending" | "seekFocus">;
}) {
  const game = view.hideSeek;
  if (!game || !view.seat || view.play) return null;
  const found = game.phase === "found";
  if (view.youAreHer && !found) return null;
  return (
    <div className={s.layer}>
      <div className={s.world}>
        {HIDE_SPOTS.map(({ id, place, prop }) => {
          if (found && id !== game.spot) return null;
          const checked = game.checked.includes(id);
          const disabled = found || checked || actions.hideSeekPending;
          const { x, y, heartX, heartY } = markers[id];
          return (
            <button
              type="button"
              key={id}
              className={s.spot}
              data-lit={actions.seekFocus === id || undefined}
              style={{ left: (found ? heartX : x) + "%", top: (found ? heartY : y) * 1.25 + "%" }}
              aria-label={found ? `Found ${place}` : `Search ${place}${checked ? " · checked" : ""}`}
              aria-disabled={disabled}
              tabIndex={found ? -1 : 0}
              onClick={() => {
                if (!disabled) actions.searchProp(prop);
              }}
            >
              {found ? <Heart /> : <Mark checked={checked} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
