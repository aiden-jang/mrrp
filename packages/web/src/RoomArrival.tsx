import { useMemo, useState, type ReactNode } from "react";
import s from "./App.module.css";
import { brandFace } from "./iconMark.js";
import { Pixel } from "./Pixels.js";
import a from "./RoomArrival.module.css";
import { ArrivalDrawing, ArrivalMark } from "./RoomArrivalArt.js";
import { Icon } from "./RoomMarks.js";
import type { Arrival, LogAction, Visit } from "./types.js";
import { ACTIONS, CAT_ACTS, GIFTS, MOODS, TREATS } from "./types.js";

const face = `data:image/svg+xml,${encodeURIComponent(brandFace())}`;

export const FOUND_ANNOUNCEMENTS: Record<string, string> = {
  constellation: "the stars in the window have all come out.",
  roomTour: "a few corners of the room are showing off.",
  piano: "the floorboards are playing notes.",
  bubbles: "bubbles are drifting through the room.",
  aurora: "lights are moving across the window.",
  mrrp: "she is purring.",
  reached: "you both went for the same thing at the same time.",
  summon: "she has come over.",
  herName: "she knows her own name.",
  box: "a box has arrived. rather a lot of potential.",
  yarn: "there is yarn on the floor now.",
  treat: "she has found a treat.",
  catnip: "the catnip has arrived. plans may change.",
  music: "music is playing.",
  mouse: "a mouse just ran along the wall.",
  belly: "she has rolled all the way over.",
};

export function whenish(at: number): string {
  const mins = Math.round((Date.now() - at) / 60000);
  if (mins < 3) return "just now";
  if (mins < 60) return `${mins} minutes ago`;
  const sameDay = new Date(at).toDateString() === new Date().toDateString();
  const h = new Date(at).getHours();
  const part = h < 5 ? "in the night" : h < 12 ? "this morning" : h < 18 ? "this afternoon" : "this evening";
  if (sameDay) return part;
  const days = Math.floor((Date.now() - at) / 86400000);
  if (days <= 1) return `yesterday ${part.replace("this ", "")}`;
  return `${days} days ago`;
}

const pastTense = (a: LogAction) =>
  a === "leaveout"
    ? "left something out for you"
    : a === "boxout"
      ? "put a box out for you"
      : (ACTIONS.find((x) => x.id === a)?.past ?? CAT_ACTS.find((x) => x.id === a)?.past ?? "was here");

export const FOUND_AS_HER: Record<string, string> = {
  mrrp: "you are purring.",
  summon: "you came over.",
  herName: "you know your own name.",
  treat: "you have found a treat.",
  belly: "you rolled all the way over.",
};

const FOUND_NAMES_AS_HER: Record<string, string> = {
  mrrp: "what you do when he says your word",
  summon: "that you come when called",
  herName: "that you know your own name",
  belly: "the belly situation",
};

const FOUND_NAMES: Record<string, string> = {
  constellation: "the stars in the window",
  roomTour: "every corner of the room",
  piano: "the piano in the floorboards",
  bubbles: "the bubbles",
  aurora: "the lights over the window",
  mrrp: "what she does when you say her word",
  summon: "that she comes when called",
  herName: "that she knows her own name",
  box: "the box that turns up",
  yarn: "the yarn",
  treat: "where the treats are",
  catnip: "the catnip",
  music: "the music",
  mouse: "the mouse",
  belly: "the belly situation",
};

const FIRSTS: Record<string, string> = {
  snow: "it has snowed on this room, for the first time.",
  rain: "it has rained on this room, for the first time.",
  storm: "the first storm this room has been through.",
  held: "the first time he reached you while you were here to feel it.",
  settled: "the first time you settled against somebody who had sat down with you.",
};

function description(item: Exclude<Arrival, { kind: "line" }>, name: string, youAreHer: boolean) {
  switch (item.kind) {
    case "action":
      return `${name} ${pastTense(item.action)}.`;
    case "mood":
      return `${name} said she was ${MOODS.find((m) => m.id === item.mood)?.said ?? item.mood}.`;
    case "found": {
      if (!item.what) return `${name} found something in here you haven't seen yet.`;
      const found = (youAreHer ? FOUND_NAMES_AS_HER[item.what] : undefined) ?? FOUND_NAMES[item.what];
      return `${name} found ${found ?? "something in here"} too.`;
    }
    case "drawn":
      return `${name} put a drawing in the frame.`;
    case "undrawn":
      return `${name} took a photo. Your drawing is in the album.`;
    case "kept":
      return `${name} kept the ${GIFTS.find((g) => g.id === item.gift)?.name ?? "thing"} you left.`;
    case "first":
      return FIRSTS[item.what] ?? "Something happened here for the first time.";
    case "took":
      return `${name} ${TREATS.find((t) => t.id === item.treat)?.found ?? "found what you left out"}.`;
    case "brought":
      return `${name} left ${TREATS.find((t) => t.id === item.treat)?.label ?? "something"} out for you.`;
  }
}

