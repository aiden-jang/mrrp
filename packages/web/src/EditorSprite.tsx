import { useMemo } from "react";

export function EditorSprite({ rows, colors }: { rows: string[]; colors: Record<string, string> }) {
  const paths = useMemo(() => {
    const shapes: Record<string, string> = {};
    rows.forEach((row, y) => {
      for (const run of row.matchAll(/(.)\1*/g)) {
        const cell = run[1]!;
        if (cell === ".") continue;
        const width = run[0].length;
        shapes[cell] = (shapes[cell] ?? "") + `M${run.index} ${y}h${width}v1h-${width}z`;
      }
    });
    return Object.entries(shapes);
  }, [rows]);
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${rows[0]!.length} ${rows.length}`} shapeRendering="crispEdges">
      {paths.map(([cell, path]) => colors[cell] && <path key={cell} fill={colors[cell]} d={path} />)}
    </svg>
  );
}
