import { mixHex, type Scene } from "./hours.js";
import { plantPalette } from "./roomShell.js";
import { seasonalPlantColors, type Season } from "./season.js";
import k from "./RoomKeeps.module.css";

const flowers = {
  spring: ["#b34f63", "#f68596", "#ffbfbb", "#ffede3"],
  summer: ["#b96625", "#f7ae38", "#ffda65", "#fff5b0"],
  autumn: ["#a8412b", "#e96f42", "#ffa965", "#ffe1a6"],
  winter: ["#a85666", "#e795a0", "#f9d3cb", "#fffaf0"],
};

function colors(scene: Scene, season: Season) {
  const plant = plantPalette(scene, seasonalPlantColors(season).leaf);
  const [edge, shadow, petal, light] = flowers[season];
  const tint = (c: string) =>
    mixHex(c, scene.sun < 0.3 ? "#72669c" : scene.beamWarm, scene.sun < 0.3 ? 0.25 : 0.06);
  return {
    d: tint(mixHex(plant.s, "#21422e", 0.45)),
    s: tint(plant.s),
    g: tint(plant.g),
    l: tint(mixHex(plant.l, "#b3d26f", 0.38)),
    h: tint(mixHex(plant.l, "#e4ec99", 0.49)),
    e: tint(edge!),
    b: tint(shadow!),
    p: tint(petal!),
    w: tint(light!),
    c: tint("#af6128"),
    a: tint("#ffc349"),
    y: tint("#fff09c"),
  };
}

type Palette = ReturnType<typeof colors>;

// Half a room pixel per cell, matching the pot and its original leaves.
function sprite(rows: string[]) {
  const paths: Record<string, string> = {};
  rows.forEach((row, y) =>
    Array.from(row).forEach((ch, x) => {
      if (ch !== ".") paths[ch] = (paths[ch] || "") + `M${x} ${y}h1v1h-1Z`;
    }),
  );
  return function Stamp({ ink }: { ink: Palette }) {
    return (
      <>
        {Object.entries(paths).map(([k, d]) => (
          <path key={k} fill={ink[k as keyof Palette]} d={d} />
        ))}
      </>
    );
  };
}

// prettier-ignore
const Leaf = sprite([
  "lllg........",
  "lhhllgg.....",
  "glhlgllgg...",
  "gglgllgggg..",
  ".sgglgggggd.",
  ".ssgglggssd.",
  "..dsssglgss.",
  "....dsssggs.",
  ".......ddsgd",
]);
// prettier-ignore
const Sprout = sprite([
  "hll.....",
  "lllg....",
  ".glgg...",
  ".sgggg..",
  "..dsssg.",
  "....ddsd",
]);
// prettier-ignore
const Blossom = sprite([
  "....www....",
  "...wpppp...",
  "..bpwpppb..",
  ".wwppbppww.",
  "wpppayapppw",
  "pppbyaabppp",
  "bpppacapppb",
  ".bbppbppbb.",
  "..pwpbppb..",
  "..bpp.bpb..",
  "...ee.ee...",
]);
// prettier-ignore
const Bud = sprite([
  "..w..",
  ".wpp.",
  "wpppb",
  "ppbpb",
  "bpbbs",
  ".gls.",
  "..s..",
]);

