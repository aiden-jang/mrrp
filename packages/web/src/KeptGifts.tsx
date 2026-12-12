import { useEffect, useId, useRef } from "react";
import { roomFromPath } from "./api.js";
import { useKeepsakes } from "./useKeepsakes.js";
import { GIFTS, type RoomView } from "./types.js";
import { GiftMark } from "./GiftMark.js";
import { Icon } from "./RoomMarks.js";
import d from "./RoomSides.module.css";
import s from "./App.module.css";
import k from "./KeptGifts.module.css";

export function KeptGifts({ view }: { view: RoomView }) {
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
                <ol className={k.list}>
                  {saved.page.items.map((item) => (
                    <li key={item.id}>
                      <span className={k.stamp}>
                        <GiftMark gift={item.gift} />
                      </span>
                      <div>
                        <h3>{GIFTS.find((g) => g.id === item.gift)?.label}</h3>
                        {item.text && <p className={k.words}>{item.text}</p>}
                        <time className={k.date} dateTime={new Date(item.at).toISOString()}>
                          Kept {date.format(item.at)}
                        </time>
                      </div>
                    </li>
                  ))}
                </ol>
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
