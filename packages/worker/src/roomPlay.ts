import { seatRoles, type SeatPerson } from "./seatAccess.js";
import type { PlayCommand, RoomPlay } from "./types.js";

const ROUND_MS = 120_000;
const BUBBLES = 5;
const NOTES = 3;
const KEYS = 5;

// A key rotation keeps its role. Leaving or releasing a seat clears the round in the same transaction.
type Role = "him" | "her";
type Game = { id: string; until: number } & (
  | { kind: "piano"; first: Role; melody: number[]; answer: number[] }
  | { kind: "bubbles"; popped: (Role | null)[] }
);

const inRange = (n: unknown, limit: number) =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 && n < limit;

export function isPlayCommand(value: unknown): value is PlayCommand {
  if (!value || typeof value !== "object") return false;
  const command = value as Partial<PlayCommand>;
  const round =
    typeof command.round === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(command.round);
  if (command.kind === "start")
    return (command.round === null || round) && (command.game === "piano" || command.game === "bubbles");
  if (!round) return false;
  if (command.kind === "pop") return inRange(command.index, BUBBLES);
  if (command.kind === "tune")
    return (
      Array.isArray(command.notes) &&
      command.notes.length === NOTES &&
      command.notes.every((n) => inRange(n, KEYS))
    );
  return command.kind === "end";
}

export async function active(storage: Pick<DurableObjectTransaction, "get">, now: number) {
  const game = await storage.get<Game>("play");
  return game && game.until > now ? game : null;
}

function complete(game: Game) {
  return game.kind === "piano" ? game.answer.length === NOTES : game.popped.every((owner) => owner !== null);
}

function move(game: Game, player: Role, command: PlayCommand) {
  if (game.kind === "bubbles" && command.kind === "pop" && game.popped[command.index] === null) {
    game.popped[command.index] = player;
    return true;
  }
  if (game.kind !== "piano" || command.kind !== "tune") return false;
  if (player === game.first && !game.melody.length) game.melody = command.notes;
  else if (player !== game.first && game.melody.length && !game.answer.length) game.answer = command.notes;
  else return false;
  return true;
}

export async function play(storage: DurableObjectStorage, me: string, command: PlayCommand) {
  return storage.transaction(async (txn) => {
    const people = (await txn.get<Record<string, SeatPerson>>("people")) ?? {};
    const { him, her } = seatRoles(people);
    if (!him || !her || (me !== him && me !== her) || (await txn.get("deleted"))) return "denied";
    const player = me === him ? "him" : "her";
    const now = Date.now();
    const game = await active(txn, now);
    if (!isPlayCommand(command) || (game?.id ?? null) !== command.round) return "changed";
    if (command.kind === "end") {
      await txn.delete("play");
    } else if (command.kind === "start") {
      if ((game && !complete(game)) || (await txn.get("hideSeek"))) return "changed";
      const round = { id: crypto.randomUUID(), until: now + ROUND_MS };
      await txn.put<Game>(
        "play",
        command.game === "piano"
          ? { ...round, kind: "piano", first: player, melody: [], answer: [] }
          : { ...round, kind: "bubbles", popped: Array(BUBBLES).fill(null) },
      );
    } else {
      if (!game || !move(game, player, command)) return "changed";
      await txn.put("play", { ...game, until: now + ROUND_MS });
    }
    people[me]!.lastSeen = now;
    await txn.put("people", people);
    return "ok";
  });
}

export async function view(
  storage: DurableObjectStorage,
  me: string,
  him: string | null,
  her: string | null,
): Promise<RoomPlay | null> {
  if (!him || !her || (me !== him && me !== her)) return null;
  const now = Date.now();
  const game = await active(storage, now);
  if (!game) return null;
  const owner = (role: Role) => (me === (role === "him" ? him : her) ? "you" : "them");
  const round = { id: game.id, remainingMs: game.until - now };
  return game.kind === "piano"
    ? { ...round, kind: "piano", first: owner(game.first), melody: game.melody, answer: game.answer }
    : { ...round, kind: "bubbles", popped: game.popped.map((role) => role && owner(role)) };
}
