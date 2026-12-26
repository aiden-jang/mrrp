import { useEffect, useId, useState } from "react";
import { GiftShelf } from "./GiftShelf.js";
import { PlantCrown, maxFlowers } from "./PlantCrown.js";
import { roomScene } from "./hours.js";
import { isNightChrome } from "./roomTheme.js";
import { seasonFor } from "./season.js";
import { play } from "./sound.js";
import type { MemoryCommand, RoomView } from "./types.js";
import s from "./App.module.css";
import d from "./RoomActionDock.module.css";
import k from "./RoomKeeps.module.css";

interface Props {
  view: RoomView;
  save: (command: MemoryCommand) => Promise<boolean>;
  pending: boolean;
}

function paired(view: RoomView) {
  return view.seat && view.them && !view.hideSeek && !view.play;
}

async function water({ save, pending, view }: Props) {
  if (!pending && (view.garden?.flowers ?? 0) < maxFlowers && (await save({ kind: "water" })))
    play("twinkle");
}

export function WaterPlant(props: Props) {
  const { view, pending } = props;
  const count = view.garden?.flowers ?? 0;
  const [seen, setSeen] = useState(count);
  const hint = useId();
  const petal = useId();
  useEffect(() => {
    if (count === seen) return;
    const timer = window.setTimeout(() => setSeen(count), 5000);
    return () => window.clearTimeout(timer);
  }, [count, seen]);
  if (!paired(view)) return null;
  const full = count >= maxFlowers;
  const who = view.garden?.by === "you" ? "You" : view.them;
  return (
    <>
      <button
        type="button"
        className={`${d.affection} ${k.waterAction}`}
        aria-disabled={pending}
        aria-describedby={full ? petal : hint}
        onClick={() => {
          if (pending) return;
          if (full) window.dispatchEvent(new Event("mrrp:petal"));
          else void water(props);
        }}
      >
        <svg width="17" height="20" viewBox="0 0 11 13" shapeRendering="crispEdges" aria-hidden>
          <path fill="#44768b" d="M5 0h1v2h1v1h1v2h1v2h1v4H9v1H8v1H3v-1H2v-1H1V7h1V5h1V3h1V2h1z" />
          <path fill="#8cd5e4" d="M5 2h1v1h1v2h1v2h1v3H8v1H7v1H4v-1H3v-1H2V7h1V5h1V4h1z" />
          <path fill="#fff9d9" d="M4 6h1v1H4zM3 7h1v3H3z" />
        </svg>
        {full ? "Shake a petal loose" : "Water plant"}
      </button>
      {full && (
        <span className={s.srOnly} id={petal}>
          A petal falls just for you. All nine flowers stay open.
        </span>
      )}
      <p id={hint} role="status" className={count !== seen ? d.feedback : s.srOnly}>
        {count ? (
          <>
            <bdi>{who}</bdi> watered.{" "}
            {full
              ? "All nine flowers are open."
              : count === 1
                ? "The first flower opened."
                : `Now there are ${count} flowers.`}
          </>
        ) : (
          "Each time you water, a flower opens."
        )}
      </p>
    </>
  );
}

export function RoomKeeps(props: Props) {
  const { view, pending } = props;
  const count = view.garden?.flowers ?? 0;
  const [initial] = useState(count);
  if (!paired(view) || (!view.displayGift && !view.garden)) return null;
  const now = new Date();
  const scene = roomScene(view, view.catMood, now.getTime());
  return (
    <div className={k.layer}>
      {view.garden && (
        <>
          <PlantCrown
            flowers={count}
            scene={scene}
            season={seasonFor(now, view.clock.tz)}
            animate={count > initial}
          />
          {count < maxFlowers && (
            <button
              type="button"
              className={k.water}
              aria-label="Water the flowers"
              tabIndex={-1}
              aria-disabled={pending}
              onClick={() => void water(props)}
            />
          )}
        </>
      )}
      {view.displayGift && (
        <GiftShelf item={view.displayGift} night={isNightChrome(scene.sun)} zone={view.clock.tz} />
      )}
    </div>
  );
}
