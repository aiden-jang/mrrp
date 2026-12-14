import { hang } from "./album.js";
import { seatRoles, type SeatPerson } from "./seatAccess.js";
import { isGiftId, type KeptGift } from "./gifts.js";
import { findGift, keepsKey, latestGift } from "./keepsakes.js";
import { active } from "./roomPlay.js";
import type { GiftKeepsake, MemoryCommand, RoomView } from "./types.js";

type KeepCommand = Exclude<MemoryCommand, { kind: "hang" }>;
type KeepsView = Pick<RoomView, "displayGift" | "garden" | "duet">;

interface StoredKeeps {
  displayGift?: GiftKeepsake;
  garden?: { flowers: number; wateredByHer: boolean };
  duet?: { round: string; notes: number[]; herFirst: boolean };
}

export function isKeepCommand(value: unknown): value is KeepCommand {
  if (!value || typeof value !== "object") return false;
  const command = value as Partial<KeepCommand>;
  if (command.kind === "display") {
    return (
      isGiftId(command.id) &&
      typeof command.at === "number" &&
      Number.isSafeInteger(command.at) &&
      command.at > 0
    );
  }
  if (command.kind === "duet")
    return (
      typeof command.round === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(command.round)
    );
  return command.kind === "water";
}

async function keep(
  txn: DurableObjectTransaction,
  command: KeepCommand,
  her: string | null,
  asHer: boolean,
): Promise<boolean> {
  if (!her || !isKeepCommand(command)) return false;
  const key = keepsKey(her);
  const saved = (await txn.get<StoredKeeps>(key)) ?? {};
  if (command.kind === "display") {
    const item = await findGift(txn, her, command);
    if (!item) return false;
    saved.displayGift = item;
  } else if (command.kind === "water") {
    const flowers = Math.min(9, (saved.garden?.flowers ?? 0) + 1);
    saved.garden = { flowers, wateredByHer: asHer };
  } else {
    const game = await active(txn, Date.now());
    if (
      game?.kind !== "piano" ||
      game.id !== command.round ||
      game.melody.length !== 3 ||
      game.answer.length !== 3
    )
      return false;
    saved.duet = { round: game.id, notes: [...game.melody, ...game.answer], herFirst: game.first === "her" };
  }
  await txn.put(key, saved);
  return true;
}

export async function keepsView(
  storage: DurableObjectStorage,
  her: string | null,
  asHer: boolean,
): Promise<KeepsView> {
  if (!her) return { displayGift: null, garden: null, duet: null };
  const key = keepsKey(her);
  const values = await storage.get([key, "giftKept"]);
  const { displayGift, garden, duet } = (values.get(key) as StoredKeeps | undefined) ?? {};
  const relative = (hers: boolean) => (hers === asHer ? "you" : "them");
  return {
    displayGift: displayGift ?? latestGift(values.get("giftKept") as KeptGift | undefined, her),
    garden: garden ? { flowers: garden.flowers, by: relative(garden.wateredByHer) } : null,
    duet: duet ? { round: duet.round, notes: duet.notes, first: relative(duet.herFirst) } : null,
  };
}

export function saveMemory(storage: DurableObjectStorage, me: string, command: MemoryCommand) {
  return storage.transaction(async (txn) => {
    if (await txn.get("deleted")) return "denied";
    const people = (await txn.get<Record<string, SeatPerson>>("people")) ?? {};
    const { him, her } = seatRoles(people);
    if ((me !== him && me !== her) || (command.kind !== "hang" && (!him || !her))) return "denied";
    const saved =
      command.kind === "hang" ? await hang(txn, me, command.id) : await keep(txn, command, her, me === her);
    if (!saved) return "changed";
    people[me]!.lastSeen = Date.now();
    await txn.put("people", people);
    return people;
  });
}
