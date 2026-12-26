import type { StoredItem } from "./album.js";
import { archive } from "./albumStorage.js";
import type { KeptGift } from "./gifts.js";
import { keepsKey, latestGift, prefixFor } from "./keepsakes.js";
import { DAY_MS, milestoneFor, type OurDay } from "./remembers.js";
import type { StoredKeeps } from "./roomKeeps.js";
import { HER_DAY, seatRoles, type SeatDay, type SeatPerson } from "./seatAccess.js";
import type { Clock, GiftKeepsake, MemoryHint, OpenMemory } from "./types.js";
import { localDayNumber } from "./zone.js";

type Candidate = { hint: MemoryHint; open: OpenMemory };
type Range = { start: number; end: number; reverse: boolean };
const stamp = (at: number) => String(at).padStart(16, "0") + ":";
const within = (at: number, range: Range) => at >= range.start && at < range.end;

// Find the real room midnight, even if the local clock skipped it.
function midnight(day: number, zone: Intl.DateTimeFormat) {
  const date = new Date(day * DAY_MS).toISOString().slice(0, 10);
  let low = (day - 1) * DAY_MS,
    high = (day + 1) * DAY_MS;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (zone.format(mid) < date) low = mid;
    else high = mid;
  }
  return high;
}

function* windows(since: number, today: number, tz: string, earliest: boolean) {
  const zone = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: tz,
  });
  const now = new Date(today * DAY_MS);
  const reverse = !earliest && today % 2 === 0;
  // Each archive has a timestamp index. Bound the search even in a room with years of photos.
  if (!earliest)
    for (let ago = 1; ago <= 4; ago++) {
      const year = now.getUTCFullYear() - ago,
        month = now.getUTCMonth();
      const end = midnight(Date.UTC(year, month + 1, 1) / DAY_MS, zone);
      if (end <= since) break;
      const start = Math.max(since, midnight(Date.UTC(year, month, 1) / DAY_MS, zone));
      yield { start, end, reverse };
    }
  yield { start: since, end: midnight(today, zone), reverse };
}

async function one<T>(txn: DurableObjectTransaction, prefix: string, range: Range) {
  const records = await txn.list<T>({
    start: prefix + stamp(range.start),
    end: prefix + stamp(range.end),
    limit: 1,
    reverse: range.reverse,
  });
  return records.values().next().value;
}

function giftMemory(item: GiftKeepsake): Candidate {
  return {
    hint: { kind: "gift", at: item.at, ref: "g:" + stamp(item.at) + item.id },
    open: { kind: "gift", item },
  };
}

export function lookBack(storage: DurableObjectStorage, me: string, ref?: string) {
  return storage.transaction<MemoryHint | OpenMemory | "denied" | null>(async (txn) => {
    const people = (await txn.get<Record<string, SeatPerson>>("people")) ?? {};
    const { him, her } = seatRoles(people);
    if (!him || !her || (me !== him && me !== her) || (await txn.get("deleted"))) return "denied";
    const tz = (await txn.get<Clock>("clock"))?.tz ?? "America/New_York";
    const now = Date.now(),
      today = localDayNumber(now, tz);
    // His archive survives a change of partner. It is not their new pair's shared past.
    const since = people[her]!.firstSeen + 1;
    if (localDayNumber(since, tz) >= today) return null;
    const day = await txn.get<SeatDay>(HER_DAY);
    const occasion = milestoneFor(people[him]!.firstSeen, now, tz, [
      await txn.get<OurDay>("ourDay"),
      day?.owner === her ? day.day : null,
    ]);
    const earliest = occasion?.kind === "first-week";
    const albums = await Promise.all(
      [him, her].map(async (owner) => ({ owner, saved: await archive(txn, owner) })),
    );
    const latest = latestGift(await txn.get<KeptGift>("giftKept"), her);
    const duet = (await txn.get<StoredKeeps>(keepsKey(her)))?.duet;
    const music: Candidate | null = duet
      ? {
          hint: { kind: "duet", ref: "d:" + duet.round, at: duet.at },
          open: {
            kind: "duet",
            item: {
              round: duet.round,
              notes: duet.notes,
              first: duet.herFirst === (me === her) ? "you" : "them",
            },
          },
        }
      : null;
    // Resolve again on open. A revoked or superseded suggestion never opens a substitute.
    const result = ({ hint, open }: Candidate) => (!ref ? hint : ref === hint.ref ? open : null);
    for (const range of windows(since, today, tz, earliest)) {
      const options: Candidate[] = [];
      for (const { owner, saved } of albums) {
        if (!saved) continue;
        const item = await one<StoredItem>(txn, saved.prefix, range);
        if (item && within(item.at, range))
          options.push({
            hint: { kind: item.kind, ref: "a:" + item.id, at: item.at },
            open: { kind: "album", item: { ...item, mine: owner === me } },
          });
      }
      const gift = await one<GiftKeepsake>(txn, prefixFor(her), range);
      if (gift && within(gift.at, range)) options.push(giftMemory(gift));
      if (latest && within(latest.at, range) && latest.id !== gift?.id) options.push(giftMemory(latest));
      if (music && duet?.at && within(duet.at, range)) options.push(music);
      if (!options.length) continue;
      if (earliest) options.sort((a, b) => a.hint.at! - b.hint.at!);
      return result(options[earliest ? 0 : today % options.length]!);
    }
    return music && !duet?.at ? result(music) : null;
  });
}
