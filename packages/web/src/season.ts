export type Season = "spring" | "summer" | "autumn" | "winter";

// Only zones with a known southern place in the Worker's weather lookup.
const southern = new Set([
  "America/Sao_Paulo",
  "Australia/Perth",
  "Australia/Sydney",
  "Australia/Melbourne",
  "Pacific/Auckland",
  "Africa/Johannesburg",
]);
let last: { tz: string; minute: number; season: Season } | null = null;

export function seasonFor(date: Date, tz = "UTC"): Season {
  const minute = Math.floor(date.getTime() / 60_000);
  if (last?.tz === tz && last.minute === minute) return last.season;
  let month = date.getUTCMonth();
  try {
    month = Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, month: "numeric" }).format(date)) - 1;
  } catch {
    // Unknown room zone. Keep both viewers on the same UTC calendar.
  }
  const season = byMonth(southern.has(tz) ? (month + 6) % 12 : month);
  last = { tz, minute, season };
  return season;
}

function byMonth(month: number): Season {
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  if (month >= 8 && month <= 10) return "autumn";
  return "winter";
}

export function seasonalPlantColors(season: Season): { leaf: string; detail: string } {
  if (season === "spring") return { leaf: "#8eae70", detail: "#efb0ba" };
  if (season === "summer") return { leaf: "#6f9a55", detail: "#4f753c" };
  if (season === "autumn") return { leaf: "#b77743", detail: "#dc9a4d" };
  return { leaf: "#81907a", detail: "#edf0e8" };
}
