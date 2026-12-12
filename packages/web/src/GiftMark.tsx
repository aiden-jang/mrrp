import type { Gift } from "./types.js";

const marks = {
  leaf: (
    <>
      <path fill="#3b513b" d="M10 1h5v5h-1v3h-1v2h-2v1H9v1H5v1H4v1H2v-1h1v-1h1v-2H3V7h1V5h2V4h1V3h3z" />
      <path fill="#82a45a" d="M10 3h4v3h-1v3h-1v1h-2v1H8v1H5v-2H4V7h1V6h2V5h1V4h2z" />
      <path fill="#cadf80" d="M5 8V7h2V6h1V5h2V4h2v1h-2v1H8v1H7v1zM5 10V9h2v1z" />
      <path fill="#476841" d="M5 11h1v-1h1V9h1V7h1v1h1V7h1V6h1V5h1v1h-1v1h-1v1h-1v1h1v1H8v1H7v1H5z" />
    </>
  ),
  cap: (
    <>
      <path fill="#3d4148" d="M6 2h4v1h2v1h2v2h1v5h-2v2h-3v1H6v-1H3v-2H1V6h1V4h2V3h2z" />
      <path fill="#83959b" d="M2 7h12v3h-2v2H9v1H7v-1H4v-2H2z" />
      <path fill="#f8eed8" d="M6 3h4v1h2v1h1v1h1v2h-2v2h-2v1H6v-1H4V8H2V6h1V5h1V4h2z" />
      <path fill="#c5574b" d="M6 4h4v1h2v1h1v2h-2v1H9v1H7V9H5V8H3V6h1V5h2z" />
      <path fill="#ffdda0" d="M7 5h2v1h1v1H9v1H7V7H6V6h1z" />
      <path fill="#d1e3df" d="M3 9h1v1H3zM5 10h1v2H5zM7 11h1v2H7zM10 10h1v2h-1zM12 9h1v1h-1z" />
    </>
  ),
  moth: (
    <>
      <path
        fill="#493a32"
        d="M5 2h1v1h1v2h2V3h1V2h1v2h-1v2h1V5h2V4h3v5h-1v2h-2v2h-3v-1H9v2H7v-2H6v1H3v-2H1V9H0V4h3v1h2v1h1V4H5z"
      />
      <path fill="#d8ae7e" d="M1 5h2v1h2v1h2v4H6v1H4v-2H2V9H1zM15 5h-2v1h-2v1H9v4h1v1h2v-2h2V9h1z" />
      <path
        fill="#fff0c9"
        d="M1 5h2v1h2v1h2v2H5V8H3V7H1zM15 5h-2v1h-2v1H9v2h2V8h2V7h2zM5 10h1v1H5zM10 10h1v1h-1z"
      />
      <path fill="#975444" d="M2 7h2v2H2zM12 7h2v2h-2z" />
      <path fill="#f3ad62" d="M7 6h2v2H7zM7 9h2v1H7zM7 11h2v1H7z" />
    </>
  ),
};

export function GiftMark({ gift, size = 32 }: { gift: Gift; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {marks[gift]}
    </svg>
  );
}
