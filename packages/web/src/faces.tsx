// prettier-ignore
export const FACES: Record<string, string[]> = {
  good:     [".x...x.", ".......", "x.....x", ".xxxxx.", "......."],
  tired:    ["xxx.xxx", ".......", "..xxx..", ".......", "......."],
  stressed: [".x...x.", ".......", "xx.x.xx", ".......", "x......"],
  sad:      [".x...x.", ".......", ".xxxxx.", "x.....x", "......."],
  lonely:   ["..x.x..", ".......", "...xx..", ".......", "......."],
  bored:    ["xxx.xxx", ".......", "...xxx.", ".......", "......."],
  feral:    ["x.x.x.x", ".......", "x.x.x.x", ".xxxxx.", "......."],
  done:     ["xx...xx", ".......", ".xxxxx.", ".......", "......."],
  horny:    [".x...xx", ".......", "..xxx..", "...x...", "......."],
};

export function MoodFace({ mood, color, size = 21 }: { mood: string; color: string; size?: number }) {
  const rows = FACES[mood];
  if (!rows) return null;
  const tucked = mood === "tired" || mood === "sad" || mood === "lonely";
  const ears = tucked
    ? "M1 4H6V5H11V4H16V10H15V12H13V13H4V12H2V10H1Z"
    : "M1 1H4V2H5V3H6V4H11V3H12V2H13V1H16V10H15V12H13V13H4V12H2V10H1Z";
  return (
    <svg
      width={size}
      height={(size * 14) / 17}
      viewBox="0 0 17 14"
      aria-hidden
      style={{ display: "block", shapeRendering: "crispEdges" }}
    >
      <path d={ears} fill="#f5bf76" stroke="#583928" strokeWidth="1.2" strokeLinejoin="round" />
      {!tucked && <path fill="#dc7979" d="M2 2h1v1h1v2H2zM15 2h-1v1h-1v2h2z" />}
      <path fill="#fff2d7" d="M3 9h3V8h5v1h3v2h-2v1H5v-1H3z" />
      <path fill="#bf6b38" d="M6 4h1v1H6zM8 4h1v2H8zM10 4h1v1h-1z" />
      <path fill="#d97972" d="M2 8h2v1H2zM13 8h2v1h-2z" />
      <g fill={color === "currentColor" ? "#442b24" : color}>
        {rows.flatMap((row, y) =>
          [...row].map((c, x) =>
            c === "x" ? (
              <rect
                key={y * 7 + x}
                x={x + 5 + (y === 0 ? Math.sign(x - 3) : 0)}
                y={y === 0 ? 6 : y + 7}
                width={y === 0 ? 1.5 : 1}
                height={y === 0 && !["tired", "bored", "done"].includes(mood) ? 2 : 1}
              />
            ) : null,
          ),
        )}
      </g>
    </svg>
  );
}
