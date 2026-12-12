import { useRef, useSyncExternalStore } from "react";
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

const narrow = typeof matchMedia === "function" ? matchMedia("(max-width: 900px)") : null;

function onLayoutChange(update: () => void) {
  narrow?.addEventListener("change", update);
  return () => narrow?.removeEventListener("change", update);
}

export function useNarrowRoom() {
  return useSyncExternalStore(onLayoutChange, () => narrow?.matches ?? false);
}

export function SceneCaption({ view, scene, editing }: { view: RoomView; scene: Scene; editing: boolean }) {
  return (
    <div className={s.sceneCaption}>
      <p className={s.doing}>{roomCaption(view, scene, view.cat.name, editing)}</p>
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
}: {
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
  const iAmHim = view.you !== null && !view.youAreHer;
  const seated = iAmHim || view.youAreHer;
  const { imageStatus } = postcard;
  const imagePending = imageStatus === "saving" || imageStatus === "sharing";
  const herDay = iAmHim ? dayApart(view.clock) : null;
  const moon = isNightChrome(scene.sun) ? moonLine(new Date(), view.cat.name, view.youAreHer) : null;
  return (
    <div className={s.annotations}>
      <div className={s.detailsRow}>
        {roomProps && (
          <RoomThings
            items={roomProps.props}
            view={view}
            scene={scene}
            onPoke={roomProps.poke}
            onHighlight={roomProps.highlight}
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
      </div>
      <PostcardPreview postcard={postcard} onClose={() => postcardTrigger.current?.focus()} />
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
      {nudge === 0 && seated && !view.waitingForThem && !view.hideSeek && (
        <p className={s.sceneHint}>
          {iAmHim ? `Hold on ${view.cat.name} to pet her.` : "Tell him how you are."}
        </p>
      )}
    </div>
  );
}
