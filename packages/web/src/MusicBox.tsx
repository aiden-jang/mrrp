import type { RoomView } from "./types.js";
import { usePianoPlayback } from "./usePianoPlayback.js";
import s from "./App.module.css";
import p from "./MusicBox.module.css";

function Note({ theirs }: { theirs: boolean }) {
  return (
    <svg className={p.note} viewBox="0 0 9 11" shapeRendering="crispEdges" aria-hidden>
      <path fill="#502f34" d="M3 0h4v1h2v5H7V5H6v4H5v1H4v1H1v-1H0V6h1V5h2z" />
      <path fill={theirs ? "#9ce9cf" : "#ffbe81"} d="M4 1h2v1h2v2H7V3H5v5H4v1H1V7h1V6h2z" />
      <path fill="#fff2be" d="M2 7h2v1H2z" />
    </svg>
  );
}

function Clockwork({ beat, kept, partnerStarts }: { beat: number; kept: boolean; partnerStarts: boolean }) {
  return (
    <svg className={p.art} viewBox="0 0 80 61" shapeRendering="crispEdges" aria-hidden>
      {/* Floor shadow and brass feet */}
      <path fill="#341f2740" d="M5 55h57v1h6v2h-8v2H7v-1H1v-3h4z" />
      <path fill="#4b2a2c" d="M8 51h10v6H9v-1H8zM48 51h10v5h-1v1h-9z" />
      <path fill="#cb8244" d="M10 54h6v2h-6zM50 54h6v2h-6z" />
      <path fill="#ffd67b" d="M11 54h3v2h-3zM51 54h3v2h-3z" />
      {/* Arched walnut lid */}
      <path fill="#4b2b2c" d="M6 33V7h2V4h3V2h6V1h32v1h6v2h3v3h2v26z" />
      <path fill="#bb6941" d="M8 31V8h2V5h4V4h4V3h30v1h5v1h3v3h2v23z" />
      <path fill="#f6ab5f" d="M9 12V8h2V6h4V5h4V3h29v2H21v1h-5v1h-4v2h-2v3z" />
      <path fill="#733d34" d="M10 31V9h3V7h5V6h30v1h5v2h3v22z" />
      <path fill="#edb465" d="M12 30V10h3V8h5V7h26v1h5v2h3v20z" />
      <path className={p.sky} d="M13 30V11h3V9h5V8h24v1h5v2h3v19z" />
      <path className={p.hills} d="M13 23h5v-2h6v-1h7v-2h8v2h6v2h8v8H13z" />
      <path fill="#ffdf8d" d="M21 10h2v2h-2v4h2v1h3v-1h1v2h-2v1h-5v-1h-2v-2h-1v-3h1v-2h3z" />
      <path fill="#fff9d0" d="M19 12h2v1h-2v3h-1v-3h1z" />
      <g className={p.stars} fill="#ffe8a5">
        <path d="M45 11h1v2h2v1h-2v2h-1v-2h-2v-1h2zM38 10h1v1h-1zM17 20h1v1h-1zM27 11h1v1h-1zM49 18h1v1h-1zM40 17h1v1h-1z" />
      </g>
      <path
        fill="#203d45"
        d="M13 30v-4h2v-2h2v-2h1v2h2v2h2v-2h2v-3h2v-2h1v2h2v3h2v2h9v-4h2v-3h2v3h2v4h2v-3h1v-2h1v2h2v3h1v4z"
      />
      <path fill="#8f5031" d="M6 25h5v6H6zM55 25h5v6h-5z" />
      <path fill="#ffdd76" d="M7 26h3v4H7zM56 26h3v4h-3z" />
      {/* Turntable */}
      <path fill="#492a2c" d="M5 29h56v3h2v3h2v6H1v-6h2v-3h2z" />
      <path fill="#e7904e" d="M7 31h52v2h2v3h2v3H3v-3h2v-3h2z" />
      <path fill="#79383c" d="M10 32h46v2h2v3H8v-3h2z" />
      <path fill="#aa5250" d="M12 33h42v3H12z" />
      <path fill="#513135" d="M21 30h24v1h3v3h-4v1H22v-1h-4v-3h3z" />
      <path fill="#c68942" d="M21 31h24v1h1v1H20v-1h1z" />
      <path fill="#ffe298" d="M23 30h20v2H23z" />
      {/* Painted porcelain cat */}
      <g className={p.figurine}>
        <path
          fill="#4f3031"
          d="M25 31v-4h2v-3h-2v-2h-1v-8h3v1h2v2h6v-2h2v-1h3v8h-1v2h-2v3h2v1h2v-3h1v-1h3v1h1v4h-2v2z"
        />
        <path
          fill="#d88748"
          d="M26 21v-5h1v1h2v1h6v-1h2v-1h1v5h-1v2H27v-2zM27 30v-3h2v-3h6v2h2v3h5v-3h2v3h-2v1z"
        />
        <path fill="#f6b563" d="M26 17h1v1h3v1h1v3h-5zM34 19h2v-1h2v4h-4zM28 26h3v4h-4v-2h1z" />
        <path
          fill="#ffedc4"
          d="M26 20h2v1h2v-1h1v-2h2v2h1v1h2v-1h2v2h-1v1h-2v1h-6v-1h-2v-1h-1zM30 26h4v2h1v2h-3v-1h-1v1h-3v-1h2zM43 26h1v2h-1z"
        />
        <path fill="#4a3131" d="M28 20h2v2h-2zM34 20h2v2h-2zM31 22h2v1h-2z" />
        <path fill="#ef8470" d="M26 22h2v1h-2zM36 22h2v1h-2z" />
        <path fill="#b74446" d="M28 24h8v2h-8z" />
        <path fill="#ffe48e" d="M31 25h2v2h-2z" />
      </g>
      {/* Key on an axle */}
      <path fill="#472933" d="M60 41h9v5h-9z" />
      <path fill="#f5b04e" d="M61 42h9v2h-9z" />
      <g className={p.key}>
        <path
          fill="#4b2a2b"
          fillRule="evenodd"
          d="M67 42v-6h2v-2h6v1h2v2h1v4h-2v2h-2v1h2v2h2v4h-1v2h-2v1h-6v-2h-2v-6h-2v-3zm4-4v3h2v-1h1v-2zm0 8v3h3v-2h-1v-1z"
        />
        <path
          fill="#efac45"
          fillRule="evenodd"
          d="M68 42v-5h2v-2h4v1h2v2h1v2h-2v2h-2v3h2v2h2v2h-1v2h-2v1h-4v-2h-2v-5h-2v-3zm2-5v5h3v-1h2v-4zm0 8v5h5v-4h-2v-1z"
        />
        <path fill="#fff3a9" d="M70 36h4v1h-4zM69 38h1v3h-1zM69 46h1v3h-1zM66 42h4v1h-4z" />
      </g>
      {/* Lacquer, brass corner plates and six pins */}
      <path fill="#48282a" d="M2 38h62v4h-2v11h-2v2H6v-2H4V42H2z" />
      <path fill="#a4533a" d="M6 41h54v11H6z" />
      <path fill="#71372f" d="M6 42h54v3H6zM6 51h54v2H6z" />
      <path fill="#ce7747" d="M4 38h58v3H4zM9 46h11v1H9zM44 47h13v1H44zM15 49h9v1h-9zM40 49h8v1h-8z" />
      <path fill="#ffc375" d="M3 38h60v1H3zM6 52h54v1H6z" />
      <path fill="#d28641" d="M6 42h4v9H6zM56 42h4v9h-4zM13 46h2v3h-2zM51 46h2v3h-2z" />
      <path fill="#ffda7b" d="M7 42h2v9H7zM57 42h2v9h-2zM13 46h2v1h-2zM51 46h2v1h-2z" />
      <path fill="#563032" d="M26 40h14v8h-2v2h-2v1h-6v-1h-2v-2h-2z" />
      <path fill="#ffe395" d="M27 40h12v7h-2v2h-2v1h-4v-1h-2v-2h-2z" />
      <path
        fill={kept ? "#c45150" : "#9c6736"}
        d="M29 42h3v1h2v-1h3v3h-1v1h-1v1h-1v1h-2v-1h-1v-1h-1v-1h-1z"
      />
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>
          <rect x={11 + i * 5 + (i > 2 ? 15 : 0)} y="40" width="5" height="5" fill="#5f3230" />
          <rect
            x={12 + i * 5 + (i > 2 ? 15 : 0)}
            y="41"
            width="3"
            height="3"
            fill={beat === i ? "#fff9bf" : i < 3 === partnerStarts ? "#8fd8c2" : "#ffa47a"}
          />
        </g>
      ))}
    </svg>
  );
}

