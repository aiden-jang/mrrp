import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { RoomPhoto } from "./types.js";
import { capturePortrait } from "./roomPhoto.js";

export type PhotoCapture = () => Promise<RoomPhoto | null>;
export type CaptureReady = (capture: () => Promise<Blob | null>, photo: PhotoCapture) => void;

export function useCanvasCapture(canvas: RefObject<HTMLCanvasElement>, onCapture?: CaptureReady) {
  const ready = useRef(false);
  const alive = useRef(false);
  const waiting = useRef<((blob: Blob | null) => void)[]>([]);
  const portraits = useRef<((photo: RoomPhoto | null) => void)[]>([]);
  const flush = useCallback(() => {
    if (!ready.current) return;
    const target = canvas.current;
    if (portraits.current.length) {
      let photo: RoomPhoto | null = null;
      try {
        if (target) photo = capturePortrait(target);
      } catch {
        // Canvas readback can be blocked. Keep the previous frame intact.
      }
      for (const resolve of portraits.current.splice(0)) resolve(photo);
    }
    if (!waiting.current.length) return;
    const requests = waiting.current.splice(0);
    if (!target) {
      for (const resolve of requests) resolve(null);
      return;
    }
    target.toBlob((blob) => requests.forEach((resolve) => resolve(blob)), "image/png");
  }, [canvas]);

  useEffect(() => {
    const requests = waiting.current;
    const photos = portraits.current;
    alive.current = true;
    onCapture?.(
      () =>
        new Promise((resolve) => {
          if (!alive.current) return resolve(null);
          requests.push(resolve);
          flush();
        }),
      () =>
        new Promise((resolve) => {
          if (!alive.current) return resolve(null);
          photos.push(resolve);
          flush();
        }),
    );
    return () => {
      alive.current = false;
      ready.current = false;
      for (const resolve of requests.splice(0)) resolve(null);
      for (const resolve of photos.splice(0)) resolve(null);
    };
  }, [flush, onCapture]);

  const invalidate = useCallback(() => {
    ready.current = false;
  }, []);
  const painted = useCallback(() => {
    ready.current = true;
    flush();
  }, [flush]);
  return { invalidate, painted, pending: () => waiting.current.length > 0 || portraits.current.length > 0 };
}