type Point = [number, number];
type Branch = { stem: Point[]; leaves: [number, number, number, number?][] };
// prettier-ignore
const stems: Branch[] = [
  {stem:[[0,0],[0,-7],[1,-9],[1,-16],[0,-19],[0,-29],[-2,-34],[-2,-43]],
    leaves:[[0,-5,-1],[0,-7,1],[1,-15,-1],[0,-24,1],[-2,-33,-1],[-2,-36,1,.7]]},
  {stem:[[0,-17],[-5,-22],[-5,-25],[-10,-28],[-14,-31]],
    leaves:[[-5,-22,-1],[-10,-28,1,.7],[-12,-29,-1,.7]]},
  {stem:[[1,-11],[3,-17],[6,-20],[9,-21],[11,-27]],
    leaves:[[3,-16,1],[9,-21,1],[10,-24,-1,.7]]},
  {stem:[[0,-5],[-4,-9],[-6,-15]],leaves:[[-5,-12,-1,.7]]},
  {stem:[[0,-25],[5,-31],[5,-35],[10,-39],[12,-43]],
    leaves:[[5,-31,1],[9,-38,1,.7],[11,-41,-1,.7]]},
  {stem:[[-5,-24],[-10,-32],[-10,-37],[-16,-44]],
    leaves:[[-10,-35,-1],[-11,-38,1,.7]]},
  {stem:[[-2,-37],[1,-43],[1,-48],[4,-55]],
    leaves:[[1,-47,-1],[2,-50,1,.7]]},
  {stem:[[0,-4],[6,-10],[12,-11],[17,-17]],leaves:[[10,-11,1],[13,-12,-1,.7]]},
  {stem:[[-4,-9],[-9,-14],[-14,-16],[-18,-20]],leaves:[[-11,-15,-1,.7],[-16,-18,-1,.7]]},
];

function stalk(stem: Point[]) {
  let d = "";
  for (let j = 1; j < stem.length; j++) {
    const [x, y] = stem[j - 1]!,
      [u, v] = stem[j]!;
    const n = Math.max(Math.abs(u - x), Math.abs(v - y));
    for (let i = 1; i <= n; i++)
      d += `M${x + Math.round(((u - x) * i) / n)} ${y + Math.round(((v - y) * i) / n)}h1v1h-1Z`;
  }
  return d;
}
const branches = stems.map((b) => ({ ...b, path: stalk(b.stem), tip: b.stem.at(-1)! }));

export const maxFlowers = branches.length;

export function PlantCrown({
  flowers,
  scene,
  season,
  animate,
}: {
  flowers: number;
  scene: Scene;
  season: Season;
  animate: boolean;
}) {
  const ink = colors(scene, season);
  const open = Math.min(flowers, maxFlowers);
  const growing = branches.slice(0, open + 1);
  return (
    <svg viewBox="0 0 200 160" className={k.plant} shapeRendering="crispEdges" aria-hidden>
      <g transform="translate(184 84)">
        {growing.map(({ path, leaves }, i) => (
          <g key={i}>
            <path d={path} fill={ink.d} transform="translate(1 0)" />
            <path d={path} fill={ink.s} />
            {leaves.map(([x, y, side, small], j) => (
              <g
                key={j}
                transform={`translate(${x} ${y}) scale(${-side} 1) translate(${small ? "-7 -5" : "-11 -8"})`}
              >
                {small ? <Sprout ink={ink} /> : <Leaf ink={ink} />}
              </g>
            ))}
          </g>
        ))}
        {growing.map(({ tip: [x, y] }, i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            {i === open ? (
              <g transform="translate(-2 -5)">
                <Bud ink={ink} />
              </g>
            ) : (
              <g className={animate && i === open - 1 ? k.bloom : undefined}>
                <g transform="translate(-5 -5)">
                  <Blossom ink={ink} />
                </g>
              </g>
            )}
          </g>
        ))}
        {animate && (
          <g key={open}>
            {[-15, -7, 6, 13].map((x, i) => (
              <g key={i} transform={`translate(${x} ${-55 - (i % 2) * 6})`}>
                <g className={k.drop} style={{ animationDelay: (i % 3) * 0.095 + "s" }}>
                  <path fill="#67a4bf" d="M0 0h1v2h1v3h-3V2h1z" />
                  <path fill="#ddfbff" d="M0 2h1v2H0z" />
                </g>
              </g>
            ))}
            {[
              [21, -34],
              [-22, -39],
              [-8, -54],
              [16, -48],
              [-23, -24],
            ].map(([x, y], i) => (
              <g key={i + 5} transform={`translate(${x} ${y})`}>
                <path
                  className={k.glint}
                  style={{ animationDelay: 0.32 + i * 0.083 + "s" }}
                  d="M0 -2h1v2h2v1H1v2H0V1h-2V0h2z"
                  fill="#fff6a6"
                />
              </g>
            ))}
          </g>
        )}
      </g>
    </svg>
  );
}
