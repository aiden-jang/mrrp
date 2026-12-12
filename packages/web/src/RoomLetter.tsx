import { Pixel } from "./Pixels.js";
import { ReplyDrawing } from "./ReplyDrawing.js";
import d from "./RoomSides.module.css";

export function LetterFrom({ from, when }: { from: string; when?: string }) {
  return (
    <span className={d.from}>
      <Pixel kind="letter" size={28} />
      <strong>From {from}</strong>
      {when && <small>{when}</small>}
    </span>
  );
}

export function RoomLetter({
  from,
  when,
  text,
  drawing,
}: {
  from: string;
  when?: string;
  text: string;
  drawing?: string;
}) {
  return (
    <div className={d.letter}>
      <LetterFrom from={from} when={when} />
      {text && <p>{text}</p>}
      <ReplyDrawing cells={drawing} />
    </div>
  );
}
