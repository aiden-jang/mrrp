import { createExecutionContext, env, waitOnExecutionContext } from "cloudflare:test";
import { expect, it, vi } from "vitest";
import worker from "../src/index.js";
import type { Env } from "../src/env.js";
import { harness, HIM, HER, STRANGER } from "./harness.js";

const h = harness("appsession");
const base = "https://mrrp.aidenjang.com";
const token = "t".repeat(43);
const cookie = "__Host-mrrp-session=" + token + "; platform_session=legacy";
const user = { id: "alice", displayName: "Alice", email: "alice@example.test", emailVerified: true };
const room = "/api/room/" + h.id;
function fixture() {
  let current = user;
  let rejected = false;
  let state = "";
  const service = vi.fn(async (r: Request) => {
    const body = await r.json<Record<string, string>>();
    if (body.clientId !== "mrrp" || r.headers.has("cookie"))
      return Response.json({ error: "INVALID_CLIENT" }, { status: 403 });
    switch (new URL(r.url).pathname) {
      case "/begin":
        if (JSON.stringify(body).includes("private") || JSON.stringify(body).includes("appsession"))
          return new Response(null, { status: 400 });
        state = body.state;
        return Response.json({ request: "r".repeat(43) });
      case "/exchange":
        if (body.state !== state) return Response.json({ error: "INVALID_GRANT" }, { status: 400 });
        return Response.json({ token, expiresAt: new Date(Date.now() + 60000).toISOString() });
      case "/resolve":
        return rejected
          ? Response.json({ error: "INVALID_SESSION" }, { status: 401 })
          : Response.json({ user: current });
      case "/revoke":
        rejected = true;
        return Response.json({ ok: true });
      default:
        return new Response(null, { status: 503 });
    }
  });
  const bindings: Env = {
    ...env,
    APP_SESSIONS: "isolated",
    AUTH_URL: "https://accounts.aidenjang.com",
    ACCOUNTS: { fetch: service },
  };
  async function request(path: string, body?: unknown, credentials = cookie, origin = base) {
    const ctx = createExecutionContext();
    const res = await worker.fetch(
      new Request(base + path, {
        headers: {
          cookie: credentials,
          origin,
          "content-type": "application/json",
          accept: "application/json",
        },
        ...(body !== undefined ? { method: "POST", body: JSON.stringify(body) } : {}),
      }),
      bindings,
      ctx,
    );
    await waitOnExecutionContext(ctx);
    return res;
  }
  return {
    request,
    bindings,
    service,
    state: () => state,
    switchAccount: () => {
      current = { ...user, id: "other" };
    },
  };
}

it("keeps the room link at mrrp and clears only the app login on logout", async () => {
  await h.seat();
  const { request, service, state } = fixture();
  const start = await request("/auth/start", { returnTo: "/r/appsession?private=local#art" }, "");
  expect(start.status).toBe(200);
  expect(await start.json()).toEqual({ request: "r".repeat(43) });
  const binding = start.headers.get("set-cookie")!.split(";")[0]!;
  expect(binding).toContain("__Host-mrrp-login-");
  const callback = await request(
    "/auth/callback?code=" + "c".repeat(43) + "&state=" + state(),
    undefined,
    binding,
  );
  expect(callback.status).toBe(303);
  expect(callback.headers.get("location")).toBe(base + "/r/appsession?private=local#art");
  expect(callback.headers.get("referrer-policy")).toBe("no-referrer");
  expect(callback.headers.get("cache-control")).toBe("no-store");
  expect(callback.headers.get("set-cookie")).toContain("__Host-mrrp-session=");
  expect(callback.headers.get("set-cookie")).not.toContain("Domain=");
  expect((await request("/auth/logout", {}, cookie, "https://worth.aidenjang.com")).status).toBe(403);
  const out = await request("/auth/logout", {});
  expect(out.status).toBe(200);
  expect(out.headers.get("set-cookie")).toContain("__Host-mrrp-session=");
  expect(out.headers.get("set-cookie")).not.toContain("platform_session");
  expect(await (await request("/api/me")).json()).toMatchObject({ mode: "isolated", signedIn: false });
  expect((await h.view(HIM)).seat).toBe(HIM);
  expect(service).toHaveBeenCalledTimes(4);
});

it("keeps anonymous play working but never uses a domain cookie after cutover", async () => {
  await h.seat();
  const { request, service, bindings } = fixture();
  expect(await (await request("/api/me", undefined, "platform_session=legacy")).json()).toEqual({
    mode: "isolated",
    signedIn: false,
    name: null,
  });
  expect(service).not.toHaveBeenCalled();
  bindings.ACCOUNTS = undefined;
  expect((await request("/api/me")).status).toBe(503);
  expect((await request(room + "/link", { me: HIM, action: "link" })).status).toBe(503);
  expect((await request(room + "/tell", { me: HER, mood: "good" })).status).toBe(200);
  expect(await (await request(room + "?me=" + HIM)).json()).toMatchObject({ seat: HIM, linked: false });
  delete bindings.APP_SESSIONS;
  expect((await request("/api/me")).status).toBe(503);
  bindings.APP_SESSIONS = "typo";
  expect((await request("/api/me")).status).toBe(503);
  expect((await request("/auth/start", {})).status).toBe(503);
});

it("requires the current sign-in and room origin for explicit linking, recovery and unlinking", async () => {
  await h.seat();
  const { request, switchAccount, service } = fixture();
  const me = await (await request("/api/me")).json<{ confirmation: string }>();
  expect(me).toEqual({
    mode: "isolated",
    signedIn: true,
    name: "Alice",
    hint: "a•••@example.test",
    confirmation: expect.stringMatching(/^[a-f0-9]{64}$/),
  });
  const intent = { me: HIM, action: "link", confirmation: me.confirmation };
  expect((await request(room + "/link", intent, cookie, "https://worth.aidenjang.com")).status).toBe(403);
  expect((await request(room + "/link", { me: HIM, on: true })).status).toBe(412);
  expect((await request(room + "/link", intent)).status).toBe(200);
  service.mockClear();
  expect(await (await request(room + "?me=" + STRANGER)).json()).toMatchObject({ seat: null, linked: false });
  expect(await (await request(room + "?me=" + HER)).json()).toMatchObject({ seat: HER, linked: false });
  expect(service).not.toHaveBeenCalled();
  const restore = { ...intent, action: "restore", me: STRANGER };
  expect(await (await request(room + "/link", restore)).json()).toEqual({ seat: HIM });
  expect((await request(room + "/link", { ...restore, me: HER })).status).toBe(409);
  switchAccount();
  for (const body of [restore, { ...intent, action: "unlink" }, { ...intent, me: HER }])
    expect((await request(room + "/link", body)).status).toBe(412);
  expect((await h.view(HER)).linked).toBe(false);
  const next = await (await request("/api/me")).json<{ confirmation: string }>();
  expect((await request(room + "/link", { ...intent, confirmation: next.confirmation })).status).toBe(409);
  expect((await h.view(HIM)).linked).toBe(true);
});
