import type { RefObject } from "react";
import s from "./App.module.css";
import { InviteLinkFallback } from "./InviteLinkFallback.js";
import { Pixel } from "./Pixels.js";
import { Icon } from "./RoomMarks.js";
import side from "./RoomSides.module.css";
import { RoomTool } from "./RoomTool.js";
import w from "./RoomWaiting.module.css";
import { TheyLeftNotice } from "./screens.js";
import type { RoomView } from "./types.js";
import type { useCatSetup } from "./useCatSetup.js";
import type { useRoomNotes } from "./useRoomNotes.js";
import type { useRoomSharing } from "./useRoomSharing.js";

const shareLabels = {
  sharing: "Opening sharing…",
  failed: "Try sharing again",
  shared: "Share sheet closed.",
  copied: "Link copied.",
};

export function RoomWaiting({
  view,
  cat,
  setupTrigger,
  notes,
  notesTrigger,
  shareResult,
  onShare,
}: {
  view: RoomView;
  cat: ReturnType<typeof useCatSetup>;
  setupTrigger: RefObject<HTMLButtonElement>;
  notes: ReturnType<typeof useRoomNotes>;
  notesTrigger: RefObject<HTMLButtonElement>;
  shareResult: ReturnType<typeof useRoomSharing>["shareResult"];
  onShare: () => void;
}) {
  const inviteLabel = view.theyLeft ? "Send the link to somebody else" : "Send her the link";
  return (
    <section className={w.waiting}>
      {view.theyLeft ? (
        <TheyLeftNotice name={view.theyLeft.name} until={view.theyLeft.until} />
      ) : (
        <>
          <Pixel kind="letter" size={48} />
          <h2 className={w.title}>Ready for company.</h2>
          <p className={w.intro}>
            Send the link to the person you made this for. They’ll decide when to come in as the cat.
          </p>
        </>
      )}
      <button
        className={`${w.share} ${s.btn} ${view.theyLeft ? "" : s.btnGo}`}
        onClick={onShare}
        disabled={shareResult === "sharing"}
      >
        <Icon id="send" size={18} />
        <span aria-live="polite">{shareResult ? shareLabels[shareResult] : inviteLabel}</span>
      </button>
      {shareResult === "failed" && <InviteLinkFallback />}
      <div className={side.tools}>
        {!cat.open && (
          <RoomTool
            ref={notesTrigger}
            icon="draw"
            disabled={notes.loading}
            onClick={() => void notes.start()}
          >
            {notes.loading ? "Opening her notes…" : "Write her notes"}
          </RoomTool>
        )}
        <RoomTool ref={setupTrigger} icon="settings" disabled={notes.loading} onClick={cat.start}>
          Change the cat and room
        </RoomTool>
      </div>
    </section>
  );
}