type Duet = NonNullable<RoomView["duet"]>;
type Playback = ReturnType<typeof usePianoPlayback>;

export function ClockworkButton({
  playback: { active, playing, winding },
  kept,
  partnerStarts,
  pending,
  onClick,
}: {
  playback: Playback;
  kept: boolean;
  partnerStarts: boolean;
  pending?: boolean;
  onClick: () => void;
}) {
  const beat = active?.beat ?? -1;
  return (
    <button
      type="button"
      className={p.box}
      data-playing={playing}
      data-winding={winding}
      aria-label={kept ? "Wind up the music box" : "Save duet and wind up the music box"}
      aria-disabled={pending || winding}
      onClick={() => {
        if (!pending && !winding) onClick();
      }}
    >
      <Clockwork beat={beat} kept={kept} partnerStarts={partnerStarts} />
      {active && beat >= 0 && (
        <span
          key={beat}
          className={p.float}
          style={{ left: [9, 23, 43, 55, 74, 67][beat] + "%", bottom: 93 + active.key * 4 + "%" }}
        >
          <Note theirs={active.theirs} />
        </span>
      )}
    </button>
  );
}

function SavedBox({ duet }: { duet: Duet }) {
  const playback = usePianoPlayback();
  return (
    <div className={p.saved}>
      <ClockworkButton
        kept
        playback={playback}
        partnerStarts={duet.first === "them"}
        onClick={() => playback.wind(duet)}
      />
      <span className={s.srOnly} role="status">
        {playback.winding ? "Playing your saved duet." : ""}
      </span>
    </div>
  );
}

export function MusicBox({ duet }: { duet: RoomView["duet"] }) {
  return duet ? <SavedBox key={duet.round} duet={duet} /> : null;
}
