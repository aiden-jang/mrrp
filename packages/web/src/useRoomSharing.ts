import type { PhotoCapture } from "./useCanvasCapture.js";
import { reportAnalytics } from "../../../analytics/browser.js";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { copyText } from "./clipboard.js";
import { HER_SPOT, sceneFor } from "./hours.js";
import { makeKeepsake, type KeepsakeDetails, POSTCARD_STAMPS, type PostcardStamp } from "./keepsake.js";
import { isNightChrome } from "./roomTheme.js";
import type { RoomView } from "./types.js";

type Capture = { room: Blob; details: KeepsakeDetails; fileName: string };
type Postcard = { capture: Capture; stamp: PostcardStamp; file: File; href: string };

function capturedRoom(room: Blob, view: RoomView | null, capturedAt: Date): Capture {
  const scene = view
    ? sceneFor(
        view.clock,
        capturedAt.getTime(),
        view.catMood,
        view.bothHereNow,
        view.personality ? HER_SPOT : null,
        view.sky,
        view.expectAt,
      )
    : null;
  const slug =
    view?.cat.name
      ?.trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-") || "mrrp";
  return {
    room,
    fileName: `${slug}-${capturedAt.toISOString().slice(0, 10)}.png`,
    details: {
      catName: view?.cat.name ?? "the cat",
      youAreHer: view?.youAreHer ?? false,
      together: view?.bothHereNow ?? false,
      night: scene ? isNightChrome(scene.sun) : false,
      day: view?.note?.day ?? view?.noteDay ?? undefined,
      capturedAt,
    },
  };
}

