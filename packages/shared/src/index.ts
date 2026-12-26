import type { AlbumItem, MemoryCommand, RoomPhoto, RugStitches } from "./memories.js";
export * from "./memories.js";
import type { WindowStroke, WindowDrawing } from "./windowDrawing.js";
export * from "./windowDrawing.js";
export const DISCOVERY_KEYS = [
  "constellation",
  "roomTour",
  "piano",
  "bubbles",
  "aurora",
  "mrrp",
  "summon",
  "herName",
  "box",
  "yarn",
  "treat",
  "catnip",
  "music",
  "mouse",
  "belly",
  "reached",
] as const;

export type DiscoveryKey = (typeof DISCOVERY_KEYS)[number];

export const BLANKET_KEYS = ["rose", "moss", "honey", "dusk", "cream"] as const;

export type BlanketKey = (typeof BLANKET_KEYS)[number];

export type Sky = "clear" | "cloud" | "rain" | "snow";

export type Action = "pet" | "brush" | "sit" | "photo";

export const ACTIONS = [
  { id: "sit", label: "Sit with her", past: "sat with you a while", mine: "sat with her" },
  { id: "pet", label: "Pet her", past: "petted you", mine: "petted her" },
  { id: "brush", label: "Brush her", past: "brushed you", mine: "brushed her" },
  { id: "photo", label: "Take her photo", past: "took a photo of you", mine: "took her photo" },
] as const satisfies readonly { id: Action; label: string; past: string; mine: string }[];

export type AffectionAction = "ask-pets" | "cancel-pets" | "nuzzle";
export type ReactionAction = "flop" | "hide-face" | "innocent";
export type CatGestureAction = AffectionAction | ReactionAction;
export type CatAct = "shelf" | "box" | "gift" | CatGestureAction;

export type LogAction = Action | Exclude<CatAct, CatGestureAction> | "leaveout" | "boxout";

export const CAT_REACTIONS = [
  { id: "flop", label: "Dramatic flop", mine: "You flopped dramatically.", theirs: "flops dramatically." },
  {
    id: "hide-face",
    label: "Hide your face",
    mine: "You hide your face in your paws.",
    theirs: "hides her face in her paws.",
  },
  {
    id: "innocent",
    label: "Look innocent",
    mine: "You look completely innocent.",
    theirs: "looks completely innocent.",
  },
] as const satisfies readonly { id: ReactionAction; label: string; mine: string; theirs: string }[];

export const CAT_GESTURE_ACTIONS: readonly CatGestureAction[] = [
  "ask-pets",
  "cancel-pets",
  "nuzzle",
  ...CAT_REACTIONS.map((reaction) => reaction.id),
];

export function isCatReaction(value: unknown): value is ReactionAction {
  return CAT_REACTIONS.some((reaction) => reaction.id === value);
}

export interface Affection {
  kind: "ask" | "nuzzle";
  at: number;
  remainingMs: number;
}

export interface CatReaction {
  kind: ReactionAction;
  at: number;
  remainingMs: number;
}

export const PET_REQUEST_MS = 20_000;
export const NUZZLE_MS = 1600;
export const HOLD_RENEW_MS = 10_000;
export const CAT_REACTION_MS = 3600;

export const CAT_ACTS = [
  {
    id: "shelf",
    label: "Knock something off the shelf",
    past: "knocked something off the shelf",
    mine: "knocked something off the shelf",
  },
  { id: "box", label: "Get in the box", past: "got in the box", mine: "got in the box" },
  { id: "gift", label: "Leave him something", past: "left you something", mine: "left him something" },
] as const satisfies readonly { id: CatAct; label: string; past: string; mine: string }[];

export type Treat = "yarn" | "treat" | "catnip";

export const TREATS = [
  { id: "yarn", label: "the yarn", found: "found the yarn you left out" },
  { id: "treat", label: "a treat", found: "found the treat you left out" },
  { id: "catnip", label: "the catnip", found: "got into the catnip you left out" },
] as const satisfies readonly { id: Treat; label: string; found: string }[];

export type Mood = "good" | "tired" | "stressed" | "sad" | "lonely" | "bored" | "feral" | "done" | "horny";

export const MOODS = [
  { id: "good", label: "happy", said: "happy" },
  { id: "tired", label: "tired", said: "tired" },
  { id: "stressed", label: "stressed", said: "stressed" },
  { id: "sad", label: "sad", said: "sad" },
  { id: "lonely", label: "lonely", said: "a bit lonely" },
  { id: "bored", label: "bored", said: "bored" },
  { id: "feral", label: "feral", said: "feeling feral" },
  { id: "done", label: "over it", said: "completely done with today" },
  { id: "horny", label: "flirty", said: "feeling flirty" },
] as const satisfies readonly { id: Mood; label: string; said: string }[];