function Letter({
  item,
  name,
  time,
}: {
  item: Extract<Arrival, { kind: "line" }>;
  name: string;
  time: ReactNode;
}) {
  const title = item.note
    ? "replied"
    : item.gift
      ? `left you ${GIFTS.find((g) => g.id === item.gift)?.label ?? "something"}`
      : item.text
        ? "left a message"
        : "left a drawing";
  return (
    <li className={a.letter}>
      <div className={a.letterTitle}>
        <Pixel kind={item.gift ? "gift" : "letter"} size={26} />
        <span>
          {name} {title}
        </span>
        {time}
      </div>
      {item.note && <blockquote className={a.quoted}>{item.note}</blockquote>}
      {item.text && <p className={a.answer}>{item.text}</p>}
      {item.drawing && <ArrivalDrawing cells={item.drawing} label={`${name}’s reply drawing`} />}
    </li>
  );
}

function roomTime(tz: string) {
  const clock = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" });
  const day = new Intl.DateTimeFormat("en-US", { timeZone: tz, dateStyle: "medium" });
  return (at: number) => {
    const date = day.format(at);
    return (
      <time dateTime={new Date(at).toISOString()}>
        {date !== day.format(Date.now()) && `${date} · `}
        {clock.format(at).toLowerCase()}
      </time>
    );
  };
}

export function ArrivalCard({
  name,
  viewer,
  tz,
  items,
  youAreHer,
}: {
  name: string;
  viewer: string;
  tz: string;
  items: Arrival[];
  youAreHer: boolean;
}) {
  const [closedAt, setClosedAt] = useState<number | null>(null);
  const [expandedAt, setExpandedAt] = useState<number | null>(null);
  const time = useMemo(() => roomTime(tz), [tz]);
  const latest = items[0];
  if (!latest) return null;
  const open = closedAt !== latest.at;
  const expanded = expandedAt === latest.at;
  return (
    <section className={a.shell} aria-label="While you were away">
      <div className={open ? a.recap : undefined}>
        <div className={a.top}>
          {open && (
            <div>
              <div className={a.greeting}>
                <img src={face} alt="" /> Welcome back, {viewer}
              </div>
              <h2>While you were away</h2>
            </div>
          )}
          <button
            type="button"
            className={open ? a.close : a.back}
            aria-label={open ? "Put away recap" : undefined}
            aria-expanded={open}
            onClick={() => {
              setClosedAt(open ? latest.at : null);
              setExpandedAt(null);
            }}
          >
            {open ? (
              <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                <path
                  d="M5 5l10 10M15 5L5 15"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <>
                <Pixel kind="letter" size={26} /> Reopen recap <Icon id="down" size={16} />
              </>
            )}
          </button>
        </div>
        {open && (
          <ul className={a.events}>
            {(expanded ? items : items.slice(0, 1)).map((item, index) => {
              const key = `${item.kind}-${item.at}-${index}`;
              if (item.kind === "line")
                return <Letter key={key} item={item} name={name} time={time(item.at)} />;
              return (
                <li key={key} className={a.row}>
                  {item.kind === "drawn" ? (
                    <ArrivalDrawing cells={item.cells} label={`${name}’s drawing`} />
                  ) : (
                    <ArrivalMark item={item} />
                  )}
                  <div>
                    <p>{description(item, name, youAreHer)}</p>
                    {time(item.at)}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {open && items.length > 1 && (
          <button
            type="button"
            className={a.earlier}
            aria-expanded={expanded}
            onClick={() => setExpandedAt(expanded ? null : latest.at)}
          >
            {expanded ? "Show just the latest" : `Earlier moments (${items.length - 1})`}
          </button>
        )}
      </div>
    </section>
  );
}

export function TheirRecent({
  subject,
  items,
}: {
  subject: ReactNode;
  items: Pick<Visit, "at" | "action">[];
}) {
  if (items.length === 0) return null;
  return (
    <ul className={s.recent}>
      {items.map((visit) => (
        <li key={`${visit.at}-${visit.action}`} className={s.recentItem}>
          {subject} {pastTense(visit.action)}, {whenish(visit.at)}.
        </li>
      ))}
    </ul>
  );
}
