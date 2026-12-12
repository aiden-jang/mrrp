import type { Scene } from "./hours.js";
import { brandFace } from "./iconMark.js";
import { isNightChrome } from "./roomTheme.js";
import s from "./RoomMarks.module.css";

const icons = {
  chevron: "m9 6 6 6-6 6",
  down: "m6 9 6 6 6-6",
  settings: "M4 7h9m4 0h3M4 17h3m4 0h9 M13 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  book: "M12 6.5c-3-2-6-2-10-1v13c4-1 7-1 10 1 3-2 6-2 10-1v-13c-4-1-7-1-10 1v13",
  draw: "M3 21l4.8-1 12-12a2.8 2.8 0 0 0-4-4l-12 12-1 5ZM14 6l4 4M13 20h8",
  picture: "M3 5h18v14H3z M3 15l4-4 4 4 3-3 7 6M14 9h.1",
  things: "m12 2 9 5-9 5-9-5 9-5Zm-9 5v10l9 5 9-5V7m-9 5v10",
  sun: "M7.5 12a4.5 4.5 0 1 0 9 0 4.5 4.5 0 0 0-9 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  moon: "M21 14a9 9 0 0 1-11-11 9.1 9.1 0 1 0 11 11Z",
  reply: "M9 6 3 12l6 6M3 12h11q6 0 6 6",
  send: "m3 10 18-7-7 18-3-8-8-3Zm8 3L21 3",
};
export function Icon({ id, size = 18 }: { id: keyof typeof icons; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[id]} />
    </svg>
  );
}

const face = `data:image/svg+xml,${encodeURIComponent(brandFace())}`;

export function Brand() {
  return (
    <span className={s.brand} translate="no">
      <img alt="" src={face} />
      mrrp
    </span>
  );
}

export function Clock({ scene }: { scene: Scene }) {
  const minute = Math.round(scene.hour * 60);
  const hour = Math.floor(minute / 60);
  const minutes = String(minute % 60).padStart(2, "0");
  const clock = `${String(hour).padStart(2, "0")}:${minutes}`;
  const label = `${hour % 12 || 12}:${minutes} ${hour < 12 ? "am" : "pm"}`;
  return (
    <time className={s.time} dateTime={clock} aria-label={`Room time, ${label}`}>
      <Icon id={isNightChrome(scene.sun) ? "moon" : "sun"} size={17} />
      {label}
    </time>
  );
}
