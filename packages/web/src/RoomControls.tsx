import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import s from "./App.module.css";
import { Icon } from "./RoomMarks.js";
import { copyText } from "./clipboard.js";
import { isMuted, subscribeMuted, toggleMuted } from "./sound.js";
import type { Scene } from "./hours.js";
import { DEFAULT_DECOR, decorateScene } from "./roomDecor.js";
import tray from "./RoomThings.module.css";
import { ThingPicture } from "./ThingPicture.js";
import type { RoomView } from "./types.js";

const names: Record<string, string> = {
  window: "Window",
  frame: "Picture",
  shelf: "Shelf",
  door: "Door",
  plant: "Plant",
  bed: "Bed",
  box: "Box",
};

export function RoomThings({
  items,
  view,
  scene,
  onPoke,
  onHighlight,
}: {
  items: { key: string; label: string }[];
  view: RoomView;
  scene: Scene;
  onPoke: (key: string) => void;
  onHighlight: (key: string | null) => void;
}) {
  const [target, setTarget] = useState<{ key: string; tapped?: boolean } | null>(null);
  const hasBox = view.box || view.boxOut;
  const visible = items.filter(({ key }) => key !== "box" || hasBox);
  const room = decorateScene(scene, view.decor ?? DEFAULT_DECOR);
  useEffect(() => {
    if (!target) return;
    if (target.key === "box" && !hasBox) {
      setTarget(null);
      return;
    }
    onHighlight(target.key);
    const timeout = target.tapped ? setTimeout(() => setTarget(null), 1200) : undefined;
    return () => {
      clearTimeout(timeout);
      onHighlight(null);
    };
  }, [target, hasBox, onHighlight]);

  return (
    <details
      className={s.roomThings}
      onToggle={(event) => {
        if (!event.currentTarget.open) setTarget(null);
      }}
    >
      <summary id="room-things">
        <Icon id="things" size={16} />
        Things in the room
        <Icon id="down" size={14} />
      </summary>
      <nav className={tray.tray} aria-labelledby="room-things">
        <ul className={`${tray.list} ${hasBox ? tray.withBox : ""}`}>
          {visible.map(({ key, label }) => (
            <li key={key}>
              <button
                type="button"
                className={tray.thing}
                aria-label={label}
                data-highlighted={target?.key === key || undefined}
                onPointerEnter={(event) => {
                  if (event.pointerType !== "touch") setTarget({ key });
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType !== "touch") setTarget(null);
                }}
                onFocus={() => setTarget({ key })}
                onBlur={() => setTarget(null)}
                onClick={(event) => {
                  onPoke(key);
                  if (event.detail) setTarget({ key, tapped: true });
                }}
              >
                <ThingPicture item={key} view={view} scene={room} />
                {names[key] ?? label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}

export function SoundToggle() {
  const off = useSyncExternalStore(subscribeMuted, isMuted);
  return (
    <button
      type="button"
      onClick={toggleMuted}
      aria-pressed={off}
      aria-label={off ? "Turn sound on" : "Turn sound off"}
      className={s.soundToggle}
    >
      <SpeakerMark off={off} />
    </button>
  );
}

function SpeakerMark({ off }: { off: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="18"
      height="18"
      aria-hidden
      focusable="false"
      style={{ display: "block" }}
    >
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6.2h2.3L8.4 3.6v8.8L5.3 9.8H3z" fill="currentColor" stroke="currentColor" />
        {off ? (
          <path d="M11 6.2l3.2 3.6M14.2 6.2L11 9.8" />
        ) : (
          <>
            <path d="M10.8 6.1a2.6 2.6 0 0 1 0 3.8" />
            <path d="M12.7 4.4a5 5 0 0 1 0 7.2" />
          </>
        )}
      </g>
    </svg>
  );
}

export function RecoveryCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const codeField = useRef<HTMLInputElement>(null);
  const copyError = useRef<HTMLParagraphElement>(null);
  const copyErrorId = useId();
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    setFailed(false);
    if (await copyText(code)) {
      setCopied(true);
    } else {
      setFailed(true);
      codeField.current?.focus();
      codeField.current?.select();
      requestAnimationFrame(() => copyError.current?.scrollIntoView({ block: "nearest" }));
    }
  };
  return (
    <>
      <div className={s.codeRow}>
        <input
          ref={codeField}
          className={s.code}
          aria-label="Your recovery code"
          aria-describedby={failed ? copyErrorId : undefined}
          readOnly
          value={code}
          onFocus={(event) => event.currentTarget.select()}
        />
        <button
          type="button"
          className={`${s.btn} ${s.copyButton}`}
          onClick={() => void copy()}
          aria-label={copied ? "Recovery code copied" : "Copy the recovery code"}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {failed && (
        <p ref={copyError} id={copyErrorId} className={`${s.small} ${s.fieldError}`} role="alert">
          Couldn’t copy automatically. Your code is selected above; use your browser’s Copy command, or try
          again.
        </p>
      )}
    </>
  );
}

export function Select({
  id,
  value,
  onChange,
  children,
}: {
  id?: string;
  value: string | number;
  onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode;
}) {
  return (
    <span className={s.selectWrap}>
      <select id={id} className={s.select} value={value} onChange={onChange}>
        {children}
      </select>
      <svg className={s.selectCaret} viewBox="0 0 10 6" aria-hidden focusable="false">
        <path d="M1 1 L5 5 L9 1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}
