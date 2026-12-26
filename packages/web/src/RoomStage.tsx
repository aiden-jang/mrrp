import { RoomKeeps } from "./RoomKeeps.js";
import { MusicBox } from "./MusicBox.js";
import { PhotoWall } from "./PhotoAlbum.js";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { HideSeekOverlay } from "./HideSeekOverlay.js";
import { Heart, TogetherOverlay } from "./TogetherOverlay.js";
import { SharedBubbles } from "./SharedBubbles.js";
import { SharedPiano } from "./SharedPiano.js";
import { useRoomPlay } from "./useRoomPlay.js";
import { Pixel } from "./Pixels.js";
import type { RoomView } from "./types.js";
import type { useRoomActions } from "./useRoomActions.js";
import s from "./App.module.css";
import p from "./RoomStage.module.css";

export interface RoomTargets {
  props: { key: string; label: string }[];
  poke: (key: string) => void;
  highlight: (key: string | null) => void;
  call: () => void;
}

function spokenName(name: string) {
  const end = name.at(-1);
  if (!end || !/[가-힣]/.test(end)) return name;
  return name + ((end.charCodeAt(0) - 0xac00) % 28 ? "아" : "야");
}

function PlayMark({ piano }: { piano: boolean }) {
  return (
    <svg aria-hidden="true" width="25" height="25" viewBox="0 0 18 18" shapeRendering="crispEdges">
      {piano ? (
        <g>
          <path fill="#513e36" d="M1 5h16v10H1zM2 3h14v2H2z" />
          <path fill="#c98756" d="M2 5h14v2H2z" />
          <path fill="#fff6d7" d="M2 8h14v6H2z" />
          <path fill="#513e36" d="M4 8h1v6H4zm3 0h1v6H7zm3 0h1v6h-1zm3 0h1v6h-1zM3 8h2v4H3zm9 0h2v4h-2z" />
          <path fill="#9bcbb3" d="M8 8h2v6H8z" />
          <path fill="#f0a176" d="M5 8h2v6H5z" />
        </g>
      ) : (
        (
          [
            [2, 6, 1, "#b1d1e2"],
            [10, 1, 0.75, "#f7bfac"],
            [12, 11, 0.48, "#9fc58d"],
          ] as const
        ).map(([x, y, scale, fill]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
            <path fill="#604631" d="M2 0h6v1h1v1h1v6H9v1H8v1H2V9H1V8H0V2h1V1h1z" />
            <path fill={fill} d="M2 1h6v1h1v6H8v1H2V8H1V2h1z" />
            <path fill="#ffffef" d="M2 3h1V2h2v1H4v1H3v1H2zM6 7h2v1H6z" />
          </g>
        ))
      )}
    </svg>
  );
}

export function RoomStage({
  id,
  view,
  stage,
  arriving,
  active,
  roomProps,
  actions,
  load,
  below,
  children,
}: {
  id: string;
  view: RoomView;
  stage: RefObject<HTMLDivElement>;
  arriving: boolean;
  active: boolean;
  roomProps: RoomTargets | null;
  actions: ReturnType<typeof useRoomActions>;
  load: () => Promise<void>;
  below: (launcher: ReactNode) => ReactNode;
  children: ReactNode;
}) {
  const game = active ? view.play : null;
  const { pending, send, error } = useRoomPlay(id, view.play, load);
  const [controls, setControls] = useState<HTMLDivElement | null>(null);
  const [called, setCalled] = useState(0);
  const board = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const restore = useRef<"piano" | "bubbles" | null>(null);
  const enabled = active && !game && !view.hideSeek;
  const name = view.cat.name;
  useEffect(() => {
    if (!called) return;
    const timeout = window.setTimeout(() => setCalled(0), 5500);
    return () => window.clearTimeout(timeout);
  }, [called]);
  useEffect(() => setCalled(0), [enabled, name, view.pokedByThem?.at, view.reachedTogether?.at]);
  useEffect(() => {
    if (error || !active) restore.current = null;
  }, [active, error]);
  const round = game?.id;
  useEffect(() => {
    if (!restore.current) return;
    if (round) {
      board.current?.querySelector<HTMLButtonElement>("button")?.focus();
    } else {
      if (strip.current) strip.current.closest("details")?.setAttribute("open", "");
      strip.current?.querySelector<HTMLButtonElement>(`button[data-start="${restore.current}"]`)?.focus();
    }
    restore.current = null;
  }, [round]);
  const props = { partner: view.them || "Your partner", controls, pending, send };
  return (
    <>
      <div ref={stage} className={`${s.stage} ${arriving ? s.stageArrival : ""}`}>
        {children}
        {active && view.hideSeek && <HideSeekOverlay view={view} actions={actions} />}
        {enabled && (
          <>
            <RoomKeeps view={view} save={actions.saveMemory} pending={actions.memoryPending} />
            <MusicBox duet={view.duet} />
            <PhotoWall view={view} fresh={actions.freshPhoto} open={actions.openAlbum} />
            <TogetherOverlay
              view={view}
              onPoke={(key) => (key === "floor" ? actions.sharePoke(key) : roomProps?.poke(key))}
              onLight={actions.touchWindowLight}
              lightPending={actions.lightPending}
            />
            {!!called && (
              <span className={p.speech} key={called} role="status" dir="auto">
                <Heart />
                <bdi>{spokenName(name)}!</bdi>
              </span>
            )}
          </>
        )}
        {view.play && (
          <div ref={board} className={p.board} hidden={!active}>
            {view.play.kind === "piano" ? (
              <SharedPiano
                {...props}
                paused={!active}
                game={view.play}
                duet={view.duet}
                save={actions.saveMemory}
                saving={actions.memoryPending}
              />
            ) : (
              active && <SharedBubbles {...props} game={view.play} />
            )}
          </div>
        )}
      </div>
      {active && !view.hideSeek && (game || error) && (
        <div className={p.strip}>
          {game && (
            <div className={p.playing}>
              <div ref={setControls} className={p.controls} />
              <button
                type="button"
                className={p.end}
                aria-disabled={pending || actions.memoryPending}
                onClick={() => {
                  if (pending || actions.memoryPending) return;
                  restore.current = game.kind;
                  void send({ kind: "end", round: game.id });
                }}
              >
                End game
              </button>
            </div>
          )}
          {error && (
            <p role="alert" className={p.error}>
              {error}
            </p>
          )}
        </div>
      )}
      {below(
        enabled ? (
          <div ref={strip} className={p.launch} role="group" aria-label="Play together">
            <button
              type="button"
              className={s.btn}
              disabled={!roomProps || pending || actions.hideSeekPending}
              onClick={() => {
                stage.current?.scrollIntoView?.({ block: "nearest" });
                roomProps?.call();
                setCalled((n) => n + 1);
              }}
            >
              <Pixel kind="innocent" size={25} />
              <span>
                {view.youAreHer ? (
                  "Call my name"
                ) : (
                  <>
                    Call <bdi>{name}</bdi>
                  </>
                )}
              </span>
            </button>
            {(["piano", "bubbles"] as const).map((kind) => (
              <button
                key={kind}
                className={s.btn}
                type="button"
                data-start={kind}
                aria-disabled={pending || actions.hideSeekPending}
                onClick={() => {
                  if (pending || actions.hideSeekPending) return;
                  restore.current = kind;
                  void send({ kind: "start", game: kind, round: null });
                }}
              >
                <PlayMark piano={kind === "piano"} />
                <span>{kind === "piano" ? "Piano duet" : "Bubble play"}</span>
              </button>
            ))}
          </div>
        ) : null,
      )}
    </>
  );
}
