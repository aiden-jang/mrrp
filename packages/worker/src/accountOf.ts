import { resolveSession } from "@aidenjang/auth-client";
import { createAppSession } from "@aidenjang/auth-client/app-session";
import type { Env } from "./env.js";

const appOrigin = "https://mrrp.aidenjang.com";

export function isolatedSession(env: Env) {
  if (env.APP_SESSIONS !== "isolated" || !env.ACCOUNTS || env.AUTH_URL !== "https://accounts.aidenjang.com")
    return null;
  return createAppSession({
    clientId: "mrrp",
    appOrigin,
    accountsOrigin: env.AUTH_URL,
    service: env.ACCOUNTS,
  });
}

type Caller =
  | { state: "signed-in"; id: string; name: string; hint: string; confirmation: string }
  | { state: "signed-out" }
  | { state: "unavailable" };

// Bind confirmation to the account and this exact login without exposing the cookie or a stable ID.
export async function accountOf(request: Request, env: Env): Promise<Caller> {
  const mode = env.APP_SESSIONS;
  const result =
    mode === "legacy"
      ? await resolveSession(request, env.AUTH_URL, "mrrp")
      : await isolatedSession(env)?.resolve(request);
  if (!result || result.state !== "signed-in") return { state: result?.state ?? "unavailable" };
  const { id, displayName, email } = result.user;
  const key = mode === "legacy" ? "platform_session=" : "__Host-mrrp-session=";
  const cookie = request.headers
    .get("cookie")
    ?.split(";")
    .map((s) => s.trim())
    .filter((s) => s.startsWith(key));
  if (
    cookie?.length !== 1 ||
    typeof id !== "string" ||
    !id ||
    typeof displayName !== "string" ||
    typeof email !== "string" ||
    !email.includes("@")
  )
    return { state: "unavailable" };
  const bytes = new TextEncoder().encode(JSON.stringify(["mrrp", id, cookie[0]]));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const confirmation = [...digest].map((n) => n.toString(16).padStart(2, "0")).join("");
  return {
    state: "signed-in",
    id,
    name: displayName,
    hint: email.slice(0, 1) + "•••" + email.slice(email.lastIndexOf("@")),
    confirmation,
  };
}
