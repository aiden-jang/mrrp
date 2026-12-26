import { loginUrl } from "@aidenjang/auth-client";
import { startAppSignIn } from "@aidenjang/auth-client/app-session";
import { AUTH_URL } from "./config.js";
import { adoptSeat, markMine, myToken, send } from "./api.js";
import type { Bodies } from "./types.js";

type Mode = "legacy" | "isolated";
export type Identity =
  | { signedIn: true; mode: Mode; name: string; hint: string; confirmation: string }
  | { signedIn: false; mode: Mode }
  | { signedIn: false; unavailable: true };
export type SeatAction = Bodies["link"]["action"];

export async function whoAmI(): Promise<Identity> {
  try {
    const res = await fetch("/api/me", { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (res.ok) {
      const data: unknown = await res.json();
      if (
        data &&
        typeof data === "object" &&
        "mode" in data &&
        (data.mode === "legacy" || data.mode === "isolated") &&
        "signedIn" in data
      ) {
        const mode = data.mode;
        if (data.signedIn === false) return { signedIn: false, mode };
        if (
          data.signedIn === true &&
          "name" in data &&
          typeof data.name === "string" &&
          "hint" in data &&
          typeof data.hint === "string" &&
          "confirmation" in data &&
          typeof data.confirmation === "string" &&
          /^[a-f0-9]{64}$/.test(data.confirmation)
        ) {
          return { signedIn: true, mode, name: data.name, hint: data.hint, confirmation: data.confirmation };
        }
      }
    }
  } catch {
    /* Seat access is independent of Accounts availability. */
  }
  return { signedIn: false, unavailable: true };
}

const RETURN_KEY = "mrrp:account-return";
const RETURN_PATH = "/?signin=mrrp";

export async function signIn(mode: Mode) {
  if (mode === "isolated") return startAppSignIn(AUTH_URL);
  // A legacy login gets a fixed public URL. Keep private room links inside this tab.
  const { origin, pathname, search, hash } = window.location;
  sessionStorage.setItem(
    RETURN_KEY,
    JSON.stringify({ path: pathname + search + hash, expires: Date.now() + 600000 }),
  );
  const link = document.createElement("a");
  link.rel = "noreferrer";
  link.href = loginUrl(AUTH_URL, origin + RETURN_PATH);
  link.click();
}

export function resumeRoom() {
  if (location.pathname + location.search !== RETURN_PATH) return;
  let target = "/";
  try {
    const raw = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    if (raw) {
      const { path, expires } = JSON.parse(raw) as { path: unknown; expires: unknown };
      if (
        typeof path === "string" &&
        typeof expires === "number" &&
        expires > Date.now() &&
        /^\/r\/[a-z0-9]{6,24}([?#]|$)/.test(path)
      )
        target = path;
    }
  } catch {
    /* An expired or unreadable return belongs on the landing page. */
  }
  history.replaceState(null, "", target);
}

export async function signOut() {
  const result = await fetch("/auth/logout", {
    method: "POST",
    credentials: "same-origin",
    referrerPolicy: "origin",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!result.ok || (await result.json())?.ok !== true) throw new Error("Sign-out failed.");
}

export async function manageSeat(id: string, action: SeatAction, confirmation: string, seat: string | null) {
  const me = myToken(id);
  if (action !== "restore" && me !== seat)
    throw new Error("Your seat changed. Refresh the room and check again.");
  const res = await send(`/api/room/${id}/link`, { me, action, confirmation });
  if (res.status === 401 || res.status === 412)
    throw new Error("Sign-in changed. Check your account and try again.");
  if (res.status === 503) throw new Error("Couldn’t check your account. Try again in a moment.");
  if (res.status === 409)
    throw new Error(
      action === "restore"
        ? "No matching seat is available for this account."
        : "That seat or account is already linked elsewhere. Check your account.",
    );
  if (!res.ok) throw new Error("Couldn’t confirm that change. Try again.");
  if (action === "restore") {
    const data = (await res.json()) as { seat?: unknown };
    const current = await whoAmI();
    if (!current.signedIn || current.confirmation !== confirmation)
      throw new Error("Sign-in changed. Check your account and try again.");
    if (
      typeof data.seat !== "string" ||
      !/^[A-Za-z0-9_-]{8,128}$/.test(data.seat) ||
      !(await adoptSeat(data.seat, id, me))
    )
      throw new Error("Your seat changed. Refresh the room and check again.");
    markMine(id);
    location.reload();
  }
}
