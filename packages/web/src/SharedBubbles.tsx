import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { PlayCommand, RoomPlay } from "./types.js";
import { play } from "./sound.js";
import s from "./App.module.css";
import d from "./SharedBubbles.module.css";

type BubbleGame = Extract<RoomPlay, { kind: "bubbles" }>;
type Player = NonNullable<BubbleGame["popped"][number]>;
const heights = [43, 26, 40, 23, 44];

function Mark({ who }: { who: Player }) {
  return (
    <svg viewBox="0 0 11 10" width="19" height="18" shapeRendering="crispEdges" aria-hidden>
      {who === "them" ? (
        <>
          <path
            fill="#923f51"
            d="M1 1h3v1h1v1h1V2h1V1h3v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V2h1z"
          />
          <path fill="#ed92a2" d="M1 2h3v1h1v1h1V3h1V2h3v3H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1z" />
          <path fill="#ffe2d6" d="M2 3h2v1H2z" />
        </>
      ) : (
        <>
          <path fill="#365c40" d="M10 0h1v4h-1v2H9v1H8v1H6v1H2v1H0V9h1V8h1V5h1V4h1V3h1V2h2V1h3Z" />
          <path fill="#9fcc80" d="M10 1v3H9v2H8v1H6v1H3V5h1V4h1V3h2V2h3Z" />
          <path fill="#507b4b" d="M3 7h1V6h1V5h1V4h2v1H7v1H6v1H5v1H3z" />
        </>
      )}
    </svg>
  );
}

function Orb() {
  return (
    <svg className={d.orb} viewBox="0 0 13 13" shapeRendering="crispEdges" aria-hidden>
      <path fill="#526a7777" d="M4 0h5v1h2v1h1v2h1v5h-1v2h-1v1H9v1H4v-1H2v-1H1V9H0V4h1V2h1V1h2z" />
      <path fill="#d2f9ff" d="M4 1h5v1h2v2h1v5h-1v2H9v1H4v-1H2V9H1V4h1V2h2z" />
      <path fill="#9cd8e8" d="M4 2h5v1h1v1h1v5h-1v1H9v1H4v-1H3V9H2V4h1V3h1z" />
      <path fill="#eefaff" opacity=".56" d="M4 3h5v1h1v4H9v1H4V8H3V4h1z" />
      <path fill="#fffef1" d="M4 2h3v1H5v1H4v2H2V4h1V3h1zM8 3h1v1H8z" />
      <path fill="#f2bfc9" d="M6 10h3V9h1V7h1v2h-1v1H9v1H6z" />
      <path fill="#fffdf3" d="M8 9h1v1H8zM9 8h1v1H9z" />
    </svg>
  );
}

export function SharedBubbles({
  game,
  partner,
  pending,
  send,
  controls,
}: {
  game: BubbleGame;
  partner: string;
  pending: boolean;
  send: (command: PlayCommand) => void;
  controls: HTMLElement | null;
}) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const replay = useRef<HTMLButtonElement>(null);
  const restarting = useRef(false);
  const previous = useRef(game);
  const mine = game.popped.filter((owner) => owner === "you").length;
  const theirs = game.popped.filter((owner) => owner === "them").length;
  const left = game.popped.length - mine - theirs;
  const complete = left === 0;
  const inactive = pending || game.remainingMs <= 0;

  useEffect(() => {
    const last = previous.current;
    previous.current = game;
    if (last.id !== game.id) {
      if (restarting.current && document.activeElement === document.body) {
        buttons.current[game.popped.indexOf(null)]?.focus({ preventScroll: true });
      }
      restarting.current = false;
      return;
    }
    // Only confirmed, newly claimed bubbles earn a sound, including the other seat's pops.
    if (!game.popped.some((owner, i) => owner && last.popped[i] === null)) return;
    if (!document.hidden) play(complete ? "purr" : "brush");
    const focused = buttons.current.findIndex((button) => button === document.activeElement);
    if (focused < 0 || !game.popped[focused]) return;
    const next = game.popped.indexOf(null, focused + 1);
    const target = complete ? replay.current : buttons.current[next < 0 ? game.popped.indexOf(null) : next];
    target?.focus({ preventScroll: true });
  }, [game, complete]);

  return (
    <>
      <div className={d.field} role="group" aria-label="Shared bubbles" aria-busy={pending}>
        {game.popped.map((owner, index) => (
          <button
            type="button"
            key={index}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            className={d.target}
            aria-label={
              owner
                ? `Bubble ${index + 1}, popped by ${owner === "you" ? "you" : partner}`
                : `Pop bubble ${index + 1}`
            }
            aria-disabled={!!owner || inactive}
            tabIndex={owner ? -1 : 0}
            style={{ left: 14 + 18 * index + "%", top: heights[index] + "%" }}
            onClick={() => {
              if (!owner && !inactive) send({ kind: "pop", index, round: game.id });
            }}
          >
            {owner ? (
              <span className={d.pop}>
                <Mark who={owner} />
              </span>
            ) : (
              <Orb />
            )}
          </button>
        ))}
        {complete && (
          <div className={d.reward} aria-hidden>
            {game.popped.map((_, i) => (
              <span
                key={i}
                style={{
                  left: 34 + 8 * i + "%",
                  top: 61 + Math.abs(i - 2) * 4 + "%",
                  animationDelay: i * 0.09 + "s",
                }}
              >
                <Mark who="them" />
              </span>
            ))}
          </div>
        )}
      </div>
      {controls &&
        createPortal(
          <div className={d.controls}>
            <div className={d.status} role="status" aria-atomic="true">
              <p>
                {complete
                  ? mine && theirs
                    ? "All five together!"
                    : "All five popped!"
                  : left === game.popped.length
                    ? "Tap a bubble to pop it."
                    : `${left} left to pop.`}
              </p>
              <div className={d.score}>
                <span>
                  <Mark who="you" />
                  You <b>{mine}</b>
                </span>
                <span>
                  <Mark who="them" />
                  <bdi>{partner}</bdi> <b>{theirs}</b>
                </span>
              </div>
            </div>
            {complete && (
              <button
                type="button"
                className={`${s.btn} ${s.btnGo}`}
                ref={replay}
                aria-disabled={inactive}
                onClick={() => {
                  if (inactive) return;
                  restarting.current = true;
                  send({ kind: "start", game: "bubbles", round: game.id });
                }}
              >
                Play again
              </button>
            )}
          </div>,
          controls,
        )}
    </>
  );
}
