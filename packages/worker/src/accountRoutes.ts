import { Hono } from "hono";
import { accountOf, isolatedSession } from "./accountOf.js";
import type { Env } from "./env.js";
import { isSeatToken, ROOM_RE } from "./seatToken.js";
import type { Untrusted } from "./types.js";
import { privateResponses } from "./privateResponses.js";

export const accountRoutes = new Hono<{ Bindings: Env }>();
accountRoutes.use("/auth/*", privateResponses);

for (const action of ["start", "callback", "logout"] as const) {
  accountRoutes.all("/auth/" + action, async (c) => {
    const auth = isolatedSession(c.env);
    if (!auth) return c.json({ error: "UNAVAILABLE" }, 503);
    const limit = c.env.AUTH_LIMITER;
    const key = action + ":" + (c.req.header("cf-connecting-ip") ?? "local");
    if (limit && !(await limit.limit({ key })).success) return c.json({ error: "RATE_LIMITED" }, 429);
    return auth[action](c.req.raw);
  });
}

accountRoutes.get("/api/me", async (c) => {
  const session = await accountOf(c.req.raw, c.env);
  const mode = c.env.APP_SESSIONS;
  if (session.state === "unavailable") return c.json({ error: "UNAVAILABLE" }, 503);
  if (session.state === "signed-out") return c.json({ mode, signedIn: false, name: null });
  const { name, hint, confirmation } = session;
  return c.json({ mode, signedIn: true, name, hint, confirmation });
});

accountRoutes.post("/api/room/:id/link", async (c) => {
  const id = c.req.param("id");
  const body = (await c.req.json().catch(() => null)) as Untrusted<"link"> | null;
  if (!ROOM_RE.test(id) || !isSeatToken(body?.me)) return c.json({ error: "bad request" }, 400);
  const session = await accountOf(c.req.raw, c.env);
  if (session.state === "unavailable") return c.json({ error: "UNAVAILABLE" }, 503, { "Retry-After": "30" });
  if (session.state === "signed-out") return c.json({ error: "UNAUTHENTICATED" }, 401);
  if (c.req.header("origin") !== new URL(c.req.url).origin)
    return c.json({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  if (body.confirmation !== session.confirmation) return c.json({ error: "ACCOUNT_CHANGED" }, 412);
  const room = c.env.ROOM.get(c.env.ROOM.idFromName(id));
  if (body.action === "restore") {
    const seat = await room.accountSeat(body.me, session.id);
    return seat ? c.json({ seat }) : c.json({ error: "NO_MATCH" }, 409);
  }
  if (body.action !== "link" && body.action !== "unlink") return c.json({ error: "bad request" }, 400);
  const ok = await room.linkAccount(body.me, session.id, body.action === "link");
  return ok ? c.json({ ok: true }) : c.json({ error: "SEAT_CONFLICT" }, 409);
});
