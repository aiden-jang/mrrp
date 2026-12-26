import { env, runInDurableObject } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";
import { refreshForecast, type Weather } from "../src/weather.js";
import { harness } from "./harness.js";

const { id } = harness("weatherinterleave");

describe("sky refreshes", () => {
  it("ignores an old sky and first snow after changing away and back in the same millisecond", async () => {
    const stub = env.ROOM.get(env.ROOM.idFromName(id));
    await runInDurableObject(stub, async (_, { storage }) => {
      const start = Promise.withResolvers<void>();
      const sky = Promise.withResolvers<Response>();
      const forecast = (code: number) => Response.json({ current: { weather_code: code } });
      const ask = () => refreshForecast(storage, "UTC", "https://weather.test/");
      const fetcher = vi
        .fn()
        .mockImplementationOnce(() => {
          start.resolve();
          return sky.promise;
        })
        .mockResolvedValue(forecast(61));
      vi.stubGlobal("fetch", fetcher);
      vi.spyOn(Date, "now").mockReturnValue(1_800_000_000_000);
      try {
        const stale = ask();
        await start.promise;
        await storage.delete("weather");
        await storage.put("clock", { tz: "Australia/Perth" });
        await storage.delete("weather");
        await storage.put("clock", { tz: "UTC" });
        await ask();
        sky.resolve(forecast(71));
        await stale;
        expect((await storage.get<Weather>("weather"))?.sky).toBe("rain");
        expect(await storage.get("firsts")).toEqual({ rain: Date.now() });
      } finally {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
      }
    });
  });

  it("retains the last valid sky after failure and throttles concurrent requests", async () => {
    const stub = env.ROOM.get(env.ROOM.idFromName(id));
    await runInDurableObject(stub, async (_, { storage }) => {
      await storage.put("weather", { sky: "snow", at: 0 });
      const fetcher = vi.fn().mockRejectedValue(new Error("offline"));
      vi.stubGlobal("fetch", fetcher);
      try {
        const ask = () => refreshForecast(storage, "UTC", "https://weather.test/");
        await Promise.all([ask(), ask()]);
        expect(fetcher).toHaveBeenCalledTimes(1);
        expect((await storage.get<Weather>("weather"))?.sky).toBe("snow");
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });
});