export function useRoomSharing(view: RoomView | null, onError: (message: string) => void) {
  const [captureRoom, setCaptureRoom] = useState<(() => Promise<Blob | null>) | null>(null);
  const [imageStatus, setImageStatus] = useState<"saving" | "sharing" | "shared" | "saved" | null>(null);
  const [postcard, setPostcard] = useState<Postcard | null>(null);
  const imageBusy = useRef(false);
  const linkBusy = useRef(false);
  const lifetime = useRef(0);
  const portrait = useRef<PhotoCapture>();
  const capturePhoto = useCallback(() => portrait.current?.() ?? Promise.resolve(null), []);
  const handleCaptureReady = useCallback((capture: () => Promise<Blob | null>, photo?: PhotoCapture) => {
    portrait.current = photo;
    setCaptureRoom(() => capture);
  }, []);
  const [shareResult, setShareResult] = useState<"sharing" | "copied" | "shared" | "failed" | null>(null);
  const currentHref = useRef<string | null>(null);
  const releasePostcard = () => {
    if (currentHref.current) URL.revokeObjectURL(currentHref.current);
    currentHref.current = null;
  };
  useLayoutEffect(() => {
    lifetime.current += 1;
    return () => {
      lifetime.current += 1;
      imageBusy.current = false;
      linkBusy.current = false;
      releasePostcard();
    };
  }, []);
  useEffect(() => {
    if (!imageStatus || imageStatus === "saving" || imageStatus === "sharing") return;
    const timer = setTimeout(() => {
      setImageStatus(null);
    }, 2200);
    return () => clearTimeout(timer);
  }, [imageStatus]);
  useEffect(() => {
    if (!shareResult || shareResult === "failed" || shareResult === "sharing") return;
    const timer = setTimeout(() => setShareResult(null), 2200);
    return () => clearTimeout(timer);
  }, [shareResult]);
  const preparePostcard = async (stamp: PostcardStamp, capture?: Capture): Promise<void> => {
    if (imageBusy.current) return;
    imageBusy.current = true;
    const request = lifetime.current;
    const current = () => request === lifetime.current;
    setImageStatus("saving");
    try {
      if (!capture) {
        const capturedAt = new Date();
        const room = await captureRoom?.();
        if (!current()) return;
        if (!room) throw new Error("capture unavailable");
        capture = capturedRoom(room, view, capturedAt);
      }
      const blob = await makeKeepsake(capture.room, capture.details, stamp);
      if (!current()) return;
      if (!blob) throw new Error("postcard unavailable");
      const file = new File([blob], capture.fileName, { type: "image/png" });
      const href = URL.createObjectURL(blob);
      releasePostcard();
      currentHref.current = href;
      setPostcard({ file, href, capture, stamp });
      setImageStatus(null);
    } catch {
      if (!current()) return;
      setImageStatus(null);
      onError("Couldn’t make the postcard. Try again.");
    } finally {
      if (current()) imageBusy.current = false;
    }
  };

  const saveRoomImage = async () => {
    if (captureRoom) await preparePostcard(POSTCARD_STAMPS[0]);
  };
  // A render may have replaced the file before React commits the new preview.
  const previewReady = () => !imageBusy.current && postcard?.href === currentHref.current;
  const choosePostcardStamp = async (stamp: PostcardStamp) => {
    if (postcard && previewReady() && postcard.stamp.id !== stamp.id)
      await preparePostcard(stamp, postcard.capture);
  };

  let canSharePostcard = false;
  try {
    canSharePostcard =
      !!postcard &&
      typeof navigator.share === "function" &&
      !!navigator.canShare?.({ files: [postcard.file] });
  } catch {
    // Some browsers expose file sharing but refuse it under their permissions policy.
  }
  const closePostcard = () => {
    if (!previewReady()) return;
    releasePostcard();
    setPostcard(null);
    setImageStatus(null);
  };
  const savePostcard = () => {
    if (!postcard || !previewReady() || imageStatus === "saved") return;
    const link = document.createElement("a");
    link.href = postcard.href;
    link.download = postcard.file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    reportAnalytics({ name: "room_image_saved" });
    setImageStatus("saved");
  };
  const sharePostcard = async () => {
    if (!postcard || !canSharePostcard || !previewReady()) return;
    imageBusy.current = true;
    const request = lifetime.current;
    setImageStatus("sharing");
    try {
      // The file is ready before this click, so native sharing keeps its user activation.
      await navigator.share({ title: `${view?.cat.name ?? "mrrp"}'s room`, files: [postcard.file] });
      if (request === lifetime.current) setImageStatus("shared");
    } catch (error) {
      if (request !== lifetime.current) return;
      setImageStatus(null);
      if (!(error && typeof error === "object" && "name" in error && error.name === "AbortError"))
        onError("Couldn’t share the postcard. You can still save a copy.");
    } finally {
      if (request === lifetime.current) imageBusy.current = false;
    }
  };

  const shareRoom = async () => {
    if (linkBusy.current) return;
    linkBusy.current = true;
    const request = lifetime.current;
    const current = () => request === lifetime.current;
    setShareResult("sharing");
    const resetResult = (result: "copied" | "shared") => {
      if (!current()) return;
      reportAnalytics({ name: "room_link_shared" });
      setShareResult(result);
    };
    try {
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({
            title: "mrrp",
            text: "I made a room for us. You’re the cat.",
            url: location.href,
          });
          resetResult("shared");
          return;
        } catch (e) {
          if (!current()) return;
          if (e && typeof e === "object" && "name" in e && e.name === "AbortError") {
            setShareResult(null);
            return;
          }
        }
      }
      if (!current()) return;
      if (await copyText(location.href)) resetResult("copied");
      else if (current()) setShareResult("failed");
    } finally {
      if (current()) linkBusy.current = false;
    }
  };

  return {
    captureRoom,
    postcardHref: postcard?.href ?? null,
    postcardDetails: postcard?.capture.details,
    postcardStamp: postcard?.stamp,
    choosePostcardStamp,
    savePostcard,
    closePostcard,
    imageStatus,
    handleCaptureReady,
    capturePhoto,
    saveRoomImage,
    shareRoom,
    shareResult,
    canSharePostcard,
    sharePostcard,
  };
}