export interface Cat {
  name: string;
  fur: string;
  furDk: string;
  belly: string;
  eyes: string;
  tabby: boolean;
}

export interface Clock {
  tz: string;
  homeHour: number;
}

export interface Note {
  day: number;
  total: number;
  text: string;
  final: boolean;
}

export interface Visit {
  at: number;
  who: string;
  action: LogAction;
}

// Something she left him. An answer keeps both `aboutDay` and `about`: he can rewrite his notes
// whenever he likes, and the number alone would hang her words off a sentence she never read.
export const GIFTS = [
  { id: "leaf", label: "a leaf", name: "leaf" },
  { id: "cap", label: "a bottle cap", name: "bottle cap" },
  { id: "moth", label: "a moth", name: "moth" },
] as const satisfies readonly { id: Gift; label: string; name: string }[];

// Both sides hold this number. The browser stops her typing past it and the worker cuts anything
// longer, so if they ever disagree her words are lost and nobody is told.
export const LINE_MAX = 140;

// His notes. Both sides hold these too: the worker cuts a long one and drops everything past the
// hundred and twentieth, and the panel counted them for him without saying either.
export const NOTE_MAX = 280;
export const NOTES_KEPT = 120;

// Every POST body, named once. The browser builds from these, so a misspelled field stops the build
// instead of being quietly dropped in the post.
export interface Bodies {
  act: { me: string; action: Action; photo?: RoomPhoto };
  memory: { me: string; command: MemoryCommand };
  blanket: { me: string; key: string; stripe: boolean };
  boxout: { me: string; on: boolean };
  /* A field left out means "leave it alone", not "clear it". Same for `dress`. */
  clock: { me: string; tz?: string; homeHour?: number };
  delete: { me: string; name: string };
  draw: { me: string; cells: string };
  "window-drawing": { me: string; strokes: WindowStroke[] };
  dress: {
    decor?: RoomDecor;
    me: string;
    name?: string;
    fur?: string;
    furDk?: string;
    belly?: string;
    eyes?: string;
    tabby?: boolean;
  };
  found: { me: string; key: string };
  gift: { me: string; gift: Gift; text?: string };
  keepgift: { me: string; giftId: string };
  heract: { me: string; act: CatAct };
  hold: { me: string; on: boolean };
  seek: { me: string; command: HideSeekCommand };
  play: { me: string; command: PlayCommand };
  leave: { me: string };
  leaveout: { me: string; treat: Treat };
  link: { me: string; action: "link" | "unlink" | "restore"; confirmation: string };
  notes: { me: string; notes: string[] };
  ourday: { me: string; month?: number; day?: number; label: string };
  poke: { me: string; what: string };
  recover: { me: string; code: string };
  rotate: { me: string; next: string };
  release: { me: string };
  say: { me: string; text: string; aboutDay?: number; drawing?: string };
  setup: { me: string; cat: Cat; decor: RoomDecor; clock: Clock; notes?: string[] };
  shelf: { me: string };
  settle: { me: string; on: boolean };
  wait: { me: string; on: boolean };
  sit: { me: string; on: boolean };
  tell: { me: string; mood: Mood };
  unsay: { me: string; at: number };
  undelete: { me: string };
  unleave: { me: string };
  "window-light": { me: string };
}

export interface Told2 {
  drawing?: string;
  text: string;
  at: number;
  gift?: Gift;
  aboutDay?: number;
  about?: string;
}

export interface Told {
  mood: Mood;
  at: number;
}

export type Arrival =
  | { kind: "action"; at: number; action: LogAction }
  | { kind: "mood"; at: number; mood: Mood }
  | { kind: "line"; at: number; text: string; gift?: Gift; note?: string; drawing?: string }
  | { kind: "drawn"; at: number; cells: string }
  | { kind: "undrawn"; at: number }
  | { kind: "found"; at: number; what: DiscoveryKey | null }
  | { kind: "kept"; at: number; gift: Gift }
  | { kind: "took"; at: number; treat: Treat }
  | { kind: "brought"; at: number; treat: Treat }
  | { kind: "first"; at: number; what: FirstKey };

export type FirstKey = "snow" | "rain" | "storm" | "held" | "settled";

export type Gift = "leaf" | "cap" | "moth";

export interface GiftKeepsake {
  id: string;
  gift: Gift;
  at: number;
  text?: string;
}

export interface KeepsakePage {
  items: GiftKeepsake[];
  next: string | null;
}

