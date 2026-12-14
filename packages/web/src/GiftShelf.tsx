import { useEffect, useId, useRef, useState } from "react";
import { GiftMark } from "./GiftMark.js";
import { GIFTS, type Gift, type GiftKeepsake } from "./types.js";
import k from "./RoomKeeps.module.css";

function Ledge({ gift, night }: { gift: Gift; night: boolean }) {
  return (
    <svg viewBox="0 0 36 44" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#38200f38" d="M2 35h34v5h-4v4h-4v-4H10v4H6v-4H2z" />
      <path fill="#49311f" d="M0 33h36v5h-5v5h-4v-2h-2v-3H11v3H9v2H5v-5H0z" />
      <path fill="#986844" d="M1 34h34v3H1zM6 38h4v2H8v2H6zm20 0h4v4h-2v-2h-2z" />
      <path fill={night ? "#bb8659" : "#e5b679"} d="M1 34h34v1H1zM7 36h5v1H7zm17 0h3v1h-3z" />
      <path fill="#634530" d="M4 30h28v3H4zM6 29h24v1H6z" />
      <path fill="#cd8d4b" d="M5 31h26v1H5z" />
      <path fill="#f5cc82" d="M15 31h6v2h-6z" />
      <path fill="#715238" d="M16 3h4v1h1v3h-6V4h1z" />
      <path fill="#f9d075" d="M16 4h4v2h-4z" />
      <path fill={night ? "#97a49d" : "#70665b"} d="M6 29V16h1v-4h2v-2h2V8h3V7h8v1h3v2h2v2h2v4h1v13z" />
      <path fill={night ? "#c5bbb0" : "#dde4cd"} d="M7 29V16h1v-4h2v-2h2V9h3V8h6v1h3v1h2v2h2v4h1v13z" />
      <path fill={night ? "#e6d5b1" : "#fff2d0"} d="M9 29V16h1v-3h2v-2h3v-1h7v1h2v2h2v3h1v13z" />
      <path fill="#b48a5b" d="M12 28h12v1H12z" />
      <g key={gift} className={k.keepsake} transform="translate(8 10)">
        <GiftMark gift={gift} size={20} />
      </g>
      <path fill="#fffdf1" d="M9 14h2v-2h2v2h-2v3H9zM8 18h1v4H8zm19 5h1v4h-1z" />
      <path
        className={k.spark}
        fill="#fffae1"
        d="M30 2h1v2h2v1h-2v2h-1V5h-2V4h2zM3 10h1v1h1v1H4v1H3v-1H2v-1h1z"
      />
    </svg>
  );
}

export function GiftShelf({ item, night, zone }: { item: GiftKeepsake; night: boolean; zone: string }) {
  const [open, setOpen] = useState(false);
  const note = useId();
  const area = useRef<HTMLDivElement>(null);
  const ledge = useRef<HTMLButtonElement>(null);
  const name = GIFTS.find((g) => g.id === item.gift)!.name;
  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!area.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        if (area.current?.contains(document.activeElement)) ledge.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div
      ref={area}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        className={k.ledge}
        ref={ledge}
        aria-label={`${name} on the shelf. ${open ? "Hide" : "Read"} ${item.text ? "note" : "date"}`}
        aria-expanded={open}
        aria-controls={note}
        onClick={() => setOpen(!open)}
      >
        <Ledge gift={item.gift} night={night} />
      </button>
      <div id={note} tabIndex={0} role="status" className={k.note} hidden={!open}>
        {open && (
          <>
            <time dateTime={new Date(item.at).toISOString()}>
              Kept{" "}
              {new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: zone }).format(item.at)}
            </time>
            {item.text && <span dir="auto">{item.text}</span>}
          </>
        )}
      </div>
    </div>
  );
}
