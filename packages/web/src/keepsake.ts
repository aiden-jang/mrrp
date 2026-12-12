import { dockPixels } from "./dockPixels.js";
import { palette } from "./pixelPalette.js";

export type KeepsakeDetails = {
  catName: string;
  together: boolean;
  /* She is the cat, so her copy cannot be captioned with her own name in the third person. */
  youAreHer?: boolean;
  capturedAt?: Date;
  night?: boolean;
  day?: number;
};

const CARD = {
  day: { paper: "#fff9e9", caption: "#374936", date: "#68664e" },
  night: { paper: "#24302c", caption: "#fff6d6", date: "#dddec0" },
} as const;

export const POSTCARD_STAMPS = [
  { id: "innocent", ink: "#825036", back: "#f6d499", tint: "#f8e8cb" },
  { id: "flop", ink: "#645371", back: "#d8c7db", tint: "#f0e9f0" },
  { id: "peek", ink: "#42644a", back: "#b7cb99", tint: "#ecf0d9" },
] as const;
export type PostcardStamp = (typeof POSTCARD_STAMPS)[number];

function captionLines({ catName, together, youAreHer }: KeepsakeDetails) {
  if (together)
    return [youAreHer ? "Both here." : `Both here with ${catName}.`, "Very little accomplished."] as const;
  return [youAreHer ? "Your room." : `${catName}’s room.`, "A fairly good place to be."] as const;
}

export function keepsakeCaption(details: KeepsakeDetails): string {
  return captionLines(details).join(" ");
}

export function keepsakeDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function keepsakeDateLine({ capturedAt, day }: KeepsakeDetails): string {
  const date = keepsakeDate(capturedAt);
  return day ? `${date}  ·  Day ${day}` : date;
}

async function loadImage(blob: Blob): Promise<HTMLImageElement | ImageBitmap> {
  if (typeof createImageBitmap === "function") return createImageBitmap(blob);

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not open room capture"));
    };
    image.src = url;
  });
}

const KEEPSAKE_FONT = '"Nunito Sans", ui-rounded, system-ui, sans-serif';
const TITLE_FONT = `"Bricolage Grotesque", ${KEEPSAKE_FONT}`;

export function keepsakeImageBounds(width: number, height: number) {
  const scale = Math.min(1056 / width, 1056 / height);
  const fittedWidth = width * scale;
  const fittedHeight = height * scale;
  return {
    x: 72 + (1056 - fittedWidth) / 2,
    y: 72,
    width: fittedWidth,
    height: fittedHeight,
  };
}

async function keepsakeFontReady(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('600 42px "Nunito Sans"'),
      document.fonts.load('700 58px "Bricolage Grotesque"'),
    ]);
  } catch {
    // The card draws in the fallback stack rather than not at all.
  }
}

function drawStamp(g: CanvasRenderingContext2D, stamp: PostcardStamp, paper: string) {
  g.save();
  g.translate(1020, 141);
  g.rotate(0.075);
  g.fillStyle = stamp.ink;
  g.fillRect(-93, -105, 186, 210);
  g.fillStyle = stamp.tint;
  g.fillRect(-89, -101, 178, 202);
  g.fillStyle = paper;
  for (const side of [-1, 1]) {
    for (let y = -90; y <= 90; y += 18) {
      g.beginPath();
      g.arc(92 * side, y, 5.5, 0, Math.PI * 2);
      g.fill();
    }
    for (let x = -81; x <= 81; x += 18) {
      g.beginPath();
      g.arc(x, 104 * side, 5.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.fillStyle = stamp.back;
  g.fillRect(-75, -86, 150, 139);
  dockPixels[stamp.id].forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row.charAt(x)];
      if (!color) continue;
      g.fillStyle = color;
      g.fillRect(-64 + x * 8, -80 + y * 8, 8, 8);
    }
  });
  g.fillStyle = stamp.ink;
  g.textAlign = "center";
  g.font = `700 30px ${TITLE_FONT}`;
  g.fillText("mrrp", 0, 80);
  g.restore();
}

function drawPostmark(g: CanvasRenderingContext2D, ink: string) {
  g.strokeStyle = ink;
  g.lineWidth = 3.2;
  g.globalAlpha = 0.58;
  for (let y = 141; y < 206; y += 14) {
    g.beginPath();
    g.moveTo(791, y);
    g.bezierCurveTo(844, y - 24, 862, y + 24, 918, y);
    g.bezierCurveTo(951, y - 15, 970, y + 10, 996, y);
    g.stroke();
  }
}

export async function makeKeepsake(
  room: Blob,
  details: KeepsakeDetails,
  stamp: PostcardStamp = POSTCARD_STAMPS[0],
): Promise<Blob | null> {
  const [image] = await Promise.all([loadImage(room), keepsakeFontReady()]);
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  const bounds = keepsakeImageBounds(image.width, image.height);
  const bottom = bounds.y + bounds.height;
  canvas.height = Math.ceil(bottom + 292);
  const g = canvas.getContext("2d");
  const card = details.night ? CARD.night : CARD.day;
  try {
    if (!g) return null;
    g.fillStyle = card.paper;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.lineWidth = 3;
    g.strokeStyle = details.night ? stamp.back : stamp.ink;
    g.strokeRect(19, 19, canvas.width - 38, canvas.height - 38);
    g.imageSmoothingEnabled = false;
    g.drawImage(image, bounds.x, bounds.y, bounds.width, bounds.height);
  } finally {
    if ("close" in image) image.close();
  }

  g.translate(0, bottom);
  const [title, subtitle] = captionLines(details);
  g.fillStyle = card.caption;
  g.font = `700 58px ${TITLE_FONT}`;
  const width = g.measureText(title).width;
  if (width > 810) g.font = `700 ${Math.max(32, Math.floor((58 * 810) / width))}px ${TITLE_FONT}`;
  g.fillText(title, 72, 78, 810);
  g.font = `600 42px ${KEEPSAKE_FONT}`;
  g.fillText(subtitle, 72, 134, 690);
  g.fillStyle = card.date;
  g.font = `600 35px ${KEEPSAKE_FONT}`;
  g.fillText(keepsakeDateLine(details), 72, 211, 690);
  drawStamp(g, stamp, card.paper);
  drawPostmark(g, card.date);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
