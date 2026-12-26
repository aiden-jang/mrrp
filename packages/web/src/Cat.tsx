import { PROPS, PROP_LABELS, roomTargetAt, activateProp } from "./roomTargets.js";
import { createHidePeek, hideSeekLabel } from "./hideSeekArt.js";
import { DEFAULT_DECOR, decorateScene, mugColors, ROOM_ART, rugColors, rugPattern } from "./roomDecor.js";
import { useEffect, useMemo, useRef } from "react";
import { useCanvasCapture, type CaptureReady } from "./useCanvasCapture.js";
import { yarnBall, parcel, glassSeasons, contactShadow, pawDust } from "./roomLife.js";
import { createCatIdle } from "./catIdle.js";
import { createCatMoments, tuckedPaws } from "./catMoments.js";
import { paintCatMoment } from "./catMomentArt.js";
import { RoomStory, flyingPetal, type RoomSignals } from "./roomStory.js";
import { rugStitches } from "./rugStitches.js";
import { RoomWeather, paintVisitor, paintBead } from "./roomWeather.js";
import {
  paintGlassEffects,
  paintStarlight,
  STAR_MS,
  STAR_FLIGHT_MS,
  CONSTELLATION_REWARD_MS,
} from "./windowEffects.js";
import { paintIdle } from "./catIdleArt.js";
import * as polish from "./roomPolish.js";
import { windowGlass } from "./windowGlass.js";
import { boxEars, boxEntry, curledTail, listeningEar, paintRim } from "./catDetails.js";
import { curtains, windowSill, glassWeather, windowSky, lightFinish, lightMode } from "./roomLighting.js";
import { paintPropHighlight } from "./propHighlight.js";
import { projectDrawing, paintWindowArt } from "./windowArt.js";
import * as sceneArt from "./roomShell.js";
import { roomPainter, type RasterView } from "./roomPainter.js";
import { restingSpot, cover } from "./moodArt.js";
import { roomArt } from "./roomArt.js";
import * as catComfort from "./catComfort.js";
import { boundCatTarget, createWalk, photoAnchor } from "./catMovement.js";
import { createStridePainter } from "./catStride.js";
import { paintPhoto } from "./albumArt.js";
import { nameCallAt, paintNameCall, startNameCall, type NameCall } from "./nameCall.js";
import { catPalette, paintCatEyes } from "./catArt.js";
import * as geometry from "./roomGeometry.js";
import type { Cat as CatLook, Clock, Gift, Mood, RoomDecor } from "./types.js";
import { DOOR_X, mixHex, sceneFor } from "./hours.js";
import { fireflyAt, mothAt, MOTH_CYCLE_MS } from "./critters.js";
import { play, playPianoNote, setVoice } from "./sound.js";
import { dreamOf, type Dream, type DreamContext, type DreamScene } from "./dreams.js";
import { catCallCode, typeLetter } from "./secrets.js";
import { moonPhase } from "./moon.js";
import { cellAt, DOODLE_INK } from "./doodle.js";
import { blanketPalette } from "./blanket.js";
import { legible } from "./legible.js";
import { SHELF_REACH_X, shelfTrip } from "./shelftrip.js";
import { BED_STRIPES, FRAME_CENTRE, FRAME_X, KNEAD, COLLAR } from "./overlays.js";
import type { RoomView, RoomPhoto } from "./types.js";
import { seasonFor, seasonalPlantColors } from "./season.js";
import { createLaserHunt, paintToy, toyAt, TOY_MS, type ToyPlay } from "./catToys.js";
import { BUBBLE_GAME_MS, bubbleMomentAt, bubbleSeeds, type BubbleSeed } from "./bubbles.js";
import { PIANO_MS, advancePawMelody, pianoKeyAt, pianoKeys } from "./piano.js";
import {
  collectConstellationStar,
  constellationProgress,
  CONSTELLATION_KEYS,
  type ConstellationKey,
} from "./constellation.js";
import type { DiscoveryKey } from "./discoveries.js";
import {
  BED,
  BIRD,
  LEFT_OUT,
  BOX_BACK,
  BOX_FRONT,
  CAKE,
  DOOR,
  EK,
  DOOR_FRAMES,
  GIFT_CAP,
  GIFT_LEAF,
  GIFT_MOTH,
  MUG,
  MUG_DOWN,
  FRAME,
  FRAME_CAT,
  FRAME_EMPTY,
  FRAME_HOLE,
  MRRP,
  PLANT,
  POSES,
  SHELF,
  TAIL,
  TUFT,
  WINDOW,
  type Pose,
} from "./sprites.js";

const GW = 100,
  GH = 80,
  FLOOR = 48;
const VW = 80;
const BRUSH_RUN = 10;
const WIN_X = 60,
  WIN_CX = WIN_X + 8;
const WINDOW_CENTER_X = geometry.project("window", WIN_CX, 4).x;
const BOX_X = 44,
  BOX_Y = FLOOR + 9;
/* Measured off the sprite, never written down. Its left edge puts her half out of the box. */
const BOX_CENTRE = BOX_X + Math.round(BOX_FRONT.w / 2);
const BIRD_MS = 5200;
const SUN_CATCHER_MS = 3200;
const CONSTELLATION_MS = 6200;
const LEAF_FALL_MS = 1200;
const PHOTO_GLINT_MS = 700;
const PHOTO_MEMORY_MS = 2200;
const MUG_STEAM_MS = 2200;
const MUG_GLOW_MS = 2600;
const GIFT_WISH_MS = 2800;
const BED_DREAM_MS = 3200;
const PURR_CHORUS_MS = 2600;
const LASER_CHASE_MS = 2800;
const LASER_RELEASE_MS = 900;
const ROOM_TOUR_MS = 4200;
const ROOM_TOUR_KEYS = ["window", "frame", "shelf", "door", "plant", "bed"] as const;
const AURORA_MS = 5600;
const ROOM_CODE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
];
const SUMMON_MS = 5200;
const SECRET_BOX_MS = 8200;
const TREAT_MS = 5600;
const TREAT_X = 68;
const MUSIC_MS = 5600;
const BUBBLE_REWARD_MS = 2400;
const PIANO_REWARD_MS = 4200;
const SLOW_BLINK_WAIT_MS = 1800;
const SLOW_BLINK_MS = 850;
const STEP_FADE_MS = 4200;
const LEAVING_WARMTH = 9;
const SUMMER_SHADE = 16;
const RAIN_MS = 6800;
const RAINBOW_MS = 2600;
const PLANT_BLOOM_MS = 3800;
const DOOR_NOTE_MS = 3600;
const PAW_CURSOR =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="-1 -2 26 26">' +
      '<g fill="none" stroke="#fffdf6" stroke-width="2.4">' +
      '<ellipse cx="4" cy="5" rx="2.6" ry="3"/><ellipse cx="10" cy="3" rx="2.8" ry="3.2"/>' +
      '<ellipse cx="16" cy="5" rx="2.6" ry="3"/><ellipse cx="20.5" cy="10" rx="2.2" ry="2.5"/>' +
      '<ellipse cx="11" cy="15" rx="7.5" ry="5.8"/></g>' +
      '<g fill="#4a3520">' +
      '<ellipse cx="4" cy="5" rx="2.6" ry="3"/><ellipse cx="10" cy="3" rx="2.8" ry="3.2"/>' +
      '<ellipse cx="16" cy="5" rx="2.6" ry="3"/><ellipse cx="20.5" cy="10" rx="2.2" ry="2.5"/>' +
      '<ellipse cx="11" cy="15" rx="7.5" ry="5.8"/></g></svg>',
  );

const ROOM_RESERVE = 210;

const COLLAR_BAND = "#9c5468";
const COLLAR_TAG = "#e8ad55";

const GLANCE_MS = 2600;

const ADMIRE_MS = 13000;

const WET_PAWS_MS = 26000;
const PRINT_FADE_MS = 9000;

const DOOR_CENTRE = 12;
const SWIPE_MS = 620;
const WATCH_DOOR_MS = 2200;

const MUG_FLOOR_X = 30,
  MUG_FLOOR_Y = FLOOR + 14;

const INK = "#4a3520";
const PINK = "#e79ba3";
const WHITE = "#fffdf6";

const KNEAD_BEAT_MS = 460;

