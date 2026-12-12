import { useEffect, useRef } from "react";
import { keepsakeCaption, keepsakeDateLine, POSTCARD_STAMPS } from "./keepsake.js";
import { Pixel } from "./Pixels.js";
import type { useRoomSharing } from "./useRoomSharing.js";
import s from "./App.module.css";
import p from "./PostcardPreview.module.css";

export function PostcardPreview({
  postcard,
  onClose,
}: {
  postcard: ReturnType<typeof useRoomSharing>;
  onClose: () => void;
}) {
  const { imageStatus, postcardHref, postcardDetails: details, postcardStamp } = postcard;
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (details) panel.current?.focus();
  }, [details]);
  if (!postcardHref || !details || !postcardStamp) return null;
  const busy = imageStatus === "saving" || imageStatus === "sharing";
  const names = {
    innocent: details.youAreHer || /^(nap|peek)$/i.test(details.catName) ? "Portrait" : details.catName,
    flop: "Nap",
    peek: "Peek",
  };
  return (
    <section ref={panel} tabIndex={-1} className={p.preview} aria-label="Your postcard">
      <div className={p.heading}>
        <h2>A moment to keep</h2>
        <button
          type="button"
          aria-label="Close preview"
          disabled={busy}
          onClick={() => {
            postcard.closePostcard();
            onClose();
          }}
        >
          <svg
            viewBox="0 0 20 20"
            width="18"
            height="18"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 4l12 12 M4 16 16 4" />
          </svg>
        </button>
      </div>
      <div className={p.print} aria-busy={imageStatus === "saving"}>
        <img
          src={postcardHref}
          alt={`Your room postcard with the ${names[postcardStamp.id]} stamp. ${keepsakeCaption(details)} ${keepsakeDateLine(details)}.`}
        />
      </div>
      <div className={p.footer}>
        <div className={p.stamps} role="group" aria-label="Choose a stamp">
          {POSTCARD_STAMPS.map((stamp) => (
            <button
              key={stamp.id}
              type="button"
              title={names[stamp.id]}
              aria-label={`${names[stamp.id]} stamp`}
              aria-pressed={postcardStamp.id === stamp.id}
              aria-disabled={busy}
              onClick={() => void postcard.choosePostcardStamp(stamp)}
            >
              <span style={{ background: stamp.back }}>
                <Pixel kind={stamp.id} size={25} />
              </span>
            </button>
          ))}
        </div>
        <div className={p.actions}>
          <button
            type="button"
            className={`${s.btn} ${s.btnGo}`}
            disabled={busy || imageStatus === "saved"}
            onClick={postcard.savePostcard}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 20 20"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.8"
              strokeLinejoin="round"
              fill="none"
              aria-hidden="true"
            >
              <path d="M10 2v11 M5 8l5 5 5-5 M3 13v4h14v-4" />
            </svg>
            Save postcard
          </button>
          {postcard.canSharePostcard && (
            <button
              type="button"
              className={s.btn}
              disabled={busy}
              onClick={() => void postcard.sharePostcard()}
            >
              {imageStatus === "sharing" ? "Opening sharing…" : "Share postcard"}
            </button>
          )}
        </div>
      </div>
      {imageStatus === "saved" || imageStatus === "shared" ? (
        <p role="status" className={s.small}>
          {imageStatus === "saved" ? "Download started." : "Share sheet closed."}
        </p>
      ) : null}
    </section>
  );
}
