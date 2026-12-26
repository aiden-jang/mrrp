import { describe, expect, it } from "vitest";
import { seasonalPlantColors, seasonFor } from "./season.js";

describe("seasonFor", () => {
  it.each([
    ["2026-04-10", "spring"],
    ["2026-08-10", "summer"],
    ["2026-10-10", "autumn"],
    ["2026-01-10", "winter"],
  ] as const)("places %s in %s", (day, season) => {
    expect(seasonFor(new Date(`${day}T12:00:00`))).toBe(season);
  });

  it("gives every season a distinct plant palette", () => {
    const colors = (["spring", "summer", "autumn", "winter"] as const).map(
      (season) => seasonalPlantColors(season).leaf,
    );
    expect(new Set(colors).size).toBe(4);
  });

  it("uses the room date across leap day and a timezone change in the same minute", () => {
    const now = new Date("2028-02-29T15:01:00Z");
    expect(seasonFor(now, "Asia/Seoul")).toBe("spring");
    expect(seasonFor(now, "America/New_York")).toBe("winter");
    expect(seasonFor(now, "Australia/Sydney")).toBe("autumn");
    expect(seasonFor(now, "Not/AZone")).toBe("winter");
  });

  it("offsets only known southern forecasts and keeps the same month through DST", () => {
    const june = new Date("2026-06-30T16:30:00Z");
    for (const tz of [
      "Australia/Perth",
      "Australia/Melbourne",
      "Pacific/Auckland",
      "Africa/Johannesburg",
      "America/Sao_Paulo",
    ])
      expect(seasonFor(june, tz)).toBe("winter");
    expect(seasonFor(june, "Australia/Brisbane")).toBe("summer");
    for (const hour of [15, 16])
      expect(seasonFor(new Date(Date.UTC(2026, 9, 3, hour, 30)), "Australia/Sydney")).toBe("spring");
  });
});
