import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("/api/me", () => {
  it("announces legacy mode and no identity when there is no cookie", async () => {
    const r = await SELF.fetch("https://mrrp.test/api/me");
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ mode: "legacy", signedIn: false, name: null });
  });

  it("distinguishes an Accounts outage from a confirmed sign-out", async () => {
    const r = await SELF.fetch("https://mrrp.test/api/me", {
      headers: { cookie: "platform_session=whatever-this-cannot-be-checked" },
    });
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ error: "UNAVAILABLE" });
  });

  it("does not expose isolated start, callback or logout before cutover", async () => {
    for (const path of ["start", "callback", "logout"]) {
      const res = await SELF.fetch("https://mrrp.test/auth/" + path, {
        method: path === "callback" ? "GET" : "POST",
      });
      expect(res.status).toBe(503);
      expect(res.headers.get("cache-control")).toBe("no-store");
      expect(res.headers.get("set-cookie")).toBeNull();
    }
  });
});
