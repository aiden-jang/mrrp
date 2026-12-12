import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Pixel } from "./Pixels.js";
import { propBounds } from "./roomGeometry.js";
import { PROPS, PROP_LABELS } from "./roomTargets.js";
import type { RoomView } from "./types.js";
import app from "./App.module.css";
import s from "./TogetherOverlay.module.css";

export function Heart() {
  return (
    <svg viewBox="0 0 11 10" shapeRendering="crispEdges" width="16" aria-hidden="true">
      <path d="M1 1h4v1h1V1h4v1h1v4h-1v1H9v1H8v1H7v1H4V9H3V8H2V7H1V6H0V2h1z" fill="#82382c" />
      <path d="M2 2h2v1h3V2h2v1h1v2H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V3h1z" fill="#ed7e79" />
      <path fill="#ffe0bd" d="M2 3h2v1H2z" />
    </svg>
  );
}

function Spark({ x, y, rose = false }: { x: number; y: number; rose?: boolean }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <path fill="#ffa14d" opacity=".18" d="M-6-9H6V-6H9V6H6V9H-6V6H-9V-6H-6Z" />
      <path fill={rose ? "#ff927a" : "#ffb337"} opacity=".42" d="M-4-6H4V-4H6V4H4V6H-4V4H-6V-4H-4Z" />
      <path
        fill={rose ? "#b75140" : "#a6652f"}
        d="M-1-5H1V-3H2V-2H3V-1H5V2H3V3H2V4H1V6H-1V4H-2V3H-3V2H-5V-1H-3V-2H-2V-3H-1Z"
      />
      <path
        fill={rose ? "#ffab89" : "#ffcd53"}
        d="M-1-5H1V-3H2V-2H3V-1H5V1H3V2H2V3H1V5H-1V3H-2V2H-3V1H-5V-1H-3V-2H-2V-3H-1Z"
      />
      <path fill="#fffde8" d="M-1-3H1V-1H3V1H1V3H-1V1H-3V-1H-1Z" />
    </g>
  );
}

function Reflection() {
  return (
    <g opacity={0.9}>
      <path fill="#ffa23b" opacity=".16" d="M54 19H105V37H101V42H94V46H56V44H51V39H54Z" />
      <path fill="#ffc055" opacity=".3" d="M57 23H78V34H57ZM81 23H102V34H81ZM60 38H97V40H60Z" />
      <path fill="#fff1a0" d="M61 34H72V35H61ZM85 34H97V35H85ZM57 37H102V38H57Z" />
      <g fill="#ffba53" opacity=".19">
        {Array.from({ length: 18 }, (_, i) => (
          <rect
            key={i}
            x={53 - Math.floor(i * 0.56)}
            y={49 + i}
            width={38 + Math.floor(i * 0.6)}
            height={1}
          />
        ))}
      </g>
      <path
        fill="#ffde8a"
        opacity=".28"
        d="M56 50H72V52H71V54H70V56H53V54H54V52H56ZM76 50H88V55H87V56H74V54H75V52H76ZM52 58H69V60H68V62H67V64H49V62H50V60H52ZM73 58H86V60H85V63H84V64H70V62H71V60H73Z"
      />
      <path
        fill="#ffeaa1"
        d="M55 50H61V51H55ZM73 58H80V59H73ZM46 62H48V63H46ZM53 67H59V68H53ZM66 65H68V66H66Z"
      />
      <path
        fill="#fff5ca"
        d="M59 25H60V26H59ZM72 23H73V24H72ZM84 31H85V32H84ZM98 26H99V27H98ZM63 31H64V32H63ZM74 30H75V31H74ZM87 24H88V25H87Z"
      />
    </g>
  );
}

interface Props {
  view: RoomView;
  onPoke?: (what: string) => void;
  onLight: () => void;
  lightPending?: boolean;
}

function marker(what: string, view: RoomView) {
  if (what === "floor") return { x: 50, y: 57, label: "the floor" };
  const prop = PROPS.find((p) => p.key === what);
  if (!prop || (what === "box" && !view.boxOut && !view.box)) return null;
  const b = propBounds(prop.key, prop.x, prop.y, prop.sp.w, prop.sp.h);
  return { x: b.x + b.w / 2, y: Math.max(12, b.y), label: PROP_LABELS[what] };
}

// A socket may stay quiet long after the last tap. A rerender must not restart the deadline.
function useLiveUntil(until: number) {
  const [expired, expire] = useState(0);
  useEffect(() => {
    if (!until) return;
    const timer = window.setTimeout(() => expire(until), Math.max(0, until - Date.now()));
    return () => window.clearTimeout(timer);
  }, [until]);
  return until !== expired && until > Date.now();
}

export function TogetherOverlay({ view, onPoke, onLight, lightPending }: Props) {
  const { pokedByThem: poke, reachedTogether: reach, lightsTogether, lightsRemainingMs } = view;
  const joined = !!reach && (!poke || reach.at >= poke.at);
  const event = joined ? reach : poke;
  // A matching tap has a shorter window than the resulting shared celebration.
  const deadline = event ? event.at + (joined ? 4000 : 3000) : 0;
  const active = useLiveUntil(deadline);
  const stopGlowing = useMemo(
    () => (lightsTogether ? Date.now() + (lightsRemainingMs ?? 60_000) : 0),
    [lightsTogether, lightsRemainingMs],
  );
  const together = useLiveUntil(stopGlowing);
  if (!view.seat || view.hideSeek) return null;
  const target = active && event && (joined || onPoke) ? marker(event.what, view) : null;
  const partner = view.them || "your partner";
  const message = target
    ? joined
      ? `Both of you reached for ${target.label}.`
      : `${view.them || "Your partner"} tapped ${target.label}. Join in.`
    : together
      ? `Your light glows beside ${partner}’s.`
      : view.windowLight
        ? `${view.them || "Your partner"} left a light in the window.`
        : "";

  return (
    <>
      <span className={app.srOnly} role="status">
        {message}
      </span>
      {(target || view.windowLight || together) && (
        <div className={s.layer}>
          {together && (
            <div className={s.crop} aria-hidden="true">
              <svg className={s.glow} viewBox="0 0 100 80" shapeRendering="crispEdges">
                <Reflection />
                <Spark x={67} y={27} rose />
                <Spark x={91} y={27} />
              </svg>
            </div>
          )}
          {target && event && (
            <div
              className={s.marker}
              key={event.at}
              style={{ "--target-x": target.x, "--target-y": target.y } as CSSProperties}
            >
              <span className={s.dot} aria-hidden="true" />
              {joined ? (
                <span className={s.together}>
                  <Heart />
                  Together
                </span>
              ) : (
                <button
                  type="button"
                  className={s.join}
                  aria-label={`Join in with ${partner} at ${target.label}`}
                  onClick={() => {
                    if (Date.now() < deadline) onPoke?.(event.what);
                  }}
                >
                  <Pixel kind="pet" size={19} />
                  Join in <bdi>{partner}</bdi>
                </button>
              )}
            </div>
          )}
          {view.windowLight && (
            <button
              type="button"
              className={s.reply}
              disabled={lightPending}
              aria-label={`Send a light back to ${partner}`}
              onClick={onLight}
            >
              <svg
                aria-hidden="true"
                viewBox="-10 -10 20 20"
                width="23"
                height="23"
                shapeRendering="crispEdges"
              >
                <Spark x={0} y={0} />
              </svg>
              {lightPending ? "Sending…" : "Send a light back"}
            </button>
          )}
        </div>
      )}
    </>
  );
}
