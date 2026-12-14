import { useEffect, useRef, useState } from "react";
import { doAct, myToken, send } from "./api.js";
import type { MemoryCommand, RoomView } from "./types.js";
import type { PhotoCapture } from "./useCanvasCapture.js";
import { play } from "./sound.js";

async function remember(id: string, command: MemoryCommand): Promise<RoomView> {
  const r = await send(`/api/room/${id}/memory`, { me: myToken(id), command });
  if (r.status === 409) throw new Error("The room changed. Check what’s there and try again.");
  if (!r.ok) throw new Error("Couldn’t save that change. Try again.");
  return r.json() as Promise<RoomView>;
}

export function useRoomMemories(
  id: string,
  setView: (view: RoomView) => void,
  load: () => Promise<void>,
  onError: (message: string | null) => void,
  capturePhoto?: PhotoCapture,
) {
  const [pending, setPending] = useState<MemoryCommand["kind"] | "photo" | null>(null);
  const [freshPhoto, setPhoto] = useState<string | null>(null);
  const [albumOpen, setAlbumOpen] = useState(false);
  const busy = useRef(false);
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (!freshPhoto) return;
    const timer = window.setTimeout(() => setPhoto(null), 9000);
    return () => window.clearTimeout(timer);
  }, [freshPhoto]);

  async function saveMemory(command: MemoryCommand | { kind: "photo" }): Promise<boolean> {
    if (busy.current) return false;
    busy.current = true;
    setPending(command.kind);
    onError(null);
    try {
      let next: RoomView;
      if (command.kind === "photo") {
        const photo = await capturePhoto?.();
        if (!alive.current) return false;
        if (!photo) throw new Error("The room isn’t ready for a photo yet. Try again.");
        play("shutter");
        next = await doAct(id, "photo", photo);
        if (!next.seat || next.picture?.kind !== "photo" || next.picture.photo.pixels !== photo.pixels)
          throw new Error("Couldn’t confirm the photo. Check the album and try again.");
        if (alive.current) setPhoto(next.picture.id);
      } else {
        next = await remember(id, command);
        if (command.kind === "hang") setPhoto(null);
      }
      if (!alive.current) return false;
      setView(next);
      return true;
    } catch (e) {
      if (alive.current) await load();
      if (alive.current) onError(e instanceof Error ? e.message : "Couldn’t save that change. Try again.");
      return false;
    } finally {
      busy.current = false;
      if (alive.current) setPending(null);
    }
  }
  return {
    roomId: id,
    memoryPending: pending !== null,
    savingPhoto: pending === "photo",
    saveMemory,
    freshPhoto,
    albumOpen,
    setAlbumOpen,
    openAlbum: () => setAlbumOpen(true),
  };
}
