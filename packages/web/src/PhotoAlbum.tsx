import { createPortal } from "react-dom";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fetchAlbum } from "./albumApi.js";
import { albumImage } from "./albumArt.js";
import { Icon } from "./RoomMarks.js";
import type { AlbumItem, AlbumPage, MemoryCommand, RoomView } from "./types.js";
import d from "./RoomActionDock.module.css";
import s from "./App.module.css";
import a from "./PhotoAlbum.module.css";

const titles = new Map([
  ["sit", "Looking at you"],
  ["flop", "All flopped out"],
  ["stretch", "Big stretch"],
  ["loaf", "A little loaf"],
  ["play", "Playtime"],
  ["peek", "Peekaboo"],
  ["stand", "On all fours"],
  ["pounce", "Mid-pounce"],
  ["walk", "On the move"],
  ["perk", "All ears"],
]);

function title(item: AlbumItem) {
  if (item.kind === "drawing") return item.mine ? "Your drawing" : "Their drawing";
  return titles.get(item.photo.pose) ?? "A moment together";
}

function Picture({ item }: { item: AlbumItem }) {
  const src = useMemo(() => albumImage(item), [item]);
  return <img src={src} alt="" draggable={false} />;
}

export function PhotoWall({ view, fresh, open }: { view: RoomView; fresh: string | null; open: () => void }) {
  const photo = view.picture;
  if (!fresh || photo?.id !== fresh || photo.kind !== "photo") return null;
  return (
    <div className={a.layer} key={photo.id}>
      <button
        type="button"
        className={a.print}
        data-raised={view.windowLight}
        aria-label={`Enlarge print of ${title(photo)}`}
        aria-haspopup="dialog"
        onClick={open}
      >
        <Picture item={photo} />
        <span>{title(photo)}</span>
      </button>
    </div>
  );
}

interface AlbumProps {
  id: string;
  view: RoomView;
  save: (command: MemoryCommand) => Promise<boolean>;
  pending: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function usePictures(id: string, revision: RoomView["albumRevision"]) {
  const [page, setPage] = useState<AlbumPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reveal, setReveal] = useState<string>();
  const cursor = useRef<string>();
  const generation = useRef(0);

  const load = useCallback(
    async (before?: string) => {
      const request = ++generation.current;
      cursor.current = before;
      setLoading(true);
      setFailed(false);
      try {
        const next = await fetchAlbum(id, before);
        if (generation.current === request) {
          setReveal(before ? next.items[0]?.id : undefined);
          setPage((current) =>
            before && current ? { items: [...current.items, ...next.items], next: next.next } : next,
          );
        }
      } catch {
        if (generation.current === request) setFailed(true);
      } finally {
        if (generation.current === request) setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    void load();
    return () => {
      generation.current += 1;
    };
  }, [load, revision]);

  return {
    page,
    loading,
    failed,
    reveal,
    more: () => load(page?.next ?? undefined),
    retry: () => load(cursor.current),
  };
}

export function AlbumDialog({
  id,
  view,
  save,
  pending,
  onOpenChange,
  initial,
}: Omit<AlbumProps, "open"> & { initial?: AlbumItem }) {
  const pane = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const album = usePictures(id, view.albumRevision);
  const earlier = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (album.reveal) earlier.current?.focus();
  }, [album.reveal]);
  const [choice, select] = useState(initial?.id);
  const [failed, setFailed] = useState<string>();
  const [saving, setSaving] = useState(false);
  const wall = view.picture;
  const page = album.page?.items ?? [];
  const items = initial && !page.some((item) => item.id === initial.id) ? [initial, ...page] : page;
  const pictures = wall && !items.some((item) => item.id === wall.id) ? [wall, ...items] : items;
  const picked = pictures.find((item) => item.id === choice) ?? wall ?? pictures[0];
  const hung = !!picked && picked.id === wall?.id;
  const date = useMemo(
    () =>
      new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: view.clock.tz,
      }),
    [view.clock.tz],
  );
  const close = () => onOpenChange(false);
  useLayoutEffect(() => {
    const dialog = pane.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const hang = async () => {
    if (!picked || hung || pending || saving) return;
    setSaving(true);
    setFailed(undefined);
    try {
      if (!(await save({ kind: "hang", id: picked.id }))) setFailed(picked.id);
    } catch {
      setFailed(picked.id);
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={pane}
      className={a.album}
      aria-labelledby={heading}
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className={a.sheet}>
        <div className={a.heading}>
          <h2 id={heading}>
            <Icon id="book" size={22} />
            Our album
          </h2>
          <button type="button" className={s.arrivalClose} aria-label="Close album" onClick={close}>
            ×
          </button>
        </div>
        {picked && (
          <>
            <div className={a.paper}>
              <Picture item={picked} />
            </div>
            <div className={a.tray} role="group" aria-label="Pictures in your album">
              {pictures.map((item, i) => {
                const label = `${title(item)} · ${date.format(item.at)}`;
                const current = wall?.id === item.id;
                return (
                  <button
                    key={item.id}
                    ref={item.id === album.reveal ? earlier : undefined}
                    type="button"
                    aria-label={`${i + 1}. ${label}${current ? " · On the wall" : ""}`}
                    title={label}
                    aria-pressed={picked.id === item.id}
                    onClick={() => {
                      select(item.id);
                      setFailed(undefined);
                    }}
                  >
                    <Picture item={item} />
                    {current && (
                      <span aria-hidden="true">
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path d="m2 6 3 3 5-6" stroke="currentColor" strokeWidth="2" />
                        </svg>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className={a.caption}>
              <div aria-live="polite">
                <strong>{title(picked)}</strong>
                <time dateTime={new Date(picked.at).toISOString()}>{date.format(picked.at)}</time>
                {hung && <span className={s.srOnly}>On the wall</span>}
              </div>
              <button
                type="button"
                className={hung ? s.btn : `${s.btn} ${s.btnGo}`}
                aria-disabled={hung || pending || saving}
                onClick={() => void hang()}
              >
                <Icon id="picture" />
                {hung ? "On the wall" : saving ? "Hanging…" : "Hang in frame"}
              </button>
            </div>
            {failed === picked.id && !hung && (
              <p className={s.fieldError} role="alert">
                Couldn’t hang that picture. Try again.
              </p>
            )}
          </>
        )}
        {!picked && album.page && !album.loading && !album.failed && (
          <p className={s.small}>Photos and drawings you hang in the room will appear here.</p>
        )}
        {album.loading && (
          <p role="status" className={s.small}>
            Loading pictures…
          </p>
        )}
        {album.failed ? (
          <div className={a.retry}>
            <p className={s.fieldError} role="alert">
              Couldn’t load the pictures.
            </p>
            <button type="button" className={s.btn} onClick={() => void album.retry()}>
              Try again
            </button>
          </div>
        ) : (
          album.page?.next && (
            <button
              className={d.affection}
              type="button"
              disabled={album.loading}
              onClick={() => void album.more()}
            >
              Earlier pictures <Icon id="down" size={14} />
            </button>
          )
        )}
      </div>
    </dialog>
  );
}

export function PhotoAlbum(props: AlbumProps) {
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className={d.affection}
        onClick={() => props.onOpenChange(true)}
      >
        <Icon id="book" size={19} />
        Open album
      </button>
      {props.open &&
        createPortal(
          <AlbumDialog key={props.id} {...props} />,
          document.querySelector("main") ?? document.body,
        )}
    </>
  );
}
