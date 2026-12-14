import { useEffect, useId, useRef } from "react";
import { roomFromPath } from "./api.js";
import { useKeepsakes } from "./useKeepsakes.js";
import { GIFTS, type MemoryCommand, type RoomView } from "./types.js";
import { GiftMark } from "./GiftMark.js";
import { Icon } from "./RoomMarks.js";
import d from "./RoomSides.module.css";
import s from "./App.module.css";
import k from "./KeptGifts.module.css";

export function KeptGifts({
  view,
  save,
  pending,
}: {
  view: RoomView;
  save: (command: MemoryCommand) => Promise<boolean>;
  pending: boolean;
}) {
  const saved = useKeepsakes(roomFromPath(), view.keptGift?.at);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);
  const panelId = useId();
  useEffect(() => {
    if (saved.open) panel.current?.focus();
    else if (wasOpen.current) trigger.current?.focus();
    wasOpen.current = saved.open;
  }, [saved.open]);
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: view.clock.tz });
  return (
    <>
      <button
        ref={trigger}
        className={d.tool}
        aria-expanded={saved.open}
        aria-controls={panelId}
        onClick={saved.open ? saved.close : saved.show}
      >
        <Icon id="things" size={19} />
        <span>Kept gifts</span>
        <Icon id={saved.open ? "down" : "chevron"} size={15} />
      </button>
      {saved.open && (
        <section
          ref={panel}
          id={panelId}
          className={k.panel}
          role="region"
          aria-label="Kept gifts"
          tabIndex={-1}
        >
          <div className={k.heading}>
            <h2>Kept gifts</h2>
            <button
              type="button"
              className={s.arrivalClose}
              onClick={saved.close}
              aria-label="Close kept gifts"
            >
              ×
            </button>
          </div>
          {saved.loading && (
            <p className={s.small} role="status">
              Opening kept gifts…
            </p>
          )}
          {saved.error && (
            <div>
              <p className={s.fieldError} role="alert">
                {saved.error}
              </p>
              <button className={s.btn} onClick={saved.retry}>
                Try again
              </button>
            </div>
          )}
          {saved.page && (
            <>
              {saved.page.items.length ? (
                <>
                  <p className={s.small}>
                    Choose a gift to display above the door. Tap the shelf to see the date and any note.
                  </p>
                  <ol className={k.list} aria-label="Choose a kept gift for the shelf">
                    {saved.page.items.map((item) => {
                      const name = GIFTS.find((g) => g.id === item.gift)!.name;
                      const words = item.text ? `${panelId}-words-${item.id}-${item.at}` : undefined;
                      const selected = view.displayGift?.id === item.id && view.displayGift.at === item.at;
                      return (
                        <li key={item.id + ":" + item.at}>
                          <button
                            type="button"
                            className={k.choice}
                            aria-label={`Display ${name} kept ${date.format(item.at)} on the shelf`}
                            aria-describedby={words}
                            aria-pressed={selected}
                            aria-disabled={pending || selected}
                            onClick={() => {
                              if (!pending && !selected)
                                void save({ kind: "display", id: item.id, at: item.at });
                            }}
                          >
                            <GiftMark gift={item.gift} />
                            <span>{name}</span>
                            {selected && (
                              <svg aria-hidden className={k.check} viewBox="0 0 16 16">
                                <path
                                  d="M3 8l3.5 3.5L13 5"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                />
                              </svg>
                            )}
                          </button>
                          <div>
                            <time className={k.date} dateTime={new Date(item.at).toISOString()}>
                              Kept {date.format(item.at)}
                            </time>
                            {item.text && (
                              <p id={words} dir="auto" className={k.words}>
                                {item.text}
                              </p>
                            )}
                            {selected && <strong className={k.displayed}>On the shelf</strong>}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </>
              ) : (
                <p className={s.small}>
                  {view.youAreHer
                    ? "Gifts he keeps will be here."
                    : "Gifts will be here after you keep them."}
                </p>
              )}
              {saved.page.items.length > 0 && (
                <button
                  className={`${s.btn} ${k.earlier}`}
                  aria-disabled={saved.loading || !saved.page.next}
                  onClick={saved.earlier}
                >
                  {saved.page.next ? "Earlier gifts" : "No earlier gifts"}
                </button>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}
