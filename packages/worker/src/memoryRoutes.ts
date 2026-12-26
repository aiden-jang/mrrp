import { Hono } from "hono";
import { isAlbumId, isRoomPhoto } from "./album.js";
import type { Env } from "./env.js";
import { isKeepCommand } from "./roomKeeps.js";
import { isSeatToken, ROOM_RE } from "./seatToken.js";
import { ACTIONS, type Action, type Untrusted } from "./types.js";

export const memoryRoutes = new Hono<{ Bindings: Env }>();
const room = (env: Env, id: string) => env.ROOM.get(env.ROOM.idFromName(id));

memoryRoutes.post("/api/room/:id/act", async (c) => {
  const id = c.req.param("id");
  const body = (await c.req.json().catch(() => null)) as Untrusted<"act"> | null;
  if (
    !ROOM_RE.test(id) ||
    !isSeatToken(body?.me) ||
    !ACTIONS.some((a) => a.id === body.action) ||
    (body.photo !== undefined && (body.action !== "photo" || !isRoomPhoto(body.photo)))
  )
    return c.json({ error: "bad request" }, 400);
  return c.json(await room(c.env, id).act(body.me, body.action as Action, body.photo));
});

memoryRoutes.get("/api/room/:id/album", async (c) => {
  const id = c.req.param("id"),
    me = c.req.query("me"),
    before = c.req.query("before");
  if (!ROOM_RE.test(id) || !isSeatToken(me) || (before !== undefined && !isAlbumId(before)))
    return c.json({ error: "bad request" }, 400);
  const page = await room(c.env, id).albumFor(me, before);
  return page ? c.json(page) : c.json({ error: "not yours" }, 403);
});

memoryRoutes.get("/api/room/:id/look-back", async (c) => {
  const id = c.req.param("id"),
    me = c.req.query("me"),
    ref = c.req.query("ref");
  if (!ROOM_RE.test(id) || !isSeatToken(me) || (ref !== undefined && !/^[a-z0-9:-]{1,90}$/.test(ref)))
    return c.json({ error: "bad request" }, 400);
  const result = await room(c.env, id).lookBack(me, ref);
  return result === "denied" ? c.json({ error: "not yours" }, 403) : c.json(result);
});

memoryRoutes.post("/api/room/:id/memory", async (c) => {
  const id = c.req.param("id");
  const body = (await c.req.json().catch(() => null)) as Untrusted<"memory"> | null;
  const cmd = body?.command;
  if (
    !ROOM_RE.test(id) ||
    !isSeatToken(body?.me) ||
    !(isKeepCommand(cmd) || (cmd?.kind === "hang" && isAlbumId(cmd.id)))
  )
    return c.json({ error: "bad request" }, 400);
  const result = await room(c.env, id).remember(body.me, cmd);
  if (result === "denied") return c.json({ error: "not yours" }, 403);
  if (result === "changed") return c.json({ error: "room changed" }, 409);
  return c.json(result);
});
