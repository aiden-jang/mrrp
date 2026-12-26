import { useRef, useSyncExternalStore, useState, useLayoutEffect, type ReactNode } from "react";
import { Around, Keepsakes } from "./RoomExtras.js";
import type { useRoomHistory } from "./useRoomHistory.js";
import type { useRoomActions } from "./useRoomActions.js";
import { Pixel } from "./Pixels.js";
import group from "./RoomExtras.module.css";
import s from "./App.module.css";
import { dayApart, type Scene } from "./hours.js";
import { moonLine } from "./moon.js";
import { PostcardPreview } from "./PostcardPreview.js";
import { homingLine, milestoneLine, personalityLine } from "./remembers.js";
import { RoomThings } from "./RoomControls.js";
import { roomCaption } from "./roomCopy.js";
import { Clock, Icon } from "./RoomMarks.js";
import { isNightChrome } from "./roomTheme.js";
import type { RoomView } from "./types.js";
import type { useRoomSharing } from "./useRoomSharing.js";

const narrow = typeof matchMedia === "function" ? matchMedia("(max-width: 1023px)") : null;

function onLayoutChange(update: () => void) {
  narrow?.addEventListener("change", update);
  return () => narrow?.removeEventListener("change", update);
}

export function useRoomShelf(inRoom: boolean) {
  const mobileTools = useRef<HTMLDivElement>(null);
  const desktopTools = useRef<HTMLDivElement>(null);
  const narrow = useNarrowRoom();
  const [shelf] = useState(() => document.createElement("div"));
  useLayoutEffect(() => {
    const host = (narrow ? mobileTools : desktopTools).current;
    if (!host || shelf.parentNode === host) return;
    // A single portal keeps editors mounted and in keyboard order across breakpoints.
    const focus = document.activeElement;
    if (shelf.isConnected && "moveBefore" in host && typeof host.moveBefore === "function")
      host.moveBefore(shelf, null);
    else {
      host.appendChild(shelf);
      if (focus instanceof HTMLElement && shelf.contains(focus)) focus.focus({ preventScroll: true });
    }
  }, [inRoom, narrow, shelf]);
  return { shelf, mobileTools, desktopTools };
}

function useNarrowRoom() {
  return useSyncExternalStore(onLayoutChange, () => narrow?.matches ?? false);
}

export function SceneCaption({
  view,
  scene,
  editing,
  writing,
}: {
  view: RoomView;
  scene: Scene;
  editing: boolean;
  writing: boolean;
}) {
  return (
    <div className={s.sceneCaption}>
      <p className={s.doing}>
        {writing ? "A quiet spot to write." : roomCaption(view, scene, view.cat.name, editing)}
      </p>
      <Clock scene={scene} />
    </div>
  );
}

export function RoomAnnotations({
  view,
  scene,
  postcard,
  nudge,
  awayNote,
  roomProps,
  play,
  actions,
  history,
  hidden,
}: {
  play: ReactNode;
  actions: ReturnType<typeof useRoomActions>;
  history: ReturnType<typeof useRoomHistory>;
  hidden: boolean;
  view: RoomView;
  scene: Scene;
  postcard: ReturnType<typeof useRoomSharing>;
  nudge: number;
  awayNote: string | null;
  roomProps: {
    props: { key: string; label: string }[];
    poke: (key: string) => void;
    highlight: (key: string | null) => void;
  } | null;
}) {
  const postcardTrigger = useRef<HTMLButtonElement>(null);
  const [keepsOpen, setKeepsOpen] = useState(false);
  const iAmHim = view.you !== null && !view.youAreHer;
  const seated = iAmHim || view.youAreHer;
  const together = seated && !view.waitingForThem;
  const drawingStatus = actions.windowDrawingPending
    ? "Saving…"
    : actions.windowDrawingError
      ? "Not saved"
      : actions.windowDraft.length
        ? actions.windowDraft.length + " unsaved"
        : actions.drawing
          ? "Drawing"
          : "";
  const { imageStatus } = postcard;
  const imagePending = imageStatus === "saving" || imageStatus === "sharing";
  const herDay = iAmHim ? dayApart(view.clock) : null;
  const moon = isNightChrome(scene.sun) ? moonLine(new Date(), view.cat.name, view.youAreHer) : null;
  return (
    <div className={s.annotations} hidden={hidden}>
      <div className={s.detailsRow}>
        {play && (
          <details className={group.group}>
            <summary>
              <Pixel kind="yarn" size={26} />
              Play together
            </summary>
            <div className={group.content}>
              {play}
              {view.youAreHer && (
                <button
                  type="button"
                  id="hide-trigger"
                  className={group.hide}
                  onClick={() => {
                    const panel = document.getElementById("seek-controls");
                    if (panel instanceof HTMLDetailsElement) {
                      panel.open = true;
                      panel.querySelector("summary")?.focus();
                    }
                  }}
                >
                  <Pixel kind="peek" size={24} />
                  Hide-and-seek
                </button>
              )}
            </div>
          </details>
        )}
        <details className={group.group}>
          <summary>
            <Pixel kind="sit" size={26} />
            Around the room{drawingStatus && <small role="status">{drawingStatus}</small>}
          </summary>
          <div className={group.content}>
            {roomProps && (
              <RoomThings
                items={roomProps.props}
                view={view}
                scene={scene}
                onPoke={roomProps.poke}
                onHighlight={roomProps.highlight}
              />
            )}
            {together && <Around view={view} actions={actions} />}
          </div>
        </details>
        <details className={group.group} onToggle={(event) => setKeepsOpen(event.currentTarget.open)}>
          <summary>
            <Pixel kind="photo" size={26} />
            Keepsakes
          </summary>
          <div className={group.content}>
            {together && (
              <Keepsakes
                key={view.stitches?.pair}
                actions={actions}
                view={view}
                history={history}
                open={keepsOpen}
              />
            )}
            {postcard.captureRoom && (
              <button
                ref={postcardTrigger}
                className={s.postcardAction}
                onClick={() => void postcard.saveRoomImage()}
                disabled={imagePending}
              >
                <Icon id="picture" size={17} />
                {imageStatus === "saving" ? "Making postcard…" : "Make a postcard"}
              </button>
            )}
            <PostcardPreview postcard={postcard} onClose={() => postcardTrigger.current?.focus()} />
          </div>
        </details>
      </div>
      {seated && view.noticed >= 2 && (
        <p className={s.noticed}>Between you, you have noticed {view.noticed} things in here.</p>
      )}
      {seated &&
        [
          view.milestone && milestoneLine(view.milestone, view.cat.name, view.youAreHer),
          awayNote,
          moon,
          view.personality && personalityLine(view.personality, view.youAreHer, view.them),
          iAmHim && homingLine(view.expectAt, view.clock.homeHour, view.cat.name),
          herDay &&
            (herDay === "ahead"
              ? "it is already tomorrow where she is."
              : "it is still yesterday where she is."),
        ]
          .filter((line): line is string => !!line)
          .slice(0, 2)
          .map((line) => (
            <p key={line} className={s.remembers}>
              {line}
            </p>
          ))}
      {nudge === 0 && seated && !view.waitingForThem && !view.hideSeek && !view.play && (
        <p className={s.sceneHint}>
          {iAmHim
            ? `Hold on ${view.cat.name} to pet her.`
            : view.shelfDown
              ? "Gravity still works."
              : "The mug is within reach."}
        </p>
      )}
    </div>
  );
}
