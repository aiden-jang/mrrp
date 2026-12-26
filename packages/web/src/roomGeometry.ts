export type RoomLayer = "window" | "shelf" | null;

interface CanvasRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function roomPoint(
  point: { clientX: number; clientY: number },
  rect: CanvasRect,
  camera: number,
  width: number,
) {
  return {
    x: camera + ((point.clientX - rect.left) / rect.width) * width,
    y: ((point.clientY - rect.top) / rect.height) * 80,
  };
}

export function propPointer(
  bounds: { x: number; y: number; w: number; h: number },
  rect: CanvasRect,
  camera: number,
  width: number,
) {
  return {
    clientX: rect.left + ((bounds.x + bounds.w / 2 - camera) / width) * rect.width,
    clientY: rect.top + ((bounds.y + bounds.h / 2) / 80) * rect.height,
  };
}

export function project(layer: RoomLayer, x: number, y: number) {
  if (layer === "window") return { x: 54 + (x - 60) * 3, y: 4 + (y - 4) * 3, scale: 3 };
  if (layer === "shelf") return { x: x - 56, y: y + 16, scale: 1 };
  return { x, y, scale: 1 };
}

export function propBounds(key: string, x: number, y: number, width: number, height: number) {
  if (key === "shelf") return { x: 24, y: 35, w: 18, h: 13 };
  if (key === "plant") return { x: 84, y: 28, w: 16, h: 20 };
  const point = project(key === "window" ? "window" : null, x, y);
  return { x: point.x, y: point.y, w: width * point.scale, h: height * point.scale };
}

export function fitRoom(width: number, height: number, ratio: number, reserve: number, compact = false) {
  const d = Math.min(3, ratio || 1);
  const roomHeight = compact ? (width >= 600 && height >= 800 ? 480 : 320) : width >= 700 ? 480 : Infinity;
  const cap = Math.min(height > 0 ? Math.min(height * 0.78, height - reserve) : width, roomHeight);
  const available = Math.min(width > 0 ? width : Infinity, cap);
  if (!Number.isFinite(available) || available < 80) return null;
  // Short windows need the coarse grid to keep the entrance action visible.
  if (cap * d < 160) {
    const viewport = width > 0 ? Math.min(100, Math.floor(width * d)) : 80;
    return { scale: 1, viewport, width: viewport, height: 80, ratio: d };
  }
  // Keep the height steady across phone widths. Leave two cells either side
  // of the 100-cell room so the piano still has space for her beside the keys.
  const phone = compact && width > 0 && width < 440;
  const target = phone
    ? Math.min(Math.round((267 * d) / 160) * 2, Math.floor((width * d) / (2 * 104)) * 2)
    : Math.round(((width > 0 ? width : cap) * d) / 160) * 2;
  const scale = Math.max(2, Math.min(target, Math.floor((cap * d) / 160) * 2));
  const viewport = width > 0 ? Math.min(160, Math.floor((width * d) / (scale / 2)) / 2) : 80;
  return { scale, viewport, width: viewport * scale, height: 80 * scale, ratio: d };
}
