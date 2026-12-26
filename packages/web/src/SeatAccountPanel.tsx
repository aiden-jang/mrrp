import { useCallback, useEffect, useRef, useState } from "react";
import { AUTH_URL } from "./config.js";
import { signIn, signOut, whoAmI, type Identity, type SeatAction } from "./seatAccount.js";
import type { SeatAccount } from "./useSeatAccount.js";
import s from "./App.module.css";
import d from "./RoomSettings.module.css";

const labels = {
  link: "Link this seat",
  unlink: "Remove this seat from my account",
  restore: "Restore my linked seat",
};

const confirmations = { link: "Confirm link", unlink: "Confirm removal", restore: "Restore this seat" };

export function SeatIdentity({
  account,
  action,
  seat = null,
}: {
  account: SeatAccount;
  action: SeatAction;
  seat?: string | null;
}) {
  const [me, setMe] = useState<Identity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<{ action: SeatAction; proof: string; seat: string | null } | null>(
    null,
  );
  const pending = useRef<Promise<Identity> | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const refresh = useCallback(async () => {
    const request = whoAmI();
    pending.current = request;
    const result = await request;
    if (pending.current === request) setMe(result);
  }, []);
  useEffect(() => {
    const load = () => void refresh();
    load();
    window.addEventListener("focus", load);
    window.addEventListener("pageshow", load);
    return () => {
      pending.current = null;
      window.removeEventListener("focus", load);
      window.removeEventListener("pageshow", load);
    };
  }, [refresh]);
  const disabled = busy || account.linking || account.claiming;
  const confirmed =
    me?.signedIn && confirm?.action === action && confirm.proof === me.confirmation && confirm.seat === seat;

  async function run(operation: "start" | "logout" | "manage") {
    if (disabled || !me || !("mode" in me)) return;
    setError(null);
    setBusy(true);
    setConfirm(null);
    try {
      if (operation === "start") await signIn(me.mode);
      else if (operation === "logout") {
        await signOut();
        await refresh();
      } else if (me.signedIn && confirmed) {
        await account.manage(action, me.confirmation, seat);
      }
    } catch (e) {
      setError(
        operation === "start"
          ? "Couldn’t start sign-in. Check your connection and allow site storage."
          : operation === "logout"
            ? "Couldn’t confirm sign-out. Try again."
            : e instanceof Error
              ? e.message
              : "Couldn’t update your seat. Try again.",
      );
      await refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={d.accountActions}>
      <div className={d.identity}>
        <p role="status">
          {!me
            ? "Checking your account…"
            : "unavailable" in me
              ? "Couldn’t check your account. You can still use the room."
              : me.signedIn
                ? `Signed in as ${me.name}`
                : "You can use the room without signing in."}
        </p>
        {me?.signedIn && <span className={d.copy}>{me.hint}</span>}
      </div>
      {me &&
        ("unavailable" in me ? (
          <button type="button" className={s.btn} onClick={() => void refresh()}>
            Check account again
          </button>
        ) : !me.signedIn ? (
          <button type="button" className={s.btn} disabled={disabled} onClick={() => void run("start")}>
            Sign in to mrrp
          </button>
        ) : (
          <>
            {confirmed && (
              <p className={d.copy}>
                {action === "restore"
                  ? "Save this account’s room key on this browser?"
                  : action === "link"
                    ? "Use this account to recover this seat on another device?"
                    : "Stop using this account to recover your seat?"}
              </p>
            )}
            <button
              type="button"
              className={s.btn}
              ref={trigger}
              disabled={disabled}
              onClick={() => {
                setError(null);
                if (confirmed) void run("manage");
                else setConfirm({ action, proof: me.confirmation, seat });
              }}
            >
              {account.linking ? "Updating your seat…" : confirmed ? confirmations[action] : labels[action]}
            </button>
            {confirmed ? (
              <button
                type="button"
                className={s.btn}
                disabled={disabled}
                onClick={() => {
                  setConfirm(null);
                  trigger.current?.focus();
                }}
              >
                Cancel
              </button>
            ) : (
              <div className={d.identity}>
                {me.mode === "isolated" && (
                  <button
                    type="button"
                    className={d.link}
                    disabled={disabled}
                    onClick={() => void run("logout")}
                  >
                    Sign out of mrrp
                  </button>
                )}
                <a className={d.link} href={AUTH_URL + "/logout"} target="_blank" rel="noopener noreferrer">
                  Sign out of Accounts and apps
                </a>
              </div>
            )}
            <p className={d.copy}>Signing out keeps your room key on this browser.</p>
          </>
        ))}
      {error && (
        <p role="alert" className={d.error}>
          {error}
        </p>
      )}
    </div>
  );
}

export function ReturnSeat({ account }: { account: SeatAccount }) {
  const [open, setOpen] = useState(false);
  return (
    <details className={d.returnSeat} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Return to a linked seat</summary>
      {open && <SeatIdentity account={account} action="restore" />}
    </details>
  );
}
