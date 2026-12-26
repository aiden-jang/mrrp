import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { myToken } from "./api.js";
import { GiftChoice } from "./KeptGifts.js";
import { ClockworkButton } from "./MusicBox.js";
import { AlbumDialog } from "./PhotoAlbum.js";
import { Icon } from "./RoomMarks.js";
import { usePianoPlayback } from "./usePianoPlayback.js";
import type { MemoryCommand, MemoryHint, OpenMemory, RoomView } from "./types.js";
import s from "./App.module.css";
import k from "./KeptGifts.module.css";
import r from "./RoomMemories.module.css";

type Props = {
  id: string;
  view: RoomView;
  save: (command: MemoryCommand) => Promise<boolean>;
  pending: boolean;
};

async function read<T>(id: string, ref?: string): Promise<T | null> {
  const query = new URLSearchParams({ me: myToken(id) });
  if (ref) query.set("ref", ref);
  const response = await fetch(`/api/room/${id}/look-back?${query}`, { signal: AbortSignal.timeout(10_000) });
  if ([403, 404, 410].includes(response.status)) return null;
  if (!response.ok) throw new Error("Couldn’t open that keepsake.");
  return response.json() as Promise<T | null>;
}

function Tune({ duet }: { duet: NonNullable<RoomView["duet"]> }) {
  const playback = usePianoPlayback();
  return (
    <div className={r.tune}>
      <ClockworkButton
        kept
        playback={playback}
        partnerStarts={duet.first === "them"}
        onClick={() => playback.wind(duet)}
      />
      <span role="status">{playback.winding ? "Playing your duet." : "Wind up the music box"}</span>
    </div>
  );
}

function label(hint: MemoryHint, tz: string) {
  if (!hint.at) return "The duet you kept";
  const date = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: tz,
  });
  const name = { drawing: "A drawing", photo: "A photo", gift: "A kept gift", duet: "Your duet" }[hint.kind];
  return (
    <>
      {name} · <time dateTime={new Date(hint.at).toISOString()}>{date.format(hint.at)}</time>
    </>
  );
}

export function RememberThis(props: Props) {
  const { id, view } = props;
  const [hint, setHint] = useState<MemoryHint | null>(null);
  const [opened, setOpened] = useState<OpenMemory | null>(null);
  const [state, setState] = useState<"busy" | "failed" | "ready">("ready");
  const trigger = useRef<HTMLButtonElement>(null);
  const generation = useRef(0);
  useEffect(() => {
    const request = ++generation.current;
    void read<MemoryHint>(id)
      .then((item) => {
        if (generation.current === request) setHint(item);
      })
      .catch(() => {
        // The ordinary album and gift controls remain available when the optional suggestion fails.
      });
    return () => {
      generation.current += 1;
    };
  }, [id]);

  if (!hint) return null;
  const close = () => {
    setOpened(null);
    trigger.current?.focus();
  };
  const open = async () => {
    if (state === "busy") return;
    const request = ++generation.current;
    setState("busy");
    try {
      const result = await read<OpenMemory>(id, hint.ref);
      if (generation.current !== request) return;
      if (!result) setHint(null);
      else setOpened(result);
      setState("ready");
    } catch {
      if (generation.current === request) setState("failed");
    }
  };
  const icon = hint.kind === "gift" ? "things" : hint.kind === "duet" ? "book" : "picture";
  return (
    <section className={r.memory} aria-label="Remember this?">
      <div className={r.prompt}>
        <Icon id={icon} size={20} />
        <div>
          <strong>Remember this?</strong>
          <br />
          {label(hint, view.clock.tz)}
        </div>
        <button
          type="button"
          className={s.btn}
          aria-disabled={state === "busy"}
          ref={trigger}
          onClick={opened ? close : () => void open()}
        >
          {opened ? "Close" : state === "busy" ? "Opening…" : "Take a look"}
        </button>
      </div>
      {state === "failed" && (
        <p className={s.fieldError} role="alert">
          Couldn’t open that keepsake. Try again.
        </p>
      )}
      {opened?.kind === "album" &&
        createPortal(
          <AlbumDialog {...props} initial={opened.item} onOpenChange={close} />,
          document.querySelector("main") ?? document.body,
        )}
      {opened?.kind === "gift" && (
        <ol className={k.list}>
          <GiftChoice {...props} item={opened.item} />
        </ol>
      )}
      {opened?.kind === "duet" && <Tune duet={opened.item} />}
    </section>
  );
}