export interface Milestone {
  kind: "anniversary" | "first-week" | "first-month" | "ours";
  years: number;
  label?: string;
}

export interface Personality {
  trait: "petted" | "brushed" | "fed" | "accompanied" | "photographed";
  count: number;
}

export interface SaidSoFar {
  notes: { day: number; text: string; answers: { text: string; at: number; drawing?: string }[] }[];
  total: number;
  lines: { text: string; at: number; gift?: Gift; about?: string; drawing?: string }[];
}

export interface RoomDecor {
  palette: "oat" | "rose" | "moss" | "midnight";
  rug: "plain" | "stripe" | "check";
  art: "fish" | "moon" | "flower";
  mug: "cloud" | "rose" | "ink";
}

export const HIDE_SPOTS = [
  { id: "curtain", prop: "window", place: "behind the curtain" },
  { id: "cushion", prop: "bed", place: "behind the cushion" },
  { id: "cabinet", prop: "shelf", place: "behind the cabinet" },
] as const;
export type HideSpot = (typeof HIDE_SPOTS)[number]["id"];
export interface HideSeek {
  id: string;
  phase: "hiding" | "found";
  checked: HideSpot[];
  spot?: HideSpot;
}
export interface HideSeekCommand {
  kind: "hide" | "search" | "end";
  round: string | null;
  spot?: HideSpot;
}

export type RoomPlay = { id: string; remainingMs: number } & (
  | { kind: "piano"; first: "you" | "them"; melody: number[]; answer: number[] }
  | { kind: "bubbles"; popped: ("you" | "them" | null)[] }
);

export type PlayCommand =
  | { kind: "start"; game: RoomPlay["kind"]; round: string | null }
  | { kind: "tune"; notes: number[]; round: string }
  | { kind: "pop"; index: number; round: string }
  | { kind: "end"; round: string };

export type OpenMemory =
  | { kind: "album"; item: AlbumItem }
  | { kind: "gift"; item: GiftKeepsake }
  | { kind: "duet"; item: NonNullable<RoomView["duet"]> };

export interface RoomView {
  stitches?: RugStitches | null;
  picture?: AlbumItem | null;
  albumRevision?: string | null;
  historyRevision?: string;
  displayGift?: GiftKeepsake | null;
  garden?: { flowers: number; by: "you" | "them" } | null;
  duet?: { round: string; first: "you" | "them"; notes: number[] } | null;
  play?: RoomPlay | null;
  windowDrawing?: WindowDrawing | null;
  hideSeek?: HideSeek | null;
  decor?: RoomDecor;
  cat: Cat;
  clock: Clock;
  youAreHer: boolean;
  youLeft: boolean;
  undoLeaveUntil: number | null;
  theyLeft: { name: string; until: number } | null;
  theyWereTold: string | null;
  catMood: Mood | null;
  catMoodAt: number | null;
  you: string | null;
  them: string | null;
  themLastAt: number | null;
  themHereNow: boolean;
  bothHereNow: boolean;
  framed: boolean;
  box: boolean;
  brought: boolean;
  brushed: boolean;
  satWith: boolean;
  firstEver: boolean;
  monthsOld: number;
  shelfDown: boolean;
  gift: Gift | null;
  giftId?: string | null;
  keptGift?: { gift: Gift; at: number } | null;
  boxOut: boolean;
  heldByThem: boolean;
  affection: Affection | null;
  reaction: CatReaction | null;
  sittingWith: boolean;
  sittingWithYou: boolean;
  settled: boolean;
  waitingAtDoor: boolean;
  pokedByThem: { what: string; at: number } | null;
  reachedTogether: { what: string; at: number } | null;
  forHer: Treat | null;
  expectAt: number | null;
  sky: Sky;
  blanket: { key: BlanketKey; stripe: boolean } | null;
  windowLight: boolean;
  lightsTogether?: boolean;
  lightsRemainingMs?: number;
  seat: string | null;
  linked: boolean;
  recoveryCode: string | null;
  ourDay: { month: number; day: number; label: string } | null;
  herLine: Told2 | null;
  doodle: { cells: string; mine: boolean; at: number } | null;
  note: Note | null;
  noteDay: number | null;
  // He is never shown her note, so `final` never reaches him and the notes could run dry unnoticed.
  sheHasReadAll: boolean;
  notesInAll: number | null;
  theirRecent: Pick<Visit, "at" | "action">[];
  theyCameAfter: boolean;
  arrivals: Arrival[];
  noticed: number;
  waitingForThem: boolean;
  bothCalledHer: boolean;
  awayMs: number | null;
  milestone: Milestone | null;
  personality: Personality | null;
}