export function Cat({
  signals,
  label,
  look,
  clock,
  mood,
  nudge,
  reserveBelow = ROOM_RESERVE,
  compact = false,
  staying = false,
  eyesOpen = false,
  framed = false,
  picture,
  doodle = null,
  blanket = null,
  sky = "clear",
  expectAt = null,
  decor = DEFAULT_DECOR,
  spot = null,
  doorOpenAt = null,
  watchDoorAt = null,
  box = false,
  brought = false,
  brushed = false,
  satWith = false,
  firstEver = false,
  monthsOld = 0,
  gift = null,
  giftId = null,
  keptAt = null,
  cake = false,
  windowLight = false,
  onWindowLight,
  shelfDown = false,
  shelfAt = null,
  petAt = null,
  boxOut = false,
  mugFell = null,
  onTidy,
  role = null,
  together = false,
  onPet,
  onHold,
  onTouch,
  heldByThem = false,
  affection = null,
  sitting = false,
  settled = false,
  waiting = false,
  brushing = false,
  onStroke,
  pokedByThem = null,
  reachedTogether = null,
  onPoke,
  leftOut = null,
  onFound,
  onCapture,
  onProps,
  sharedGame,
  windowArt,
  bothCalledHer = false,
  dreamContext,
  onDream,
  collectionKey,
  hideSeek = null,
}: {
  signals?: RoomSignals;
  label: string;
  look: CatLook;
  clock: Clock;
  mood: Mood | null;
  nudge: number;
  eyesOpen?: boolean;
  framed?: boolean;
  picture?: RoomPhoto | null;
  doorOpenAt?: number | null;
  spot?: number | null;
  doodle?: string | null;
  blanket?: RoomView["blanket"];
  sky?: RoomView["sky"];
  expectAt?: number | null;
  reserveBelow?: number;
  compact?: boolean;
  staying?: boolean;
  watchDoorAt?: number | null;
  box?: boolean;
  brought?: boolean;
  brushed?: boolean;
  satWith?: boolean;
  firstEver?: boolean;
  monthsOld?: number;
  gift?: Gift | null;
  giftId?: string | null;
  keptAt?: number | null;
  cake?: boolean;
  windowLight?: boolean;
  onWindowLight?: () => void;
  mugFell?: number | null;
  shelfDown?: boolean;
  shelfAt?: number | null;
  petAt?: number | null;
  boxOut?: boolean;
  onTidy?: () => void;
  role?: "him" | "her" | null;
  together?: boolean;
  onPet?: (fromTouch?: boolean) => void;
  onHold?: (on: boolean) => void;
  heldByThem?: boolean;
  affection?: catComfort.CatGesturePlayback | null;
  sitting?: boolean;
  decor?: RoomDecor;
  settled?: boolean;
  waiting?: boolean;
  brushing?: boolean;
  onStroke?: () => void;
  onTouch?: (what: string) => void;
  pokedByThem?: { what: string; at: number } | null;
  reachedTogether?: { what: string; at: number } | null;
  onPoke?: () => void;
  leftOut?: "yarn" | "treat" | "catnip" | null;
  onFound?: (key: DiscoveryKey) => void;
  onCapture?: CaptureReady;
  windowArt?: RoomView["windowDrawing"];
  sharedGame?: NonNullable<RoomView["play"]>["kind"];
  onProps?: (
    props: { key: string; label: string }[],
    poke: (key: string) => void,
    highlight: (key: string | null) => void,
    call: () => void,
  ) => void;
  bothCalledHer?: boolean;
  dreamContext?: DreamContext;
  onDream?: (dream: Dream) => void;
  collectionKey?: string;
  hideSeek?: RoomView["hideSeek"];
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const highlight = useRef<string | null>(null);
  const ink = useMemo(() => projectDrawing(windowArt?.strokes), [windowArt]);
  const covered = useMemo(
    () => ink.some((run) => run.y >= 15 && run.x <= 18 && run.x + run.width >= 13),
    [ink],
  );
  const capture = useCanvasCapture(ref, onCapture);

  // Event handlers read the latest inputs. A frame holds one consistent snapshot until paint finishes.
  const inputs = {
    signals,
    inkData: { ink, covered, revision: windowArt?.revision },
    capture,
    hideSeek,
    decor,
    eyesOpen,
    picture,
    framed,
    doodle,
    blanket,
    sky,
    expectAt,
    spot,
    doorOpenAt,
    box,
    brought,
    brushed,
    satWith,
    monthsOld,
    firstEver,
    gift,
    exchangeData: { gift: giftId ?? gift, kept: keptAt },
    cake,
    windowLight,
    onWindowLight,
    boxOut,
    shelfDown,
    petAt,
    onTidy,
    bothCalledHer,
    dreamContext,
    onDream,
    collectionKey,
    together,
    onHold,
    heldByThem,
    affection,
    sitting,
    settled,
    waiting,
    brushing,
    onStroke,
    onTouch,
    sharedGame,
    fitData: { reserve: reserveBelow, compact },
    staying,
    look,
    clock,
    mood,
    role,
    onPet,
    onPoke,
    onFound,
  };
  const latest = useRef(inputs);
  latest.current = inputs;

  const saidHello = useRef(false);
  useEffect(() => {
    if (!firstEver || saidHello.current) return;
    saidHello.current = true;
    play("hello");
    bounce.current = 1;
    speakUntil.current = performance.now() + 2000;
  }, [firstEver]);
  const steps = useRef<{ x: number; at: number }[]>([]);
  const steppedFrom = useRef<number | null>(null);
  useEffect(() => {
    if (mugFell === null) return;
    lookAt.current = { x: MUG_FLOOR_X + 4, until: performance.now() + 2600 };
    speakUntil.current = performance.now() + 1200;
  }, [mugFell]);

  const tripFrom = useRef(-1e9);
  const tipped = useRef(0);
  const lastTripAge = useRef(-1e9);
  useEffect(() => {
    if (!shelfAt || shelfAt === tipped.current) return;
    tipped.current = shelfAt;
    tripFrom.current = performance.now();
  }, [shelfAt]);
  const zoom = useRef({ next: 0, turn: -1e9, first: 23 });
  const bird = useRef(-1e9);
  const shootingStar = useRef(-1e9);
  const windowLightTouchedAt = useRef(-1e9);
  const windowTaps = useRef({ count: 0, last: -1e9, constellationUntil: -1e9, sunCatcherUntil: -1e9 });
  const enteredBox = useRef<number | null>(null);
  const bedNestUntil = useRef(-1e9);
  const fallingLeaf = useRef(-1e9);
  const plantTaps = useRef({ count: 0, last: -1e9, rainUntil: -1e9, rainbowUntil: -1e9, bloomUntil: -1e9 });
  const photoGlint = useRef(-1e9);
  const photoTaps = useRef({ count: 0, last: -1e9, memoryUntil: -1e9 });
  const mugSteamedAt = useRef(-1e9);
  const mugTaps = useRef({ count: 0, last: -1e9, glowUntil: -1e9 });
  const giftGlint = useRef(-1e9);
  const giftTaps = useRef({ count: 0, last: -1e9, wishUntil: -1e9 });
  const bedTaps = useRef({ count: 0, last: -1e9, dreamUntil: -1e9, scene: "fish" as DreamScene });
  const catTaps = useRef({ count: 0, last: -1e9, chorusUntil: -1e9 });
  const floorPress = useRef<{ x: number; y: number; at: number; active: boolean } | null>(null);
  const laser = useRef({ x: GW / 2, y: FLOOR + 12, until: -1e9 });
  const laserTrail = useRef<{ x: number; y: number; at: number }[]>([]);
  const roomTour = useRef({ seen: new Set<string>(), partyUntil: -1e9 });
  const doorTaps = useRef({ count: 0, last: -1e9, noteUntil: -1e9 });
  const auroraUntil = useRef(-1e9);
  const summonUntil = useRef(-1e9);
  const secretBoxUntil = useRef(-1e9);
  const playedLeftOut = useRef<string | null>(null);
  const leftOutUntil = useRef(-1e9);
  const toyPlay = useRef<ToyPlay | null>(null);
  const treatUntil = useRef(-1e9);
  const music = useRef({ until: -1e9, x: GW / 2 });
  const bubbleGame = useRef<{
    startedAt: number;
    seeds: BubbleSeed[];
    popped: Set<number>;
    completedAt: number;
    lastPop: { x: number; y: number; at: number } | null;
  }>({
    startedAt: -1e9,
    seeds: [],
    popped: new Set(),
    completedAt: -1e9,
    lastPop: null,
  });
  const pianoGame = useRef({
    until: -1e9,
    center: GW / 2,
    lastKey: -1,
    lastAt: -1e9,
    history: [] as number[],
    rewardUntil: -1e9,
  });
  const constellation = useRef({
    found: new Set<ConstellationKey>(collectionKey ? constellationProgress(collectionKey).found : []),
    flight: null as { fromX: number; fromY: number; startedAt: number } | null,
    rewardUntil: -1e9,
  });
  const nameCall = useRef<NameCall | null>(null);
  const slowBlink = useRef({ until: -1e9, answered: false, greeted: 0 });
  const warmSpot = useRef<number | null>(null);
  const rainHeard = useRef(-1e9);
  const chattered = useRef(-1);
  const wasWalking = useRef(false);
  const belled = useRef(-1e9);
  const wetPaws = useRef(-1e9);
  const nextPrint = useRef(-1e9);
  const prints = useRef<{ x: number; y: number; at: number; side: number }[]>([]);
  const doorShutFrom = useRef({ at: 0, from: 0 });

  const brushRun = useRef(0);
  const brushAt = useRef({ started: -1e9, last: -1e9 });

  const petting = useRef(false);
  const petDepth = useRef(0);
  const toldVoice = useRef(-1);
  const catBox = useRef<ReturnType<typeof catComfort.catTouchBounds> | null>(null);
  const boopUntil = useRef(-1e9);
  const camRef = useRef(0);
  const viewportRef = useRef(VW);
  const propIntent = useRef<string | null>(null);
  const poked = useRef<{ key: string; at: number } | null>(null);
  const lookAt = useRef<{ x: number; until: number } | null>(null);

  const near = useRef(0);
  const companionDepth = useRef(0);
  const catX = useRef<number | null>(null);
  const bounce = useRef(0);
  const lastNudge = useRef(nudge);
  const speakUntil = useRef(0);
  const callCat = useRef(() => {
    if (latest.current.hideSeek || latest.current.sharedGame) return;
    const now = performance.now();
    nameCall.current = startNameCall(
      now,
      catX.current ?? GW / 2,
      sceneFor(latest.current.clock, Date.now(), latest.current.mood),
      latest.current.dreamContext?.trait,
    );
    latest.current.onFound?.("herName");
    speakUntil.current = now + 1200;
    play("purr");
    // Both of them having called her is what earns this, so it stays rare once earned.
    if (latest.current.bothCalledHer && Math.random() < 1 / 3) {
      summonUntil.current = now + SUMMON_MS;
    }
  });

  useEffect(() => {
    if (!onProps) return;
    const cv = ref.current;
    if (!cv) return;

    onProps(
      PROPS.map((p) => ({ key: p.key, label: PROP_LABELS[p.key] ?? p.key })),
      (key) => activateProp(cv, key, camRef.current, viewportRef.current, propIntent),
      (key) => {
        highlight.current = key;
      },
      callCat.current,
    );
  }, [onProps]);

  useEffect(() => {
    if (nudge !== lastNudge.current) {
      lastNudge.current = nudge;
      bounce.current = 1;
      speakUntil.current = performance.now() + 1700;
    }
  }, [nudge]);

  const playedPoke = useRef(0);
  useEffect(() => {
    if (!pokedByThem || pokedByThem.at === playedPoke.current) return;
    playedPoke.current = pokedByThem.at;
    const now = performance.now();
    poked.current = { key: pokedByThem.what, at: now };
    const prop = PROPS.find((q) => q.key === pokedByThem.what);
    if (prop) lookAt.current = { x: prop.x + prop.sp.w / 2, until: now + 2400 };
  }, [pokedByThem]);

  const playedReach = useRef(0);
  useEffect(() => {
    if (!reachedTogether || reachedTogether.at === playedReach.current) return;
    playedReach.current = reachedTogether.at;
    const now = performance.now();
    const prop = PROPS.find((q) => q.key === reachedTogether.what);
    if (prop) {
      lookAt.current = { x: prop.x + prop.sp.w / 2, until: now + 3200 };
    }
    bounce.current = 1;
    speakUntil.current = now + 1600;
    play("twinkle");
    latest.current.onFound?.("reached");
  }, [reachedTogether]);

  const seenDoodle = useRef<string | null | undefined>(undefined);
  const glanceUntil = useRef(0);
  const admireUntil = useRef(0);
  useEffect(() => {
    const first = seenDoodle.current === undefined;
    const changed = seenDoodle.current !== doodle;
    seenDoodle.current = doodle;
    if (first || !changed || doodle === null) return;
    glanceUntil.current = performance.now() + GLANCE_MS;
    lookAt.current = { x: FRAME_CENTRE, until: glanceUntil.current };
    admireUntil.current = performance.now() + ADMIRE_MS;
  }, [doodle]);

  const mothSwipe = useRef({ visit: -1, at: -Infinity });
  useEffect(() => {
    if (playedLeftOut.current === leftOut) return;
    playedLeftOut.current = leftOut;
    if (!leftOut) return;
    const now = performance.now();
    const ms = leftOut === "treat" ? TREAT_MS : TOY_MS[leftOut];
    if (leftOut === "treat") treatUntil.current = now + ms;
    else toyPlay.current = { kind: leftOut, start: now };
    leftOutUntil.current = now + ms;
    play("purr");
  }, [leftOut]);

  const stayDepth = useRef(0);
  const bellyFound = useRef(false);
  const stayPurred = useRef(false);
  const watchDoorUntil = useRef(0);
  useEffect(() => {
    if (watchDoorAt === null) return;
    watchDoorUntil.current = performance.now() + WATCH_DOOR_MS;
    lookAt.current = { x: DOOR_CENTRE, until: watchDoorUntil.current };
  }, [watchDoorAt]);

  useEffect(() => {
    const cv = ref.current!;
    const events = new window.AbortController();
    const signal = events.signal;
    const g = cv.getContext("2d")!;
    const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = motionPreference.matches;
    let inView = true;
    let interrupted = false;
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            inView = entry?.isIntersecting ?? true;
            if (!inView) {
              interrupted = true;
              latest.current.capture.invalidate();
            }
          });
    observer?.observe(cv);
    let minute = -1,
      zone = "";
    document.addEventListener(
      "visibilitychange",
      () => {
        interrupted = true;
      },
      { signal },
    );
    let lunar: ReturnType<typeof moonPhase>;
    let season: ReturnType<typeof seasonFor>;
    let seasonalPlant: ReturnType<typeof seasonalPlantColors>;

    let cam = 0;
    let viewport = VW;
    const raster: RasterView = { scale: 6, camera: cam, width: viewport, layer: null };
    const painter = roomPainter(g, raster, roomArt);
    const { px, rect, blit } = painter;
    const paintHidePeek = createHidePeek();
    const paintStride = createStridePainter();
    const advance = createWalk();
    const idleAt = createCatIdle();
    const moments = createCatMoments();
    const laserHunt = createLaserHunt();
    const story = new RoomStory();
    const climate = new RoomWeather();
    window.addEventListener("mrrp:petal", story.shakePetal, { signal });

    const box = cv.parentElement;
    let visit: { double: boolean; waiting: boolean; expires: number; peekUntil: number } | null = null;
    let lastTap = -Infinity;
    const visitBox = (now: number, double: boolean) => {
      visit = { double, waiting: latest.current.waiting, expires: now + 4000, peekUntil: 0 };
      bedNestUntil.current = 0;
    };
    let repaint = true;
    let lastDrawing = latest.current.inkData.revision;
    let refit = 0;
    const fit = () => {
      cancelAnimationFrame(refit);
      const wide = box ? box.clientWidth : cv.getBoundingClientRect().width;
      const sizing = latest.current.fitData;
      const fitted = geometry.fitRoom(wide, innerHeight, devicePixelRatio, sizing.reserve, sizing.compact);
      if (!fitted) {
        refit = requestAnimationFrame(fit);
        return;
      }
      raster.scale = fitted.scale;
      repaint = true;
      viewport = raster.width = viewportRef.current = fitted.viewport;
      latest.current.capture.invalidate();
      photoAnchor(cv);
      cv.width = fitted.width;
      cv.height = fitted.height;
      cv.style.width = `${cv.width / fitted.ratio}px`;
      cv.style.height = `${cv.height / fitted.ratio}px`;
      box?.style.setProperty("--room-width", cv.style.width);
      box?.style.setProperty("--room-height", cv.style.height);
      box?.style.setProperty("--room-viewport", String(viewport));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box ?? cv);
    addEventListener("resize", fit, { signal });

    const ptr = {
      x: GW / 2,
      y: FLOOR + 10,
      in: false,
      stillX: GW / 2,
      stillY: FLOOR + 10,
      stillSince: performance.now(),
    };
    let roomCodeAt = 0;
    let typedRoomCode = "";
    let pointer: number | null = null;
    let brushPressed = false;
    const gridAt = (e: PointerEvent) => geometry.roomPoint(e, cv.getBoundingClientRect(), cam, viewport);
    const onMove = (e: PointerEvent) => {
      if (pointer !== null && pointer !== (e.pointerId ?? 0)) return;
      const { x: nextX, y: nextY } = gridAt(e);
      if (Math.hypot(nextX - ptr.stillX, nextY - ptr.stillY) > 1.2) {
        ptr.stillX = nextX;
        ptr.stillY = nextY;
        ptr.stillSince = performance.now();
        slowBlink.current.answered = false;
      }
      if (brushPressed && latest.current.brushing) {
        const distance = catComfort.brushTravel(catBox.current, ptr, { x: nextX, y: nextY });
        if (distance > 0) catComfort.recordBrush(brushAt.current, performance.now());
        brushRun.current = distance > 0 ? brushRun.current + distance : 0;
        while (brushRun.current >= BRUSH_RUN) {
          brushRun.current -= BRUSH_RUN;
          latest.current.onStroke?.();
        }
      }
      ptr.x = nextX;
      ptr.y = nextY;
      ptr.in = true;
      const press = floorPress.current;
      const now = performance.now();
      if (!press && now > (lookAt.current?.until ?? 0) - 200) {
        lookAt.current = { x: Math.max(6, Math.min(GW - 6, nextX)), until: now + 700 };
      }
      if (press && now - press.at >= 460) {
        if (!press.active) {
          press.active = true;
          speakUntil.current = now + 850;
          play("mrrp");
        }
        laser.current = {
          x: Math.max(10, Math.min(GW - 10, ptr.x)),
          y: Math.max(FLOOR + 3, Math.min(GH - 4, ptr.y)),
          until: now + 260,
        };
        const trail = laserTrail.current;
        if (!trail.length || now - trail[trail.length - 1]!.at > 55) {
          trail.push({ x: laser.current.x, y: laser.current.y, at: now });
          if (trail.length > 9) trail.shift();
        }
        lookAt.current = { x: laser.current.x, until: laser.current.until };
      }
    };
    const endTouch = () => {
      pointer = null;
      brushPressed = false;
      brushRun.current = 0;
      if (petting.current) latest.current.onHold?.(false);
      petting.current = false;
    };
    const onLeave = () => {
      endTouch();
      ptr.in = false;
      boopUntil.current = -1e9;
      slowBlink.current.answered = false;
      if (floorPress.current?.active) laser.current.until = performance.now() + LASER_RELEASE_MS;
      floorPress.current = null;
      lookAt.current = null;
      poked.current = null;
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || e.isPrimary === false || pointer !== null) return;
      pointer = e.pointerId ?? 0;
      cv.focus({ preventScroll: true });
      const { x, y } = gridAt(e);
      const intended = propIntent.current;
      if (latest.current.hideSeek) {
        if (latest.current.role === "him" && latest.current.hideSeek.phase === "hiding")
          latest.current.onTouch?.(intended ?? roomTargetAt(x, y)?.key ?? "floor");
        return;
      }
      ptr.x = x;
      ptr.y = y;
      ptr.in = true;
      const game = bubbleGame.current;
      const bubbleElapsed = performance.now() - game.startedAt;
      if (!intended && bubbleElapsed >= 0 && bubbleElapsed < BUBBLE_GAME_MS && game.completedAt < 0) {
        const bubbleHit = game.seeds.findIndex((seed, index) => {
          if (game.popped.has(index)) return false;
          const bubble = bubbleMomentAt(seed, bubbleElapsed, reduce);
          return bubble !== null && Math.hypot(x - bubble.x, y - bubble.y) <= 5;
        });
        if (bubbleHit >= 0) {
          const now = performance.now();
          const bubble = bubbleMomentAt(game.seeds[bubbleHit]!, bubbleElapsed, reduce)!;
          game.popped.add(bubbleHit);
          game.lastPop = { x: bubble.x, y: bubble.y, at: now };
          lookAt.current = { x: bubble.x, until: now + 1100 };
          bounce.current = 1;
          play("brush");
          if (game.popped.size === game.seeds.length) {
            game.completedAt = now;
            catTaps.current.chorusUntil = now + BUBBLE_REWARD_MS;
            latest.current.onFound?.("bubbles");
            speakUntil.current = now + 1200;
            play("purr");
          }
          return;
        }
      }
      const piano = pianoGame.current;
      if (!intended && performance.now() < piano.until) {
        const key = pianoKeyAt(pianoKeys(piano.center), x, y);
        if (key !== null) {
          const now = performance.now();
          const melody = advancePawMelody(piano.history, key);
          piano.history = melody.history;
          piano.lastKey = key;
          piano.lastAt = now;
          lookAt.current = { x, until: now + 900 };
          bounce.current = 1;
          playPianoNote(key);
          if (melody.complete) {
            piano.rewardUntil = now + PIANO_REWARD_MS;
            latest.current.onFound?.("piano");
            speakUntil.current = now + 1100;
            play("purr");
          }
          return;
        }
      }
      const boxIsHere =
        !latest.current.sharedGame &&
        (latest.current.boxOut || latest.current.box || performance.now() < secretBoxUntil.current);
      const hit = roomTargetAt(x, y, boxIsHere, intended);
      const b = catBox.current;
      if (
        !intended &&
        hit?.key !== "box" &&
        b &&
        x >= b.x0 - 2 &&
        x <= b.x1 + 2 &&
        y >= b.y0 - 2 &&
        y <= b.y1 + 3
      ) {
        const now = performance.now();
        if (latest.current.role === "him") {
          brushPressed = latest.current.brushing;
          if (!brushPressed) {
            if (catComfort.touchResponse(b, { x, y }).nose) boopUntil.current = now + 650;
            petting.current = true;
            latest.current.onHold?.(true);
            latest.current.onPet?.(true);
          }
        } else if (latest.current.role === "her") latest.current.onPoke?.();
        else {
          bounce.current = 1;
          speakUntil.current = now + 1100;
          play("mrrp");
        }
        if (latest.current.role) {
          const taps = catTaps.current;
          taps.count = now - taps.last < 1200 ? taps.count + 1 : 1;
          taps.last = now;
          if (taps.count >= 3) {
            taps.chorusUntil = now + PURR_CHORUS_MS;
            taps.count = 0;
            speakUntil.current = now + 1250;
            play("mrrp");
          }
        }
        return;
      }
      if (
        !intended &&
        latest.current.shelfDown &&
        x >= MUG_FLOOR_X - 3 &&
        x < MUG_FLOOR_X + 11 &&
        y >= MUG_FLOOR_Y - 3 &&
        y < MUG_FLOOR_Y + 7
      ) {
        poked.current = { key: "shelf", at: performance.now() };
        lookAt.current = { x: MUG_FLOOR_X + 4, until: performance.now() + 2400 };
        latest.current.onTidy?.();
        return;
      }
      if (!intended && latest.current.gift && x >= 14 && x < 24 && y >= FLOOR + 13 && y < FLOOR + 22) {
        const now = performance.now();
        giftGlint.current = now;
        speakUntil.current = now + 800;
        lookAt.current = { x: 19, until: performance.now() + 1900 };
        const taps = giftTaps.current;
        taps.count = now - taps.last < 1200 ? taps.count + 1 : 1;
        taps.last = now;
        if (taps.count >= 2) {
          taps.wishUntil = now + GIFT_WISH_MS;
          taps.count = 0;
          play("twinkle");
        } else {
          play("mrrp");
        }
        return;
      }
      if (hit?.key === "door" || hit?.key === "bed") {
        lastTap = -Infinity;
        visit = null;
      }
      let rainStarted = false;
      if (hit?.key === "window") {
        const now = performance.now();
        const scene = sceneFor(
          latest.current.clock,
          Date.now(),
          latest.current.mood,
          latest.current.together,
          latest.current.spot,
        );
        if (latest.current.windowLight && latest.current.role) {
          windowLightTouchedAt.current = now;
          windowTaps.current.count = 0;
          latest.current.onWindowLight?.();
          play("glint");
          return;
        }
        if (lightMode(scene.lightPhase) === "night") {
          shootingStar.current = now;
          const taps = windowTaps.current;
          taps.count = now - taps.last < 1400 ? taps.count + 1 : 1;
          taps.last = now;
          if (taps.count >= 2) {
            taps.constellationUntil = now + CONSTELLATION_MS;
            taps.count = 0;
            if (latest.current.role && !latest.current.windowLight) {
              windowLightTouchedAt.current = now;
              latest.current.onWindowLight?.();
            }
          }
        } else {
          bird.current = now;
          play("chirp");
          const taps = windowTaps.current;
          taps.count = now - taps.last < 1400 ? taps.count + 1 : 1;
          taps.last = now;
          if (taps.count >= 2) {
            taps.sunCatcherUntil = now + SUN_CATCHER_MS;
            taps.count = 0;
            if (latest.current.role && !latest.current.windowLight) {
              windowLightTouchedAt.current = now;
              latest.current.onWindowLight?.();
            }
          }
        }
      }
      if (hit?.key === "plant") {
        const now = performance.now();
        fallingLeaf.current = now;
        const taps = plantTaps.current;
        taps.count = now - taps.last < 1650 ? taps.count + 1 : 1;
        taps.last = now;
        if (taps.count >= 3) {
          taps.rainUntil = now + RAIN_MS;
          taps.rainbowUntil = taps.rainUntil + RAINBOW_MS;
          taps.bloomUntil = taps.rainbowUntil + PLANT_BLOOM_MS;
          taps.count = 0;
          rainStarted = true;
        }
      }
      if (hit?.key === "frame" && latest.current.framed) {
        const now = performance.now();
        photoGlint.current = now;
        const taps = photoTaps.current;
        taps.count = now - taps.last < 1200 ? taps.count + 1 : 1;
        taps.last = now;
        if (taps.count >= 2) {
          taps.memoryUntil = now + PHOTO_MEMORY_MS;
          taps.count = 0;
          play("twinkle");
        } else {
          play("shutter");
        }
      }
      if (hit?.key === "box" && boxIsHere) {
        const now = performance.now();
        const double = now - lastTap < 1250;
        lastTap = double ? -Infinity : now;
        visitBox(now, double);
        speakUntil.current = now + (double ? 1100 : 800);
        play(double ? "twinkle" : "mrrp");
      }
      if (hit?.key === "bed") {
        const now = performance.now();
        bedNestUntil.current = now + 8000;
        const taps = bedTaps.current;
        taps.count = now - taps.last < 1300 ? taps.count + 1 : 1;
        taps.last = now;
        if (taps.count >= 2) {
          taps.dreamUntil = now + BED_DREAM_MS;
          taps.count = 0;
          play("settle");
          const context = latest.current.dreamContext;
          if (context) {
            const dream = dreamOf(context, now);
            taps.scene = dream.scene;
            latest.current.onDream?.(dream);
          }
        }
      }
      if (hit?.key === "shelf" && !latest.current.shelfDown) {
        const now = performance.now();
        mugSteamedAt.current = now;
        const taps = mugTaps.current;
        taps.count = now - taps.last < 1200 ? taps.count + 1 : 1;
        taps.last = now;
        if (taps.count >= 2) {
          taps.glowUntil = now + MUG_GLOW_MS;
          taps.count = 0;
          play("twinkle");
        }
      }
      if (hit?.key === "door") {
        const now = performance.now();
        speakUntil.current = now + 900;
        const taps = doorTaps.current;
        taps.count = now - taps.last < 1250 ? taps.count + 1 : 1;
        taps.last = now;
        if (taps.count >= 2) {
          taps.noteUntil = now + DOOR_NOTE_MS;
          taps.count = 0;
          play("thump");
        } else {
          play("mrrp");
        }
      }
      if (hit) {
        const activeCollectionKey = latest.current.collectionKey;
        if (activeCollectionKey && (CONSTELLATION_KEYS as readonly string[]).includes(hit.key)) {
          const now = performance.now();
          const progress = collectConstellationStar(activeCollectionKey, hit.key as ConstellationKey);
          if (progress.discovered) {
            constellation.current.found = new Set(progress.found);
            constellation.current.flight = {
              fromX: hit.x + hit.w / 2,
              fromY: hit.y + hit.h / 2,
              startedAt: now,
            };
            lookAt.current = { x: hit.x + hit.w / 2, until: now + STAR_FLIGHT_MS };
            speakUntil.current = now + 900;
            play("twinkle");
            if (progress.justCompleted) {
              constellation.current.rewardUntil = now + CONSTELLATION_REWARD_MS;
              catTaps.current.chorusUntil = now + PURR_CHORUS_MS;
              speakUntil.current = now + 1400;
              bounce.current = 1;
              play("purr");
              latest.current.onFound?.("constellation");
            }
          }
        }
        if ((ROOM_TOUR_KEYS as readonly string[]).includes(hit.key)) {
          const tour = roomTour.current;
          tour.seen.add(hit.key);
          if (tour.seen.size === ROOM_TOUR_KEYS.length) {
            const now = performance.now();
            tour.seen.clear();
            tour.partyUntil = now + ROOM_TOUR_MS;
            catTaps.current.chorusUntil = now + PURR_CHORUS_MS;
            speakUntil.current = now + 1200;
            play("twinkle");
            latest.current.onFound?.("roomTour");
          }
        }
        poked.current = { key: hit.key, at: performance.now() };
        latest.current.onTouch?.(hit.key);
        lookAt.current = {
          x: rainStarted ? WINDOW_CENTER_X : hit.x + hit.w / 2,
          until: performance.now() + (rainStarted ? 4200 : 2400),
        };
      }
      if (!hit && y >= FLOOR) {
        floorPress.current = { x, y, at: performance.now(), active: false };
        lookAt.current = { x, until: performance.now() + 900 };
        poked.current = { key: "floor", at: performance.now() };
        latest.current.onTouch?.("floor");
      }
    };
    const onUp = (e: PointerEvent) => {
      if (pointer !== (e.pointerId ?? 0)) return;
      endTouch();
      ptr.in = true;
      const press = floorPress.current;
      floorPress.current = null;
      if (!press || performance.now() - press.at < 460) return;
      if (press.active) {
        laser.current.until = performance.now() + LASER_RELEASE_MS;
        lookAt.current = { x: laser.current.x, until: laser.current.until };
        return;
      }
      laser.current = {
        x: Math.max(10, Math.min(GW - 10, press.x)),
        y: Math.max(FLOOR + 3, Math.min(GH - 4, press.y)),
        until: performance.now() + LASER_CHASE_MS,
      };
      lookAt.current = { x: laser.current.x, until: laser.current.until };
      speakUntil.current = performance.now() + 850;
      play("mrrp");
    };
    const onCancel = (e: PointerEvent) => {
      if (pointer === (e.pointerId ?? 0)) onLeave();
    };
    const onKey = (e: KeyboardEvent) => {
      if (latest.current.hideSeek || latest.current.sharedGame) return;
      if (e.key === "Enter" && latest.current.role === "him") {
        e.preventDefault();
        if (latest.current.brushing) {
          catComfort.recordBrush(brushAt.current, performance.now());
          latest.current.onStroke?.();
        } else latest.current.onPet?.();
        return;
      }
      if (ROOM_CODE.includes(e.key)) e.preventDefault();
      const expected = ROOM_CODE[roomCodeAt];
      roomCodeAt = e.key === expected ? roomCodeAt + 1 : e.key === ROOM_CODE[0] ? 1 : 0;
      if (roomCodeAt === ROOM_CODE.length) {
        const now = performance.now();
        const scene = sceneFor(
          latest.current.clock,
          Date.now(),
          latest.current.mood,
          latest.current.together,
          latest.current.spot,
        );
        if (lightMode(scene.lightPhase) === "night") {
          auroraUntil.current = now + AURORA_MS;
        } else {
          windowTaps.current.sunCatcherUntil = now + AURORA_MS;
          bird.current = now;
        }
        play("twinkle");
        latest.current.onFound?.("aurora");
        speakUntil.current = now + 1000;
        roomCodeAt = 0;
      }

      if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
        const typed = typeLetter(typedRoomCode, e.key, catCallCode(latest.current.look.name));
        typedRoomCode = typed.buffer;
        const now = performance.now();
        switch (typed.fired) {
          case "herName":
            callCat.current();
            break;
          case "mrrp":
            catTaps.current.chorusUntil = now + PURR_CHORUS_MS;
            speakUntil.current = now + 1250;
            latest.current.onFound?.("mrrp");
            play("purr");
            break;
          case "summon":
            summonUntil.current = now + SUMMON_MS;
            latest.current.onFound?.("summon");
            speakUntil.current = now + 1000;
            play("chirp");
            break;
          case "box":
            secretBoxUntil.current = now + SECRET_BOX_MS;
            latest.current.onFound?.("box");
            visitBox(now, false);
            lookAt.current = { x: BOX_X + 5, until: now + 2200 };
            speakUntil.current = now + 950;
            bounce.current = 1;
            play("thump");
            break;
          case "yarn":
            toyPlay.current = { kind: "yarn", start: now };
            latest.current.onFound?.("yarn");
            speakUntil.current = now + 900;
            bounce.current = 1;
            play("brush");
            break;
          case "treat":
            treatUntil.current = now + TREAT_MS;
            latest.current.onFound?.("treat");
            lookAt.current = { x: TREAT_X, until: now + TREAT_MS };
            speakUntil.current = now + 900;
            bounce.current = 1;
            play("settle");
            break;
          case "catnip":
            toyPlay.current = { kind: "catnip", start: now };
            latest.current.onFound?.("catnip");
            speakUntil.current = now + 1100;
            bounce.current = 1;
            play("chirp");
            break;
          case "music":
            music.current = { until: now + MUSIC_MS, x: catX.current ?? GW / 2 };
            latest.current.onFound?.("music");
            speakUntil.current = now + 950;
            bounce.current = 1;
            play("jingle");
            break;
          case "mouse":
            toyPlay.current = { kind: "mouse", start: now };
            latest.current.onFound?.("mouse");
            speakUntil.current = now + 1100;
            bounce.current = 1;
            play("chirp");
            break;
          case "bubbles":
            bubbleGame.current = {
              startedAt: now,
              seeds: bubbleSeeds(catX.current ?? GW / 2),
              popped: new Set(),
              completedAt: -1e9,
              lastPop: null,
            };
            latest.current.onFound?.("bubbles");
            speakUntil.current = now + 1050;
            bounce.current = 1;
            play("twinkle");
            break;
          case "piano":
            pianoGame.current = {
              until: now + PIANO_MS,
              center: catX.current ?? GW / 2,
              lastKey: -1,
              lastAt: -1e9,
              history: [],
              rewardUntil: -1e9,
            };
            latest.current.onFound?.("piano");
            speakUntil.current = now + 950;
            bounce.current = 1;
            play("twinkle");
            break;
          case "stars":
            // Typing it always spends the code. Finding every star is what makes it do anything.
            if (constellation.current.found.size === CONSTELLATION_KEYS.length) {
              constellation.current.rewardUntil = now + CONSTELLATION_REWARD_MS;
              catTaps.current.chorusUntil = now + PURR_CHORUS_MS;
              speakUntil.current = now + 1200;
              bounce.current = 1;
              play("twinkle");
              latest.current.onFound?.("constellation");
            }
            break;
        }
      } else if (!ROOM_CODE.includes(e.key)) {
        typedRoomCode = "";
      }
    };
    cv.addEventListener("pointermove", onMove, { signal });
    cv.addEventListener("pointerleave", onLeave, { signal });
    cv.addEventListener("pointerdown", onDown, { signal });
    window.addEventListener("pointerup", onUp, { signal });
    window.addEventListener("blur", onLeave, { signal });
    window.addEventListener("offline", onLeave, { signal });
    document.addEventListener("visibilitychange", onLeave, { signal });
    window.addEventListener("pointercancel", onCancel, { signal });
    cv.addEventListener("keydown", onKey, { signal });

    let raf = 0;
    let lastFrame = -Infinity;
    motionPreference.addEventListener?.(
      "change",
      (event) => {
        reduce = event.matches;
        repaint = true;
        if (reduce) {
          steps.current = [];
          steppedFrom.current = null;
          mothSwipe.current.at = -Infinity;
          zoom.current.turn = -Infinity;
          if (toyPlay.current) toyPlay.current.still = true;
          floorPress.current = null;
          laser.current.until = -Infinity;
          laserTrail.current = [];
          bounce.current = 0;
        }
      },
      { signal },
    );

    const frame = (t: number) => {
      const input = latest.current;
      const exporting = input.capture.pending();
      const changed = repaint || exporting || lastDrawing !== input.inkData.revision;
      if (!changed && (!inView || (reduce && t - lastFrame < 250))) {
        raf = requestAnimationFrame(frame);
        return;
      }
      repaint = false;
      const delta = Number.isFinite(lastFrame) ? t - lastFrame : 16;
      const elapsed = Math.min(250, delta);
      const returningToView = interrupted || !inView || document.hidden;
      const resuming = delta > 1000 || interrupted;
      interrupted = false;
      if (resuming) {
        steppedFrom.current = null;
        zoom.current.next = 0;
      }
      lastFrame = t;
      const nowMs = Date.now();
      const nowMinute = Math.floor(nowMs / 60000);
      const zoneChanged = zone !== input.clock.tz;
      if (minute !== nowMinute || zoneChanged) {
        zone = input.clock.tz;
        minute = nowMinute;
        const date = new Date(nowMs);
        lunar = moonPhase(date);
        season = seasonFor(date, zone);
        seasonalPlant = seasonalPlantColors(season);
      }
      const openAt = input.doorOpenAt;
      let doorProg: number;
      if (openAt) {
        doorProg = Math.min(3, ((nowMs - openAt) / 260) * 3);
        doorShutFrom.current = { at: nowMs, from: doorProg };
      } else {
        const since = nowMs - doorShutFrom.current.at;
        doorProg = Math.max(0, doorShutFrom.current.from * (1 - since / 900));
      }

      const camBase =
        viewport >= GW
          ? (GW - viewport) / 2
          : Math.max(
              0,
              Math.min(GW - viewport, Math.round(((catX.current ?? GW / 2) - viewport / 2) * 2) / 2),
            );
      const pull = doorProg / 3;
      cam = raster.camera = Math.round((camBase * (1 - pull) + Math.min(camBase, 2) * pull) * 2) / 2;
      if (camRef.current !== cam) box?.style.setProperty("--room-camera", String(cam));
      camRef.current = cam;
      const L = input.look;
      const hourly = decorateScene(
        sceneFor(input.clock, nowMs, input.mood, input.together, input.spot, input.sky, input.expectAt),
        input.decor,
      );
      const sc = input.waiting ? { ...hourly, catX: DOOR_X, atDoor: true, sleepy: 0.1 } : hourly;
      const beamX = Math.round(sc.beam * GW);

      const outside = input.sky;
      const state = input.signals;
      const stitches = state?.stitches;
      const stitched = !!(stitches?.companion || stitches?.cat);
      const suspended = resuming || !inView || document.hidden;
      const weather = climate.at(t, outside, {
        reduce,
        resuming: suspended || zoneChanged,
        magic: t < plantTaps.current.rainUntil,
        season,
        moon: lunar.index,
        paired: story.glowing(t, state),
      });
      const raining = plantTaps.current.rainUntil - t > 0 || outside === "rain";
      const snowing = plantTaps.current.rainUntil - t <= 0 && outside === "snow";
      const overcast = outside === "cloud";
      const dull = raining || snowing || overcast;
      sceneArt.shell(rect, sc);
      const poolScale = sceneArt.poolScale(sc);
      sceneArt.joinery(rect, sc);
      sceneArt.floor(rect, sc, input.monthsOld);

      const { edge: rugEdge, body: rugBody } = rugColors(sc, input.decor);
      const under = rugBody;
      polish.rugSurface(rect, sc, rugBody, rugEdge);

      if (input.spot !== null) {
        const wx = Math.max(41, Math.min(69, Math.round(input.spot * GW)));
        const worn = mixHex(rugBody, sc.beamWarm, 0.26);
        rect(wx - 5, FLOOR + 16, 11, 1, worn);
        rect(wx - 7, FLOOR + 17, 15, 4, worn);
        rect(wx - 5, FLOOR + 21, 11, 1, worn);
      }

      rugPattern(rect, input.decor, rugBody);
      if (!exporting && stitched) rugStitches(rect, rugBody, stitches);
      sceneArt.sunlight(rect, sc, beamX, WINDOW_CENTER_X, dull, weather);
      sceneArt.keepsakes(rect, sc, season, input.monthsOld, input.bothCalledHer);
      const occupied = input.together && input.sitting ? 1 : 0;
      companionDepth.current = reduce
        ? occupied
        : companionDepth.current + (occupied - companionDepth.current) * (1 - 0.96 ** (elapsed * 0.06));
      polish.companionCushion(rect, sc, input.together, companionDepth.current);

      const wy = (row: number) => 4 + 1 + row;

      const tripAge = t - tripFrom.current;
      const trip = shelfTrip(tripAge, lastTripAge.current);
      const gesture = catComfort.activeGesture(input.affection, t, trip.going);
      lastTripAge.current = tripAge;
      if (trip.tips) {
        lookAt.current = { x: MUG_FLOOR_X + 4, until: t + 2200 };
        speakUntil.current = t + 1100;
        bounce.current = 1;
        play("thump");
      }
      const pk = poked.current;
      const shake = (key: string): number => {
        if (reduce || !pk || pk.key !== key) return 0;
        const age = t - pk.at;
        if (age < 0 || age > 620) return 0;
        return Math.round(Math.sin(age / 30) * (1 - age / 620) * 2);
      };
      const floorTap = pk?.key === "floor" && t - pk.at < 420;

      const night = lightMode(sc.lightPhase) === "night";
      const wx = WIN_X + shake("window");
      const rainRemaining = plantTaps.current.rainUntil - t;
      const chasing = toyPlay.current;
      const cueBlocked = !!(
        input.sharedGame ||
        input.hideSeek ||
        trip.going ||
        gesture ||
        petting.current ||
        input.heldByThem ||
        input.petAt !== null ||
        input.brushing ||
        t < boopUntil.current ||
        nameCall.current ||
        visit ||
        floorPress.current?.active ||
        t < laser.current.until ||
        t < music.current.until ||
        t < pianoGame.current.until ||
        t - bubbleGame.current.startedAt < BUBBLE_GAME_MS ||
        t < plantTaps.current.bloomUntil ||
        t < zoom.current.turn + 1250 ||
        t < treatUntil.current ||
        (chasing && t - chasing.start < TOY_MS[chasing.kind])
      );
      const { visitor, bead, cue } = story.frame(climate, state, {
        t,
        now: nowMs,
        role: input.role,
        sky: outside,
        suspended,
        blocked: cueBlocked,
        night,
        reduced: reduce,
        quiet: !!input.mood || sc.inBed || sc.sleepy >= 0.75,
        windowBusy:
          input.inkData.covered ||
          t - bird.current < BIRD_MS ||
          t - shootingStar.current < STAR_MS ||
          t < windowTaps.current.constellationUntil ||
          t < windowTaps.current.sunCatcherUntil ||
          !!openAt,
        atGlass: Math.abs((catX.current ?? 0) - 68) < 3 && Math.abs(sc.catX - 0.68) < 0.03,
        x: catX.current ?? sc.catX * GW,
        petal: seasonalPlant.detail,
      });
      if (raining && !reduce && rainRemaining > 700 && t > rainHeard.current) {
        rainHeard.current = t + 2100;
        play("rain");
      }

      raster.layer = "window";
      curtains(rect, sc, wx, t, reduce, weather);
      const glass = windowGlass(sc, raining, snowing, weather);
      blit(WINDOW, wx, 4, polish.windowPalette(sc, glass));
      windowSky(rect, sc, wx, glass, dull, lunar.index, t, reduce, weather);

      glassWeather(rect, wx, glass, raining, snowing, t, reduce, weather);
      const atTheGlass = Math.abs(sc.catX - 0.68) < 0.03 && sc.sleepy < 0.5;
      if (night && atTheGlass) {
        const shine = mixHex(glass, L.eyes, 0.42);
        const ear = mixHex(glass, INK, 0.3);
        px(wx + 10, wy(6), shine);
        px(wx + 13, wy(6), shine);
        px(wx + 9, wy(5), ear);
        px(wx + 14, wy(5), ear);
      }

      const cold = season === "winter" ? 1 : weather.snow;
      if (cold) {
        const swell = reduce ? 0.3 : 0.3 + Math.sin(t / 4200) * 0.07;
        const fog = `rgba(230,240,255,${swell * 0.34 * cold})`;
        // Fog glass only; wy(4) and wy(9) are frame bars.
        for (const paneY of [wy(2), wy(7)]) {
          rect(wx + 1, paneY, 7, 2, fog);
          rect(wx + 9, paneY, 7, 2, fog);
        }
        if (atTheGlass) {
          rect(wx + 10, wy(8), 3, 1, glass);
          px(wx + 11, wy(7), glass);
        }
      }
      windowSill(rect, sc, wx, glass, raining, snowing, weather);
      glassSeasons(rect, wx, season, t, reduce || dull);
      paintVisitor(rect, wx, weather, visitor);
      paintBead(rect, wx, bead);
      const birding = !night && t - bird.current < BIRD_MS;
      const starAge = t - shootingStar.current;
      const stargazing = !reduce && night && starAge >= 0 && starAge < STAR_MS;
      const constellating = night && t < windowTaps.current.constellationUntil;
      const sunCatching = !reduce && !night && t < windowTaps.current.sunCatcherUntil;
      if (birding) {
        const hop = reduce ? 0 : Math.floor(t / 380) % 2;
        blit(BIRD, wx + 4 + hop * 3, 10, { w: INK, b: "#8a6a48", o: "#e0a03f" });
        if (!reduce && sc.sleepy < 0.6 && chattered.current !== bird.current && t - bird.current > 500) {
          chattered.current = bird.current;
          play("chatter");
        }
      }
      const rainbowing = !reduce && rainRemaining <= 0 && t < plantTaps.current.rainbowUntil;
      const plantBlooming =
        !reduce && t >= plantTaps.current.rainbowUntil && t < plantTaps.current.bloomUntil;
      paintGlassEffects(painter, wx, t, reduce, {
        night,
        starAge,
        constellationUntil: windowTaps.current.constellationUntil,
        moon: lunar.index,
        auroraUntil: auroraUntil.current,
        windowLight: input.windowLight,
        lightTouchedAt: windowLightTouchedAt.current,
        count: constellation.current.found.size,
        rainRemaining,
        rainbow: rainbowing,
        rainbowUntil: plantTaps.current.rainbowUntil,
      });
      raster.layer = null;
      const drawing = input.inkData.ink;
      lastDrawing = input.inkData.revision;
      const starTarget = Math.max(cam + 12, Math.min(cam + viewport - 12, catX.current ?? WINDOW_CENTER_X));
      paintStarlight(
        painter,
        t,
        reduce,
        constellation.current,
        starTarget,
        WINDOW_CENTER_X,
        sunCatching ? windowTaps.current.sunCatcherUntil : 0,
      );
      if (!exporting) paintWindowArt(rect, drawing, wx, night);
      raster.layer = "shelf";
      rect(79, FLOOR - 23, 18, 2, mixHex(sc.wallBottom, INK, 0.14));
      blit(SHELF, 80 + shake("shelf"), FLOOR - 24, polish.shelfPalette(sc));
      sceneArt.books(rect, sc, shake("shelf"));
      if (!input.shelfDown || trip.mugStillUp) {
        blit(MUG, 84 + shake("shelf"), FLOOR - 29, polish.mugPalette(mugColors(input.decor)));
        const steamAge = t - mugSteamedAt.current;
        if (!reduce && steamAge >= 0 && steamAge < MUG_STEAM_MS) {
          const p = steamAge / MUG_STEAM_MS;
          const a = (1 - p) * 0.55;
          for (let i = 0; i < 2; i++) {
            const sx = 87 + i * 3 + Math.round(Math.sin(t / 180 + i) * 1);
            const sy = FLOOR - 31 - Math.round(p * 7) - i;
            px(sx, sy, `rgba(255,253,235,${a})`);
            px(sx + 1, sy - 1, `rgba(255,253,235,${a * 0.45})`);
          }
        }
        const mugGlowRemaining = mugTaps.current.glowUntil - t;
        if (!reduce && mugGlowRemaining > 0) {
          const a = Math.min(1, mugGlowRemaining / 500);
          // prettier-ignore
          for (const [dx, dy, opacity] of [[-2, -1, 0.18], [5, -2, 0.26], [8, 1, 0.14], [1, -4, 0.16]] as const) {
            px(87 + dx, FLOOR - 28 + dy, `rgba(255,220,157,${a * opacity})`);
          }
        }
      }
      raster.layer = null;
      lightFinish(rect, sc, dull, t, reduce, shake("shelf"), weather);
      {
        const prog = doorProg;
        const dx = 6 + shake("door");
        blit(DOOR_FRAMES[Math.round(prog)] ?? DOOR, dx, FLOOR - 16, polish.doorPalette(sc));
        const ajar = prog / 3;
        if (ajar > 0.05) {
          const cxd = dx + 7;
          for (let i = 0; i < 11; i++) {
            const w = Math.round((7 + i * 1.5) * ajar);
            const glow = ajar * (1 - i / 11) ** 2;
            if (w > 0) rect(cxd - w / 2, FLOOR + i, w, 1, `rgba(255,218,146,${glow * 0.58})`);
          }
        }
      }
      const noteRemaining = doorTaps.current.noteUntil - t;
      if (!reduce && noteRemaining > 0) {
        const p = 1 - noteRemaining / DOOR_NOTE_MS;
        const nx = Math.round(8 + Math.min(1, p * 2.8) * 13);
        const ny = FLOOR + 12;
        const a = Math.min(1, noteRemaining / 500);
        const paper = `rgba(255,248,223,${a})`;
        rect(nx, ny, 6, 4, paper);
        rect(nx, ny, 6, 1, INK);
        rect(nx, ny + 3, 6, 1, INK);
        px(nx, ny + 1, INK);
        px(nx + 5, ny + 2, INK);
        px(nx + 2, ny + 1, `rgba(198,154,99,${a})`);
      }
      rect(18, 14, FRAME.w, FRAME.h, mixHex(sc.wallBottom, INK, 0.12));
      const fx = FRAME_X + shake("frame");
      const drawn = input.doodle;
      if (drawn) {
        blit(FRAME_EMPTY, fx, 12, { w: INK, f: "#c69a63", h: "#cfe0e4" });
        for (let dy = 0; dy < FRAME_HOLE.h; dy++) {
          for (let dx = 0; dx < FRAME_HOLE.w; dx++) {
            const ink = DOODLE_INK[cellAt(drawn, dx, dy)];
            if (ink) px(fx + FRAME_HOLE.x + dx, 12 + FRAME_HOLE.y + dy, ink);
          }
        }
      } else if (input.picture) {
        blit(FRAME_EMPTY, fx, 12, { w: INK, f: "#c69a63", h: "#cfe0e4" });
        paintPhoto(px, fx, input.picture);
      } else if (input.framed) {
        blit(FRAME_CAT, fx, 12, {
          w: INK,
          f: "#c69a63",
          h: "#cfe0e4",
          c: L.fur,
          e: INK,
          n: PINK,
        });
      } else {
        blit(ROOM_ART[input.decor.art], fx, 12, polish.printPalette(sc));
      }
      const glintAge = t - photoGlint.current;
      if (!reduce && input.framed && glintAge >= 0 && glintAge < PHOTO_GLINT_MS) {
        const p = glintAge / PHOTO_GLINT_MS;
        const gx = Math.round(29 + p * 4);
        const gy = Math.round(15 + p * 5);
        const a = 1 - p;
        px(gx, gy, `rgba(255,253,230,${a})`);
        px(gx - 1, gy, `rgba(255,253,230,${a * 0.55})`);
        px(gx + 1, gy, `rgba(255,253,230,${a * 0.55})`);
        px(gx, gy - 1, `rgba(255,253,230,${a * 0.55})`);
        px(gx, gy + 1, `rgba(255,253,230,${a * 0.55})`);
      }
      const memoryRemaining = photoTaps.current.memoryUntil - t;
      if (!reduce && input.framed && memoryRemaining > 0) {
        const p = 1 - memoryRemaining / PHOTO_MEMORY_MS;
        const a = Math.min(1, memoryRemaining / 500);
        for (let i = 0; i < 3; i++) {
          const hx = 21 + i * 4 + Math.round(Math.sin(t / 260 + i) * 1);
          const hy = 11 - Math.round(p * 9) + (i % 2);
          const c = `rgba(240,174,180,${a * (0.8 - i * 0.12)})`;
          px(hx, hy, c);
          px(hx + 2, hy, c);
          px(hx + 1, hy + 1, c);
          px(hx + 1, hy + 2, c);
        }
      }
      const hangingX = 45 + (!reduce ? Math.round(Math.sin(t / 1900)) : 0);
      sceneArt.hangingPlant(rect, sc, hangingX, seasonalPlant.leaf);

      blit(PLANT, 87 + shake("plant"), FLOOR - 13, sceneArt.plantPalette(sc, seasonalPlant.leaf));

      const grown = input.monthsOld;
      sceneArt.newLeaves(rect, sc, seasonalPlant.leaf, grown, shake("plant"), season);
      if (plantBlooming) {
        const a = Math.min(1, (plantTaps.current.bloomUntil - t) / 700);
        const c = `rgba(236,151,169,${a})`;
        px(93, FLOOR - 16, c);
        px(92, FLOOR - 15, c);
        px(94, FLOOR - 15, c);
        px(93, FLOOR - 14, "#e7c75f");
      }
      const leafAge = t - fallingLeaf.current;
      if (!reduce && leafAge >= 0 && leafAge < LEAF_FALL_MS) {
        const p = leafAge / LEAF_FALL_MS;
        const lx = Math.round(93 + Math.sin(p * Math.PI * 2) * 3);
        const ly = Math.round(FLOOR - 16 + p * 22);
        px(lx, ly, seasonalPlant.detail);
        if (season !== "spring" && season !== "winter") {
          px(lx + (p < 0.5 ? 1 : -1), ly + 1, seasonalPlant.leaf);
        }
      }
      rect(13, FLOOR + 23, 22, 2, mixHex(sc.floorNear, INK, 0.18));
      const bedPal = polish.bedPalette(blanketPalette(input.blanket?.key ?? null), sc, weather);
      blit(BED, 24 + shake("bed"), FLOOR + 22, bedPal);
      if (input.blanket?.stripe) {
        const bx = 24 + shake("bed") + BED.ox;
        for (const i of BED_STRIPES) {
          for (let j = 0; j < BED.h; j++) {
            if (BED.rows[j]![i] === "b") px(bx + i, FLOOR + 22 + BED.oy + j, bedPal.d!);
          }
        }
      }

      if (input.cake) {
        const flame = reduce || Math.sin(t / 260) > -0.4 ? "#ffca6b" : "#ffe6a8";
        blit(CAKE, 42, FLOOR + 20, { d: "#e8d3b0", g: "#f0a6b4", r: flame });
      }
      if (input.brought) {
        blit(LEFT_OUT, 24, FLOOR + 22, { r: "#302418", h: "#f0b9c4" });
      }

      if (input.brushed) {
        blit(TUFT, 48, FLOOR + 22, { f: mixHex(L.fur, "#ffffff", 0.25), w: legible(under) });
      }

      if (input.satWith) {
        // 0.13 toward ink was 1.18:1 against the floor it sits on. See legible.ts.
        const dent = legible(under);
        const dentLip = mixHex(sc.floorNear, sc.beamWarm, 0.16);
        rect(36, FLOOR + 21, 9, 1, dentLip);
        rect(35, FLOOR + 22, 11, 2, dent);
        rect(36, FLOOR + 24, 9, 1, dent);
      }

      const g0 = input.gift;
      if (g0) {
        const sp0 = g0 === "leaf" ? GIFT_LEAF : g0 === "cap" ? GIFT_CAP : GIFT_MOTH;
        blit(sp0, 17, FLOOR + 16, { w: INK, g: "#7d9e63", r: "#5d7a46", m: "#b9b3a4", n: "#cbbfa6" });
        const giftAge = t - giftGlint.current;
        if (!reduce && giftAge >= 0 && giftAge < PHOTO_GLINT_MS) {
          const p = giftAge / PHOTO_GLINT_MS;
          const c = `rgba(255,242,184,${1 - p})`;
          const gx = 20 + Math.round(p * 2);
          const gy = FLOOR + 15 - Math.round(p * 3);
          px(gx, gy, c);
          px(gx - 1, gy, c);
          px(gx + 1, gy, c);
          px(gx, gy - 1, c);
          px(gx, gy + 1, c);
        }
        const wishRemaining = giftTaps.current.wishUntil - t;
        if (!reduce && wishRemaining > 0) {
          const p = 1 - wishRemaining / GIFT_WISH_MS;
          const a = Math.min(1, wishRemaining / 500);
          for (let i = 0; i < 4; i++) {
            const sx = 18 + i * 2 + Math.round(Math.sin(t / 230 + i) * 1);
            const sy = FLOOR + 15 - Math.round(p * (8 + i));
            px(sx, sy, `rgba(255,224,150,${a * (0.75 - i * 0.1)})`);
          }
        }
      }
      const boxHere = !input.sharedGame && (input.boxOut || input.box || t < secretBoxUntil.current);
      if (visit && (!boxHere || visit.waiting !== input.waiting || t >= (visit.peekUntil || visit.expires))) {
        visit = null;
        lastTap = -Infinity;
      }
      const headingForBox = boxHere && (!!visit || (!sc.atDoor && (input.box || t < secretBoxUntil.current)));
      if (boxHere) {
        blit(BOX_BACK, BOX_X + shake("box"), BOX_Y, { w: INK, k: "#c69a63", s: "#a97f4d" });
      }

      const roomPartyRemaining = roomTour.current.partyUntil - t;
      if (!reduce && roomPartyRemaining > 0) {
        const p = 1 - roomPartyRemaining / ROOM_TOUR_MS;
        const a = Math.min(1, roomPartyRemaining / 650);
        // prettier-ignore
        const colors = [[240, 174, 180], [255, 227, 155], [169, 207, 145], [174, 191, 232]] as const;
        for (let i = 0; i < 10; i++) {
          const sx = 8 + i * 9 + Math.round(Math.sin(t / 280 + i) * 2);
          const sy = FLOOR + 24 - Math.round(((p + i * 0.13) % 1) * 40);
          const [r, green, b] = colors[i % colors.length]!;
          px(sx, sy, `rgba(${r},${green},${b},${a})`);
          if (i % 3 === 0) px(sx + 1, sy, `rgba(${r},${green},${b},${a * 0.6})`);
        }
      }

      const showingLeftOut = t < leftOutUntil.current;
      const doorBlocks = sc.atDoor && !showingLeftOut;
      if (visit) toyPlay.current = null;
      const playtime = toyPlay.current;
      if (reduce && playtime) playtime.still = true;
      const toy =
        playtime && !doorBlocks && !input.sharedGame && !input.hideSeek
          ? toyAt(playtime, t, catX.current ?? sc.catX * GW)
          : null;
      if (zoom.current.next === 0) zoom.current.next = t + 45_000 + Math.random() * 75_000;
      const busy =
        reduce || sc.atDoor || toy || headingForBox || trip.going || input.sharedGame || input.hideSeek;
      if (busy) zoom.current.turn = -1e9;
      else if (t > zoom.current.next) {
        const from = catX.current ?? GW / 2;
        zoom.current.first = from < GW / 2 ? 77 : 23;
        // Leave the same short pause for the turn wherever the dash started.
        zoom.current.turn = t + 320 + (Math.abs(zoom.current.first - from) * 1000) / 58;
        zoom.current.next = t + 120_000 + Math.random() * 120_000;
      }

      const zooming = t < zoom.current.turn + 1250;
      const nesting = t < bedNestUntil.current && !sc.atDoor && !zooming;
      const laserPlaying = !reduce && !sc.atDoor && (!!floorPress.current?.active || t < laser.current.until);
      const summoning = !reduce && t < summonUntil.current && !sc.atDoor;
      const treating = t < treatUntil.current && !doorBlocks;
      const treatProgress = treating ? 1 - (treatUntil.current - t) / TREAT_MS : 0;
      const musicPlaying = t < music.current.until && !sc.atDoor;
      const musicDancing = musicPlaying && !reduce;
      const bubbleElapsed = t - bubbleGame.current.startedAt;
      const liveBubbles = bubbleGame.current.seeds.flatMap((seed, index) => {
        if (bubbleGame.current.popped.has(index)) return [];
        const moment = bubbleMomentAt(seed, bubbleElapsed, reduce);
        return moment ? [{ ...moment, index }] : [];
      });
      const bubblePlaying = liveBubbles.length > 0 && !sc.atDoor;
      const bubbleTarget = liveBubbles[0] ?? null;
      const bubbleRewarding = t - bubbleGame.current.completedAt < BUBBLE_REWARD_MS;
      const pianoPlaying = t < pianoGame.current.until && !sc.atDoor;
      const pianoKeysNow = pianoPlaying ? pianoKeys(pianoGame.current.center) : [];
      const pianoPawing = pianoPlaying && t - pianoGame.current.lastAt < 520;
      const pianoRewarding = t < pianoGame.current.rewardUntil;
      if (trip.going || catComfort.isReaction(gesture) || input.hideSeek || input.sharedGame)
        nameCall.current = null;
      const call = nameCallAt(nameCall.current, t, GW / 2, reduce);
      const dot = laserHunt(t, laserPlaying ? laser.current : null, catX.current ?? sc.catX * GW);
      const pursuing =
        trip.going || call || bubblePlaying || musicPlaying || input.sharedGame || input.hideSeek
          ? null
          : (dot ?? toy);
      const followingLight = Math.abs(sc.catX - sc.beam) < 0.001;
      if (!followingLight) warmSpot.current = null;
      const shade = season === "summer" ? (sc.beam > 0.5 ? -SUMMER_SHADE : SUMMER_SHADE) : 0;
      const warmSeat = (target: number): number => {
        const held = warmSpot.current;
        if (held === null || Math.abs(target - held) > LEAVING_WARMTH) warmSpot.current = target;
        return (warmSpot.current ?? target) + shade;
      };

      const admiring = t < admireUntil.current;
      let wantX = sc.catX * GW;
      if (trip.going) wantX = SHELF_REACH_X;
      else if (call) wantX = call.x;
      else if (bubblePlaying) wantX = bubbleTarget!.x;
      else if (musicPlaying) wantX = music.current.x;
      else if (pursuing) wantX = pursuing.goal ?? catX.current ?? wantX;
      else if (zooming) wantX = t < zoom.current.turn ? zoom.current.first : GW - zoom.current.first;
      else if (treating) wantX = TREAT_X;
      else if (headingForBox) wantX = BOX_CENTRE;
      else if (nesting) wantX = 24;
      else if (admiring) wantX = FRAME_CENTRE;
      else if (cue?.kind === "welcome" && !cueBlocked && catX.current !== null) wantX = catX.current;
      else if (followingLight) wantX = warmSeat(wantX);
      wantX = input.hideSeek ? 50 : catComfort.gestureTarget(boundCatTarget(wantX), catX.current, gesture);
      if (input.sharedGame && !trip.going)
        wantX = input.sharedGame === "piano" ? cam + Math.max(12, viewport * 0.12) : 50;
      if (catX.current === null)
        catX.current = input.firstEver ? 19 : pursuing ? boundCatTarget(sc.catX * GW) : wantX;
      const hurry = trip.going || !!input.sharedGame || zooming || laserPlaying || bubblePlaying;
      const motion =
        reduce || resuming || input.hideSeek
          ? "still"
          : call
            ? "call"
            : hurry
              ? "hurry"
              : pursuing
                ? pursuing.pace
                : "walk";
      const stride = advance(catX.current, wantX, elapsed, motion);
      catX.current = stride.x;
      const approaching = headingForBox && wantX === BOX_CENTRE && !call && !input.hideSeek;
      if (!approaching || gesture) visit = null;
      const inBox = approaching && stride.x === BOX_CENTRE;
      if (inBox && visit && !visit.peekUntil) visit.peekUntil = t + (visit.double ? 2800 : 1200);
      const peeking = inBox && !!visit;
      const boxPlaying = peeking && !!visit?.double && !reduce;
      if (!call) nameCall.current = null;
      // Keep the camera independent of the private spot; the normal cat stays outside the scene.
      let kx = input.hideSeek ? -1000 : Math.round(stride.x * 2) / 2;

      const m = reduce || trip.going ? null : mothAt(t, beamX);
      const mothVisit = Math.floor(t / MOTH_CYCLE_MS);
      if (
        m &&
        !cue &&
        !cueBlocked &&
        sc.sun > 0.15 &&
        sc.sleepy < 0.5 &&
        mothSwipe.current.visit !== mothVisit &&
        m.presence > 0.6 &&
        Math.abs(m.x - kx) < 7
      ) {
        mothSwipe.current = { visit: mothVisit, at: t };
        play("chirp");
      }
      const swiping = !!m && stride.x === wantX && t - mothSwipe.current.at < SWIPE_MS;

      if (!reduce && call?.pose !== "pounce") {
        if (steppedFrom.current === null) steppedFrom.current = kx;
        else if (Math.abs(kx - steppedFrom.current) >= 4) {
          steps.current.push({ x: kx, at: t });
          steppedFrom.current = kx;
        }
      }
      steps.current = steps.current.filter((p) => t - p.at < STEP_FADE_MS);
      const bedDepth = !inBox && (sc.inBed || nesting) ? Math.max(0, Math.min(6, 11 - Math.abs(kx - 24))) : 0;
      const ky = FLOOR + 19 + bedDepth;

      const want = ptr.in ? Math.max(0, 1 - Math.hypot(ptr.x - kx, ptr.y - (ky - 8)) / 44) : 0;
      near.current += (want - near.current) * (1 - 0.93 ** (elapsed * 0.06));
      const n = near.current;
      const pet = petting.current || input.heldByThem || input.petAt !== null;
      const booped = t < boopUntil.current;
      bounce.current = Math.max(0, bounce.current - elapsed * 0.0012);

      petDepth.current = Math.max(
        0,
        Math.min(1, petDepth.current + elapsed * (pet ? catComfort.PET_DEPTH_PER_MS : -0.00018)),
      );

      stayDepth.current = Math.max(
        0,
        Math.min(1, stayDepth.current + elapsed * (input.staying ? 0.000096 : -0.00024)),
      );
      const staySettled = stayDepth.current > 0.2;
      if (!staySettled) stayPurred.current = false;
      else if (!stayPurred.current) {
        stayPurred.current = true;
        play("purr");
      }

      const flopped = input.together && stayDepth.current > 0.62;
      if (flopped && !bellyFound.current) {
        bellyFound.current = true;
        input.onFound?.("belly");
        play("mrrp");
      }
      if (!input.together || stayDepth.current < 0.2) bellyFound.current = false;
      const settledNow = Math.max(sc.sleepy, petDepth.current, stayDepth.current * 0.75);
      if (Math.abs(settledNow - toldVoice.current) > 0.04) {
        toldVoice.current = settledNow;
        setVoice({ settled: settledNow });
      }

      const quietAndClose = ptr.in && Math.hypot(ptr.x - kx, ptr.y - (ky - 8)) < 15;
      if (!quietAndClose) slowBlink.current.answered = false;
      if (cue || suspended || cueBlocked) slowBlink.current.greeted = watchDoorUntil.current;
      if (cue) slowBlink.current.until = -Infinity;
      if (
        !cue &&
        !pet &&
        quietAndClose &&
        !slowBlink.current.answered &&
        t >= slowBlink.current.until &&
        t - ptr.stillSince >= SLOW_BLINK_WAIT_MS
      ) {
        slowBlink.current.answered = true;
        slowBlink.current.until = t + SLOW_BLINK_MS;
        play("purr");
      }
      const glance = watchDoorUntil.current;
      if (input.together && glance !== slowBlink.current.greeted && t >= glance) {
        slowBlink.current.greeted = glance;
        slowBlink.current.until = Math.max(slowBlink.current.until, glance + SLOW_BLINK_MS);
      }
      const slowBlinking = !reduce && t < slowBlink.current.until;
      const expression = polish.facialMoment(t, input.mood);
      const blink = !reduce && expression.blink;
      const la = lookAt.current;
      const looking = !!la && t < la.until;
      const focused =
        input.eyesOpen ||
        !!call ||
        !!toy ||
        bubblePlaying ||
        bubbleRewarding ||
        pianoPawing ||
        pianoRewarding ||
        (looking && !reduce) ||
        musicPlaying ||
        zooming ||
        laserPlaying ||
        treating ||
        summoning ||
        birding ||
        stargazing ||
        constellating ||
        sunCatching ||
        rainbowing ||
        plantBlooming ||
        peeking;
      const forced = focused || input.doorOpenAt !== null;
      const alert = !sc.pose && sc.sleepy < 0.3 && !sc.inBed;
      const open = forced ? 1 : pet ? 0 : Math.max(sc.eyes, n, alert || catX.current !== wantX ? 1 : 0);
      const awake =
        !call?.eyesClosed && (!slowBlinking || !!pursuing || zooming) && (forced || (open > 0.4 && !blink));
      const posed = open > 0.4;
      const noticing =
        (input.doorOpenAt !== null ||
          t < watchDoorUntil.current ||
          t < glanceUntil.current ||
          birding ||
          stargazing ||
          constellating ||
          sunCatching ||
          rainbowing ||
          plantBlooming ||
          peeking) &&
        posed;
      const reached = pursuing && catX.current === wantX && !gesture ? pursuing : null;
      const pouncing = call
        ? call.pose === "pounce"
        : reached?.pose === "pounce" || (!pursuing && !zooming && !cue && swiping);
      const walking = call ? call.pose === "walk" : catX.current !== wantX && !pouncing;

      if (input.bothCalledHer && walking && !wasWalking.current && !reduce && t > belled.current) {
        belled.current = t + 2600;
        play("bell");
      }
      wasWalking.current = walking;
      const loaf = input.sitting || sc.pose === "loaf" || (!sc.pose && !sc.atDoor && !posed);
      const occupiedNow =
        cueBlocked ||
        walking ||
        pouncing ||
        inBox ||
        admiring ||
        showingLeftOut ||
        laserPlaying ||
        zooming ||
        pianoRewarding ||
        bubbleRewarding ||
        summoning;
      const response = moments(t, cue, {
        x: kx,
        asleep: sc.inBed || sc.sleepy >= 0.75,
        loaf,
        busy:
          occupiedNow ||
          birding ||
          stargazing ||
          constellating ||
          sunCatching ||
          rainbowing ||
          floorTap ||
          (!!input.mood && (cue?.kind === "bird" || cue?.kind === "firefly")),
        reduced: reduce,
        resuming: suspended,
        side: petting.current ? ptr.x - kx : input.heldByThem ? 0 : null,
      });
      const idle = idleAt(t, {
        ...input.exchangeData,
        mood: input.mood,
        company: input.together,
        receiving: showingLeftOut,
        sleepy: sc.sleepy,
        hour: sc.hour,
        loaf,
        nearby: m ? m.x - kx : Math.abs(kx - WINDOW_CENTER_X) < 12 ? WINDOW_CENTER_X - kx : 0,
        reduced: reduce,
        resuming: returningToView,
        busy: !!response || occupiedNow || staySettled || focused || !!openAt,
      });
      const moment = reached?.moment ?? response ?? tuckedPaws(idle);
      if (idle?.action === "treasure" && idle.age === 0) giftGlint.current = t;
      let pose: Pose;
      if (boxPlaying || peeking) pose = "peek";
      else if (moment) pose = moment.pose;
      else if (idle?.action === "stretch" && idle.age > 200 && idle.age < 1480) pose = "stretch";
      else if (pouncing) pose = "pounce";
      else if (walking) pose = "walk";
      else if (reached) pose = reached.pose;
      else if (
        trip.reaching ||
        bubblePlaying ||
        pianoPawing ||
        pianoRewarding ||
        musicDancing ||
        zooming ||
        summoning ||
        (treating && treatProgress < 0.6)
      )
        pose = "play";
      else if (musicPlaying || treating) pose = "sit";
      else if (noticing) pose = "perk";
      else if (flopped) pose = "flop";
      else if (admiring) pose = "sit";
      else if (input.sitting) pose = "loaf";
      else pose = sc.pose ?? (sc.atDoor ? "stand" : posed ? "sit" : "loaf");
      if (!inBox) enteredBox.current = null;
      else enteredBox.current ??= t;
      const entry = inBox && !gesture && !peeking ? boxEntry(t - enteredBox.current!, reduce) : null;
      if (entry) pose = "peek";
      pose = catComfort.gesturePose(call?.pose ?? pose, gesture, t, inBox, reduce);
      const sp = POSES[pose]!;
      const comfort = catComfort.comfortMoment({
        time: t,
        brushAt: brushAt.current,
        petDepth: petDepth.current,
        stayDepth: stayDepth.current,
        side: ptr.x - kx,
        busy: walking || pouncing || boxPlaying || peeking || !!moment,
        reduced: reduce,
        touch: petting.current ? catComfort.touchResponse(catBox.current, ptr) : null,
        affection: gesture,
      });
      kx += comfort.lean + (idle?.lean ?? reached?.lean ?? 0);
      const y =
        ky +
        (entry?.offset ?? 0) -
        (pose === "walk" ? 0 : (call?.lift ?? reached?.lift ?? 0)) -
        comfort.lift -
        (idle?.lift ?? 0) +
        catComfort.bodyOffset(t, {
          reduced: reduce,
          loaf: pose === "loaf" && !moment,
          settled: input.settled,
          bounce: walking || moment ? 0 : bounce.current,
          dancing: musicDancing || pianoRewarding,
          boxPlaying,
          peeking,
          peekUntil: visit?.peekUntil ?? 0,
          gesture,
          inBox,
        });
      if (input.hideSeek) photoAnchor(cv);
      else photoAnchor(cv, kx - cam, y, pose);

      const warmth = weather.clear * sceneArt.catWarmth(sc, kx, sp, beamX, poolScale);
      const sunlit = (c: string) => (warmth > 0.01 ? mixHex(c, sc.beamWarm, warmth) : c);

      const pal = catPalette(
        L,
        moment ? !moment.closed : catComfort.gestureEyes(gesture, awake || booped),
        sunlit,
      );

      if (pianoPlaying) {
        const nextNote = pianoGame.current.history.length;
        for (const key of pianoKeysNow) {
          const pressed = key.index === pianoGame.current.lastKey && t - pianoGame.current.lastAt < 260;
          const fill = pressed ? "#e8a9b5" : key.index % 2 === 0 ? "#f7ead1" : "#efe0c4";
          rect(Math.round(key.x), key.y, key.width, key.height, "#684b32");
          rect(Math.round(key.x) + 1, key.y + 1, key.width - 2, key.height - 2, fill);
          if (key.index === nextNote && !pianoRewarding) {
            const px0 = Math.round(key.x + key.width / 2);
            const py0 = key.y + 5;
            px(px0 - 1, py0, "rgba(104,75,50,.45)");
            px(px0 + 1, py0, "rgba(104,75,50,.45)");
            rect(px0 - 2, py0 + 1, 5, 2, "rgba(104,75,50,.45)");
          }
        }
      }

      polish.cozyLight(rect, sc, kx, ky);
      const restX = Math.round(hourly.catX * GW);
      restingSpot(painter, sc, restX, FLOOR, INK);
      if (sc.moodVisual === "door-light" || sc.moodVisual === "exit-line") {
        const glow = sc.moodVisual === "exit-line" ? "#fff0c4" : mixHex(sc.floorFar, "#ffd58f", 0.72);
        rect(8, FLOOR, 8, 1, glow);
        px(7, FLOOR + 1, glow);
        px(16, FLOOR + 1, glow);
        if (sc.moodVisual === "door-light") {
          px(10, FLOOR + 2, mixHex(sc.floorFar, glow, 0.55));
          px(14, FLOOR + 2, mixHex(sc.floorFar, glow, 0.55));
        }
      } else if (sc.moodVisual === "floor-toys") {
        yarnBall(rect, kx - 12 - (idle?.paw ?? 0), ky - 1, 1);
      }

      for (const step of steps.current) {
        const life = 1 - (t - step.at) / STEP_FADE_MS;
        if (life <= 0) continue;
        const ink = mixHex(sc.floorNear, INK, 0.1 * life);
        px(step.x - 2, ky + 2, ink);
        px(step.x + 2, ky + 2, ink);
        if (!dull) pawDust(rect, step.x, ky, t - step.at, sc.sun);
      }

      const lean = (beamX - WINDOW_CENTER_X) / GW;
      const cast = Math.round(lean * 7 * Math.min(1, sc.sun * 1.4));
      contactShadow(rect, kx, ky, sp.w, ky - y, cast * weather.clear);

      const wag = moment?.wag ?? call?.tail ?? catComfort.tailWag(t, sc.play, n, comfort.tailEase, reduce);
      const showTail = !inBox && pose !== "peek" && pose !== "walk";
      const curl = moment?.curl ?? Math.max(comfort.curl, idle?.curl ?? 0);
      if (showTail && !curledTail(rect, pose, kx, y, curl, wag, pal)) {
        const tail = catComfort.tailAnchor(pose, kx, y);
        blit(TAIL, tail.x, tail.y + wag / 2, pal, tail.flip);
      }
      if (raining && atTheGlass && awake) wetPaws.current = t + WET_PAWS_MS;
      if (walking && t < wetPaws.current && t > nextPrint.current) {
        nextPrint.current = t + 380;
        // Use `ky`: floor prints must not bob with her breathing.
        prints.current.push({ x: kx, y: ky, at: t, side: prints.current.length % 2 });
        if (prints.current.length > 10) prints.current.shift();
      }
      for (const mark of prints.current) {
        const age = (t - mark.at) / PRINT_FADE_MS;
        if (age >= 1) continue;
        const damp = mixHex(sc.floorNear, "#5b6b7a", 0.34 * (1 - age));
        px(mark.x + (mark.side ? -2 : 1), mark.y, damp);
        px(mark.x + (mark.side ? -1 : 2), mark.y, damp);
      }

      const rimOnLeft = beamX > WINDOW_CENTER_X;
      const rim = climate.rim(pal.f, night, warmth, sc.beamWarm);
      const eyes = catComfort.gestureEyes(gesture, booped || (awake && !comfort.softEyes && !idle?.blink));
      const accents = {
        tabby: L.tabby,
        band: input.bothCalledHer ? sunlit(COLLAR_BAND) : null,
        tag: sunlit(COLLAR_TAG),
        rim,
        left: rimOnLeft,
      };
      if (entry?.ears) catBox.current = null;
      else if (moment) {
        catBox.current = paintCatMoment(rect, moment, kx, y, pal, accents);
        climate.chin(rect, pose, kx + moment.dx, y + moment.dy, night);
      } else if (pose === "walk") {
        catBox.current = paintStride(rect, kx, y, pal, stride, {
          ...accents,
          t,
          awake: eyes,
          clearance: Math.min(kx - cam, cam + viewport - kx),
          crossed: booped,
        });
      } else {
        catBox.current = input.hideSeek ? null : catComfort.catTouchBounds(pose, kx, y);
        blit(sp, kx, y, pal);
        climate.chin(rect, pose, kx, y, night);
        if (input.bothCalledHer) {
          const c = COLLAR[pose];
          rect(kx + c.dx, y + c.dy, c.w, 1, sunlit(COLLAR_BAND));
          px(kx + c.tag, y + c.dy, sunlit(COLLAR_TAG));
        }
        if (rim) paintRim(rect, roomArt(sp), kx, y, rim, rimOnLeft);
      }
      if (!moment && pose === "loaf" && !reduce && stayDepth.current > 0.34 && awake) {
        const beat = Math.floor(t / KNEAD_BEAT_MS) % 2;
        const paws = y + sp.oy + KNEAD.y;
        rect(kx + sp.ox + KNEAD.left, paws - (beat ? 1 : 0), KNEAD.w, 1, L.furDk);
        rect(kx + sp.ox + KNEAD.right, paws - (beat ? 0 : 1), KNEAD.w, 1, L.furDk);
      }

      const at = pursuing ? pursuing.x : looking ? la!.x : m && sc.sun > 0.15 ? m.x : ptr.in ? ptr.x : null;
      const gaze = pose === "stand" || at === null ? 0 : Math.sign(at - kx) * (Math.abs(at - kx) > 4 ? 1 : 0);
      if (!moment && !entry?.ears && pose !== "walk")
        paintCatEyes(rect, pose, kx, y, pal, {
          awake: eyes,
          innocent: gesture?.kind === "innocent",
          crossed: booped,
          wink: !reduce && awake && expression.wink && !forced && !walking && idle?.action !== "groom",
          gaze: idle?.gaze || gaze,
        });
      if (call?.listen) listeningEar(rect, kx + sp.ox, y + sp.oy, call.listen, pal);
      if (entry?.ears) boxEars(rect, kx, BOX_Y + 3, entry.ears, pal);
      catComfort.paintGesture(rect, pose, kx, y, pal, gesture, t, reduce, inBox);
      paintIdle(rect, pose, kx, y, pal, idle);

      if (pose === "loaf" && !inBox && !sc.atDoor && Math.abs(kx - restX) <= 1) {
        cover(painter, sc, restX, y, INK);
      }
      if (sc.moodVisual === "paper") {
        for (let i = 0; i < 6; i++) {
          const drift = reduce ? 0 : Math.round(Math.sin(t / 240 + i * 1.7) * 3);
          const lift = reduce ? i % 3 : Math.round(Math.abs(Math.sin(t / 330 + i)) * 9);
          const sx = kx - 18 + i * 7 + drift;
          const sy = ky - 2 - lift - (i % 2) * 3;
          const paper = i % 2 ? "#f6e8cc" : "#ead5d2";
          rect(sx, sy, 3, 2, paper);
          px(sx + (i % 2), sy + 1, mixHex(paper, INK, 0.2));
        }
      }

      for (const bubble of liveBubbles) {
        const bx = Math.round(bubble.x);
        const by = Math.round(bubble.y);
        const edge = `rgba(165,215,232,${bubble.presence * 0.9})`;
        const shine = `rgba(255,255,245,${bubble.presence})`;
        px(bx - 2, by - 1, edge);
        px(bx - 2, by, edge);
        px(bx - 1, by - 2, edge);
        px(bx + 1, by - 2, edge);
        px(bx + 2, by - 1, edge);
        px(bx + 2, by, edge);
        px(bx - 1, by + 2, edge);
        px(bx, by + 2, edge);
        px(bx + 1, by + 1, edge);
        px(bx - 1, by - 1, shine);
        if (Math.floor(t / 280 + bubble.index) % 2 === 0) px(bx, by - 2, shine);
      }
      const lastPop = bubbleGame.current.lastPop;
      if (lastPop && t - lastPop.at < 520) {
        const progress = (t - lastPop.at) / 520;
        const radius = 2 + Math.round(progress * 5);
        const alpha = 1 - progress;
        const sparkle = `rgba(255,245,188,${alpha})`;
        px(Math.round(lastPop.x - radius), Math.round(lastPop.y), sparkle);
        px(Math.round(lastPop.x + radius), Math.round(lastPop.y), sparkle);
        px(Math.round(lastPop.x), Math.round(lastPop.y - radius), sparkle);
        px(Math.round(lastPop.x), Math.round(lastPop.y + radius), sparkle);
      }
      if (bubbleRewarding) {
        const remaining = bubbleGame.current.completedAt + BUBBLE_REWARD_MS - t;
        const fade = Math.min(1, remaining / 500);
        for (let i = 0; i < 5; i++) {
          const angle = i * ((Math.PI * 2) / 5) + (reduce ? 0 : t / 850);
          const hx = Math.round(kx + Math.cos(angle) * 15);
          const hy = Math.round(y - 7 + Math.sin(angle) * 9);
          const heart = `rgba(232,120,140,${fade})`;
          px(hx, hy, heart);
          px(hx + 2, hy, heart);
          rect(hx - 1, hy + 1, 5, 1, heart);
          rect(hx, hy + 2, 3, 1, heart);
          px(hx + 1, hy + 3, heart);
        }
      }
      if (pianoRewarding) {
        const remaining = pianoGame.current.rewardUntil - t;
        const fade = Math.min(1, remaining / 600);
        for (let i = 0; i < 6; i++) {
          const progress = reduce ? i / 6 : (1 - remaining / PIANO_REWARD_MS + i / 6) % 1;
          const nx = Math.round(kx - 15 + i * 6 + Math.sin(t / 260 + i) * (reduce ? 0 : 2));
          const ny = Math.round(y - 4 - progress * 18);
          const note =
            i % 2 === 0
              ? `rgba(232,169,181,${fade * (1 - progress * 0.5)})`
              : `rgba(255,232,143,${fade * (1 - progress * 0.5)})`;
          px(nx, ny, note);
          px(nx, ny + 1, note);
          px(nx + 1, ny, note);
          if (i % 2 === 0) px(nx + 2, ny - 1, note);
        }
      }

      if (call) paintNameCall(rect, call, kx + 8, y + sp.oy);
      if (boxHere) {
        const front = BOX_X + shake("box");
        blit(BOX_FRONT, front, BOX_Y + 3, { w: INK, k: "#d8ab72" });
        parcel(rect, front, BOX_Y + 3);
        if (boxPlaying) {
          const bx = BOX_X + shake("box");
          rect(bx + 4, BOX_Y + 3, 3, 2, L.fur);
          rect(bx + 13, BOX_Y + 3, 3, 2, L.fur);
          px(bx + 4, BOX_Y + 3, INK);
          px(bx + 6, BOX_Y + 3, INK);
          px(bx + 13, BOX_Y + 3, INK);
          px(bx + 15, BOX_Y + 3, INK);
          const remaining = visit!.peekUntil - t;
          const fade = Math.min(1, remaining / 450);
          for (let i = 0; i < 5; i++) {
            const phase = (t / 430 + i * 0.73) % 1;
            const fx = bx + 2 + i * 4 + Math.round(Math.sin(t / 180 + i) * 2);
            const fy = BOX_Y + 2 - Math.round(phase * 12);
            px(fx, fy, `rgba(255,238,190,${fade * (1 - phase)})`);
          }
        }
      }

      if (laserPlaying) {
        const age = 1 - (laser.current.until - t) / LASER_CHASE_MS;
        const lx = Math.round(laser.current.x + Math.sin(t / 130) * 1);
        const ly = Math.round(laser.current.y + Math.sin(t / 180) * 1);
        px(lx, ly, "#ff6b6b");
        px(lx + 1, ly, "rgba(255,161,161,.7)");
        if (age < 0.78) px(lx - 1, ly + 1, "rgba(255,116,116,.35)");
      }
      if (!reduce && laserTrail.current.length > 0) {
        laserTrail.current = laserTrail.current.filter((point) => t - point.at < 520);
        for (const point of laserTrail.current) {
          const opacity = Math.max(0, 1 - (t - point.at) / 520) * 0.42;
          px(Math.round(point.x), Math.round(point.y), `rgba(255,107,107,${opacity})`);
        }
      }
      const activeMood = input.mood;
      const moodRight = restX + 11;
      if (activeMood === "lonely") {
        rect(7, FLOOR + 16, 5, 2, "#84646b");
        px(8, FLOOR + 15, "#a47b7b");
        rect(12, FLOOR + 17, 5, 2, "#6f5964");
        px(13, FLOOR + 16, "#94737a");
      } else if (activeMood === "feral") {
        const leafHop = reduce ? 0 : Math.round(Math.abs(Math.sin(t / 150)) * 2);
        px(moodRight + 2, FLOOR + 17 - leafHop, "#6f925b");
        px(moodRight + 3, FLOOR + 16 - leafHop, "#8cab69");
        px(moodRight + 4, FLOOR + 17 - leafHop, "#5f824e");
        px(moodRight + 1, FLOOR + 18 - leafHop, "#8f7657");
      } else if (activeMood === "horny") {
        rect(19, FLOOR + 20, 5, 1, mixHex(sc.floorNear, INK, 0.2));
        rect(19, FLOOR + 17, 4, 3, "#bd8897");
        px(18, FLOOR + 16, "#dbabb6");
        px(23, FLOOR + 19, "#946270");
        px(24, FLOOR + 18, "#946270");
        px(25, FLOOR + 17, "#946270");
      }

      // Only the cat goes behind BOX_FRONT; otherwise the box hides floor treats.
      if (input.shelfDown && !trip.mugStillUp) {
        blit(MUG_DOWN, MUG_FLOOR_X, MUG_FLOOR_Y, polish.mugPalette(mugColors(input.decor)));
      }
      if (treating) {
        const ty = FLOOR + 18;
        if (treatProgress < 0.68) {
          const wiggle = reduce ? 0 : Math.round(Math.sin(t / 95));
          rect(TREAT_X - 2, ty - 1, 5, 3, "#d78761");
          px(TREAT_X - 3, ty + wiggle, "#d78761");
          px(TREAT_X + 3, ty - wiggle, "#d78761");
          px(TREAT_X, ty, "#f2b47e");
        } else {
          px(TREAT_X - 3, ty + 1, "#c87958");
          px(TREAT_X + 2, ty, "#d99a6f");
          px(TREAT_X + 4, ty + 1, "#c87958");
        }
      }
      if (toy) paintToy(rect, toy, kx, ky);
      if (treating && treatProgress > 0.7 && !reduce) {
        const heartProgress = ((treatProgress - 0.7) / 0.3) % 1;
        const hx = kx + 7;
        const hy = Math.round(y - 7 - heartProgress * 8);
        const alpha = Math.sin(heartProgress * Math.PI);
        const hc = `rgba(232,120,140,${alpha})`;
        px(hx, hy, hc);
        px(hx + 2, hy, hc);
        rect(hx - 1, hy + 1, 5, 1, hc);
        rect(hx, hy + 2, 3, 1, hc);
        px(hx + 1, hy + 3, hc);
      }
      if (musicPlaying) {
        const noteCount = reduce ? 2 : 4;
        for (let i = 0; i < noteCount; i++) {
          const np = reduce ? 0.45 + i * 0.12 : (t / 1050 + i / noteCount) % 1;
          const nx = kx - 14 + i * 9 + Math.round(Math.sin(t / 260 + i) * (reduce ? 0 : 2));
          const ny = Math.round(y - 2 - np * 15);
          const alpha = reduce ? 0.7 : Math.sin(np * Math.PI);
          const nc = i % 2 === 0 ? `rgba(126,102,181,${alpha})` : `rgba(232,120,140,${alpha})`;
          rect(nx, ny, 2, 2, nc);
          rect(nx + 1, ny - 4, 1, 5, nc);
          if (i % 2 === 0) px(nx + 2, ny - 4, nc);
        }
      }
      if (floorTap) {
        const age = (t - pk!.at) / 420;
        px(Math.round(ptr.x), FLOOR + 1, `rgba(255,239,183,${1 - age})`);
      }

      if (m && sc.sun > 0.15) {
        const dodge = swiping
          ? Math.round(Math.sin(((t - mothSwipe.current.at) / SWIPE_MS) * Math.PI) * 6)
          : 0;
        const mx = Math.round(m.x),
          my = Math.round(m.y) - dodge;
        const flap = Math.sin(t / 90) > 0 ? 1 : 0;
        const a2 = 0.35 + m.presence * 0.65;
        px(mx, my, `rgba(246,234,208,${a2})`);
        px(mx - 1, my - flap, `rgba(232,214,180,${a2})`);
        px(mx + 1, my - flap, `rgba(232,214,180,${a2})`);
      }

      if (pet) {
        const p = reduce ? 0.25 : (t / 1100) % 1;
        const hy = Math.round(y + sp.oy - 4 - p * 10);
        const hx = kx + 8;
        const c = `rgba(232,120,140,${1 - p})`;
        px(hx, hy, c);
        px(hx + 2, hy, c);
        rect(hx - 1, hy + 1, 5, 1, c);
        rect(hx, hy + 2, 3, 1, c);
        px(hx + 1, hy + 3, c);
      }

      if (sc.sparkle && !reduce) {
        for (let i = 0; i < 3; i++) {
          const p = (t / 1600 + i / 3) % 1;
          const sx = kx - 14 + i * 13;
          const sy = Math.round(y + sp.oy - 2 - p * 9);
          const c = `rgba(255,236,150,${Math.sin(p * Math.PI)})`;
          px(sx, sy, c);
          px(sx - 1, sy + 1, c);
          px(sx + 1, sy + 1, c);
          px(sx, sy + 2, c);
        }
      }

      if (summoning) {
        const remaining = summonUntil.current - t;
        const fade = Math.min(1, remaining / 650);
        for (let i = 0; i < 6; i++) {
          const phase = t / (520 + i * 35) + i * 1.7;
          const radius = 10 + (i % 3) * 4;
          const sx = Math.round(kx + Math.cos(phase) * radius);
          const sy = Math.round(y - 7 + Math.sin(phase * 1.35) * (5 + (i % 2) * 3));
          const color = i % 2 === 0 ? `rgba(255,232,143,${fade})` : `rgba(240,174,180,${fade * 0.9})`;
          px(sx, sy, color);
          if (Math.floor(t / 140 + i) % 2 === 0) {
            px(sx - 1, sy, color);
            px(sx + 1, sy, color);
          }
        }
      }

      if (!reduce && sc.sun < 0.1) {
        const f = visitor ? null : fireflyAt(t);
        if (f) {
          const a = 0.35 + Math.abs(Math.sin(t / 420)) * 0.65 * f.presence;
          const fx = Math.round(f.x),
            fy = Math.round(f.y + 14);
          px(fx, fy, `rgba(255,236,140,${a})`);
          px(fx - 1, fy, `rgba(255,222,110,${a * 0.35})`);
          px(fx + 1, fy, `rgba(255,222,110,${a * 0.35})`);
          px(fx, fy - 1, `rgba(255,222,110,${a * 0.35})`);
        }
      }

      if (!input.hideSeek && (birding || t < speakUntil.current) && !reduce) {
        const BW = 21,
          BH = 8;
        const bx = Math.max(1, Math.min(GW - BW - 1, kx + 4));
        const by = y + sp.oy - 12;
        rect(bx + 1, by, BW - 2, BH, WHITE);
        rect(bx, by + 1, BW, BH - 2, WHITE);
        rect(bx + 1, by, BW - 2, 1, INK);
        rect(bx + 1, by + BH - 1, BW - 2, 1, INK);
        rect(bx, by + 1, 1, BH - 2, INK);
        rect(bx + BW - 1, by + 1, 1, BH - 2, INK);
        px(bx + 4, by + BH, WHITE);
        px(bx + 3, by + BH, INK);
        px(bx + 5, by + BH, INK);
        px(bx + 4, by + BH + 1, INK);
        blit(birding ? EK : MRRP, bx + 2, by + 2, { w: INK });
      }

      const twitch = !reduce && awake && t % 13_000 < 220;
      if (!moment && !walking && twitch) {
        px(kx + sp.ox + 4, y + sp.oy, sc.wallTop);
        px(kx + sp.ox + 4, y + sp.oy + 1, L.fur);
      }

      if (!call && sc.sleepy > 0.75 && !awake && !reduce) {
        for (let i = 0; i < 3; i++) {
          const p = (t / 3200 + i / 3) % 1;
          const zx = kx + 13 + Math.round(p * 7);
          const zy = Math.round(y + sp.oy - 1 - p * 12);
          const a2 = Math.sin(p * Math.PI) * 0.75;
          const c = sc.sun > 0.3 ? `rgba(104,72,42,${a2 * 0.9})` : `rgba(255,255,255,${a2})`;
          px(zx, zy, c);
          px(zx + 1, zy, c);
          px(zx + 1, zy + 1, c);
          px(zx, zy + 2, c);
          px(zx + 1, zy + 2, c);
        }
      }

      const dreamRemaining = bedTaps.current.dreamUntil - t;
      if (!reduce && dreamRemaining > 0) {
        const p = 1 - dreamRemaining / BED_DREAM_MS;
        const a = Math.min(1, dreamRemaining / 600);
        for (let i = 0; i < 3; i++) {
          const dx = 18 + i * 4 + Math.round(Math.sin(t / 320 + i) * 1);
          const dy = FLOOR + 18 - Math.round(p * (8 + i * 2));
          const c = `rgba(255,239,183,${a * (0.75 - i * 0.12)})`;
          px(dx, dy, c);
          px(dx - 1, dy + 1, c);
          px(dx + 1, dy + 1, c);
          px(dx, dy + 2, c);
        }
        const sx = 18 + 2 * 4;
        const sy = FLOOR + 18 - Math.round(p * 12) - 4;
        const ink = `rgba(120,96,60,${a * 0.8})`;
        if (bedTaps.current.scene === "mouse") {
          px(sx, sy, ink);
          px(sx + 1, sy, ink);
          px(sx + 2, sy + 1, ink);
          px(sx - 1, sy + 1, ink);
        } else if (bedTaps.current.scene === "fish") {
          px(sx, sy, ink);
          px(sx + 1, sy, ink);
          px(sx + 2, sy - 1, ink);
          px(sx + 2, sy + 1, ink);
        } else if (bedTaps.current.scene === "stars") {
          px(sx, sy - 1, ink);
          px(sx + 2, sy, ink);
          px(sx + 1, sy + 2, ink);
        } else if (bedTaps.current.scene === "moth") {
          px(sx, sy, ink);
          px(sx + 2, sy, ink);
          px(sx + 1, sy + 1, ink);
        } else if (bedTaps.current.scene === "piano") {
          px(sx, sy, ink);
          px(sx + 1, sy, ink);
          px(sx + 2, sy, ink);
          px(sx + 1, sy + 1, ink);
        } else if (bedTaps.current.scene === "box") {
          px(sx, sy, ink);
          px(sx + 1, sy, ink);
          px(sx + 2, sy, ink);
          px(sx, sy + 1, ink);
          px(sx + 2, sy + 1, ink);
        } else if (bedTaps.current.scene === "brush") {
          px(sx, sy, ink);
          px(sx + 1, sy + 1, ink);
          px(sx + 2, sy + 2, ink);
        } else {
          px(sx, sy, ink);
          px(sx + 1, sy, ink);
          px(sx, sy + 1, ink);
          px(sx + 1, sy + 1, ink);
        }
      }

      if (pet || sc.purring || slowBlinking || staySettled) {
        const a = pet ? 0.7 + petDepth.current * 0.3 : slowBlinking ? 0.8 : staySettled ? 0.34 : 0.42;
        const purrX = kx + Math.min(10, Math.max(2, (sp.w >> 1) - 3));
        catComfort.paintPurr(px, t, purrX, y + sp.oy, a, reduce);
      }

      const chorusRemaining = catTaps.current.chorusUntil - t;
      if (!reduce && chorusRemaining > 0) {
        const p = 1 - chorusRemaining / PURR_CHORUS_MS;
        const a = Math.min(1, chorusRemaining / 450) * (1 - p * 0.25);
        for (let ring = 0; ring < 3; ring++) {
          const radius = 5 + ring * 5 + Math.round((p * 5 + ring) % 3);
          const c = `rgba(240,174,180,${a * (0.62 - ring * 0.14)})`;
          px(kx - radius, ky + 2, c);
          px(kx + radius, ky + 2, c);
          if (ring < 2) px(kx - radius + 2, ky + 4, c);
        }
      }

      flyingPetal(rect, cue, t, catBox.current, reduce);
      paintHidePeek(rect, input.hideSeek, input.look, t, reduce, input.role);
      // Only a clean frame can satisfy a postcard request. Restore the glass before the browser presents it.
      if (exporting || (!drawing.length && !stitched)) input.capture.painted();
      if (!inView || drawing.length || stitched || highlight.current) input.capture.invalidate();
      if (exporting) {
        paintWindowArt(rect, drawing, wx, night);
        if (stitched) repaint = true;
      }
      paintPropHighlight(rect, highlight.current, t, reduce, boxHere);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      onLeave();
      cancelAnimationFrame(raf);
      ro.disconnect();
      observer?.disconnect();
      cancelAnimationFrame(refit);
      events.abort();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      role="img"
      tabIndex={sharedGame ? -1 : 0}
      aria-keyshortcuts={role === "him" && !hideSeek && !sharedGame ? "Enter" : undefined}
      aria-label={`${hideSeekLabel(hideSeek, role) ?? label} The room has quiet interactive details.`}
      style={{
        display: "block",
        borderRadius: "var(--scene-radius, 12px)",
        imageRendering: "pixelated",
        userSelect: "none",
        touchAction: role === "him" ? "none" : "manipulation",
        cursor: `url("${PAW_CURSOR}") 11 16, pointer`,
      }}
    />
  );
}
