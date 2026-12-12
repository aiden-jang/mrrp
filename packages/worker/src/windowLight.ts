import { seatRoles, type SeatPerson } from "./seatAccess.js";

const TOGETHER_MS = 60_000;

export interface WindowLight {
  from: string;
  at: number;
}

export async function touch(storage: DurableObjectStorage, me: string) {
  return storage.transaction(async (txn) => {
    const people = (await txn.get<Record<string, SeatPerson>>("people")) ?? {};
    const { him, her } = seatRoles(people);
    if ((me !== him && me !== her) || (await txn.get("deleted"))) return null;
    const now = Date.now();
    // Retrying a lost confirmation must not undo the pair or start a second timer.
    if (((await txn.get<number>("lightsTogether")) ?? 0) > now) return people;
    const current = await txn.get<WindowLight>("windowLight");
    if (current?.from === me) return people;
    const other = me === him ? her : him;
    if (other && current?.from === other) {
      await txn.delete("windowLight");
      await txn.put("lightsTogether", now + TOGETHER_MS);
    } else {
      await txn.delete("lightsTogether");
      await txn.put<WindowLight>("windowLight", { from: me, at: now });
    }
    people[me]!.lastSeen = now;
    await txn.put("people", people);
    return people;
  });
}

export async function view(storage: DurableObjectStorage, other: string | null) {
  if (!other) return { windowLight: false, lightsTogether: false, lightsRemainingMs: 0 };
  const records = await storage.get<WindowLight | number>(["windowLight", "lightsTogether"]);
  const light = records.get("windowLight");
  const until = records.get("lightsTogether");
  const lightsRemainingMs = typeof until === "number" ? Math.max(0, until - Date.now()) : 0;
  return {
    windowLight: typeof light === "object" && light.from === other,
    lightsTogether: lightsRemainingMs > 0,
    lightsRemainingMs,
  };
}
