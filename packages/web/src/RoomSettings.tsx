import { logoutUrl } from "@aidenjang/auth-client";
import { useEffect, useRef, useState } from "react";
import { doRelease, myToken, whoAmI, type SignedInAs } from "./api.js";
import s from "./App.module.css";
import { Icon } from "./RoomMarks.js";
import { AUTH_URL } from "./config.js";
import { RecoveryCode } from "./RoomControls.js";
import type { RoomView } from "./types.js";
import type { useOurDay } from "./useOurDay.js";
import type { useRoomEnding } from "./useRoomEnding.js";
import type { SeatAccount } from "./useSeatAccount.js";
import type { useRoomSharing } from "./useRoomSharing.js";
import { InviteLinkFallback } from "./InviteLinkFallback.js";
import { RoomAccess } from "./RoomAccess.js";
import d from "./RoomSettings.module.css";

export function RoomSettings({
  id,
  view,
  account,
  exit,
  ourDay,
  shareResult,
  onShare,
  reload,
  onError,
}: {
  id: string;
  view: RoomView;
  account: SeatAccount;
  exit: ReturnType<typeof useRoomEnding>;
  ourDay: ReturnType<typeof useOurDay>;
  shareResult: ReturnType<typeof useRoomSharing>["shareResult"];
  onShare: () => void;
  reload: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const iAmHim = view.you !== null && !view.youAreHer;
  const canInvite = iAmHim && !view.waitingForThem;
  const [releasing, setReleasing] = useState(false);
  const [freeing, setFreeing] = useState(false);
  const releasePending = useRef(false);
  const releaseTrigger = useRef<HTMLButtonElement>(null);
  const recovery = useRef<HTMLDetailsElement>(null);
  const [me, setMe] = useState<SignedInAs | null>(null);
  useEffect(() => {
    let active = true;
    void whoAmI().then((result) => {
      if (active) setMe(result);
    });
    return () => {
      active = false;
    };
  }, []);
  const { linking, linkError: linkErr, link } = account;
  const { typedName, setTypedName, ending, armed: leaveArmed, setArmed: setLeaveArmed } = exit;
  const release = async () => {
    if (releasePending.current) return;
    releasePending.current = true;
    setFreeing(true);
    try {
      await doRelease(id);
      setReleasing(false);
      await reload();
    } catch (e) {
      onError(e instanceof Error ? e.message : "Couldn’t save that change. Try again.");
    } finally {
      releasePending.current = false;
      setFreeing(false);
    }
  };
  return (
    <details
      className={d.settings}
      id="room-account"
      onToggle={(event) => {
        if (event.currentTarget.open) return;
        if (recovery.current) recovery.current.open = false;
        setLeaveArmed(false);
        setReleasing(false);
      }}
    >
      <summary>
        <Icon id="settings" size={19} />
        Room & account
        <Icon id="chevron" size={16} />
      </summary>
      {view.recoveryCode && (
        <section className={d.account} aria-label="Keep your seat">
          <div className={d.heading}>
            <h2>Keep your seat</h2>
            <a
              href={`${AUTH_URL}/privacy`}
              target="_blank"
              aria-describedby="external-link-hint"
              rel="noopener noreferrer"
              className={d.link}
            >
              What this keeps
            </a>
          </div>
          <p className={d.copy}>
            {view.linked
              ? "Your seat is linked. Sign in on another device to come back to this room."
              : "Link your seat to come back on another device without a recovery code."}
          </p>
          <div className={d.identity}>
            <p role="status">
              {me === null
                ? "Checking your account…"
                : me.unavailable
                  ? "Couldn’t check your account. You can still use the room."
                  : me.signedIn
                    ? `Signed in${me.name ? ` as ${me.name}` : ""}`
                    : "You can use the room without signing in."}
            </p>
            {me?.signedIn && (
              <a className={d.link} href={logoutUrl(AUTH_URL, window.location.href)}>
                Sign out
              </a>
            )}
          </div>
          <button className={s.btn} disabled={linking || me === null} onClick={() => void link(!view.linked)}>
            {linking
              ? "Updating your seat…"
              : view.linked
                ? "Take this seat off my account"
                : me?.signedIn
                  ? "Keep this seat on my account"
                  : "Sign in to keep this seat"}
          </button>
          {linkErr && (
            <p className={d.error} role="status">
              {linkErr}
            </p>
          )}
          <details ref={recovery}>
            <summary>
              Use a recovery code
              <Icon id="chevron" size={16} />
            </summary>
            <div className={d.code}>
              <p className={d.copy}>
                This code gets you back into your seat without signing in. Keep it private and save it
                somewhere you can reach from another device.
              </p>
              <RecoveryCode code={view.recoveryCode} />
            </div>
          </details>
        </section>
      )}
      <section className={d.section} aria-label="A day worth remembering">
        <details>
          <summary>
            <span>a day worth remembering</span>
            <small role="status">
              {ourDay.saving ? "Keeping…" : ourDay.dirty ? "Unsaved" : view.ourDay ? "Kept" : ""}
            </small>
            <Icon id="chevron" size={16} />
          </summary>
          <div className={d.fields}>
            <p className={d.copy}>
              Every year on this date, {view.cat.name} says your words to both of you. Only you can see them
              here.
            </p>
            <label htmlFor="room-day">The date</label>
            <input
              id="room-day"
              className={`${s.input} ${s.dateInput}`}
              type="date"
              value={ourDay.date}
              min="1900-01-01"
              max="2100-12-31"
              name="room-day"
              onChange={(e) => ourDay.setDate(e.target.value)}
            />
            <label htmlFor="room-day-label">What the day is</label>
            <input
              id="room-day-label"
              className={s.input}
              value={ourDay.label}
              maxLength={32}
              placeholder="what it is, in a few words"
              name="room-day-label"
              onChange={(e) => ourDay.setLabel(e.target.value)}
            />
            <p className={d.copy}>To remove the day, clear either field and save.</p>
            <button className={s.btn} disabled={ourDay.saving} onClick={() => void ourDay.save()}>
              {ourDay.saving ? "Keeping…" : ourDay.saved ? "Kept" : "Keep this day"}
            </button>
          </div>
        </details>
      </section>
      {(view.recoveryCode || canInvite) && (
        <section className={`${d.section} ${d.access}`} aria-label="Room access">
          <h2>Room access</h2>
          {canInvite && (
            <>
              <button className={d.action} disabled={shareResult === "sharing"} onClick={onShare}>
                <span aria-live="polite">
                  {shareResult === "sharing"
                    ? "Opening sharing…"
                    : shareResult === "failed"
                      ? "Try sharing again"
                      : shareResult === "shared"
                        ? "Share sheet closed."
                        : shareResult === "copied"
                          ? "Link copied."
                          : `Send ${view.them ?? "her"} the link again`}
                </span>
                <Icon id="send" size={17} />
              </button>
              {shareResult === "failed" && <InviteLinkFallback />}
              <button
                ref={releaseTrigger}
                className={d.action}
                aria-expanded={releasing}
                disabled={freeing}
                onClick={() => setReleasing(!releasing)}
              >
                {view.them ?? "She"} can&apos;t get in
                <Icon id="chevron" size={16} />
              </button>
              {releasing && (
                <div className={d.fields}>
                  <p className={d.copy}>
                    Free her seat so she can return on another browser. The next person who joins from the
                    room link becomes the cat, so send it directly to her. Her notes and reply stay here.
                  </p>
                  <div className={s.row}>
                    <button
                      className={s.btn}
                      disabled={freeing}
                      onClick={() => {
                        setReleasing(false);
                        releaseTrigger.current?.focus();
                      }}
                    >
                      Never mind
                    </button>
                    <button className={s.btn} disabled={freeing} onClick={() => void release()}>
                      {freeing ? "Freeing her seat…" : "Free her seat"}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
          {view.recoveryCode && <RoomAccess id={id} reload={reload} />}
        </section>
      )}
      {(iAmHim || view.youAreHer) && (
        <section className={`${d.section} ${d.ending}`} aria-label="Leaving the room">
          <details
            onToggle={(event) => {
              if (!event.currentTarget.open) setLeaveArmed(false);
            }}
          >
            <summary>
              <span>{iAmHim ? "delete this room" : "leave this room"}</span>
              <Icon id="chevron" size={16} />
            </summary>
            <div className={d.fields}>
              <p className={d.copy}>
                {iAmHim ? (
                  <>
                    This immediately removes the whole room for both of you, including {view.cat.name}, the
                    notes and everything you both left here. You have a week to undo it. After that, the room
                    is erased for good.
                  </>
                ) : (
                  <>
                    Leaving removes your moods, visits and days in the room. {view.them ?? "The other person"}{" "}
                    keeps the room and {view.cat.name} stays. You have a week to return unless someone takes
                    your seat first.
                  </>
                )}
              </p>
              <a className={d.link} href={`/api/room/${id}/export?me=${encodeURIComponent(myToken(id))}`}>
                Take a copy first
              </a>
              {iAmHim ? (
                <>
                  <label htmlFor="delete-room-name">
                    Type {view.you ?? "your name"} to confirm deleting this room
                  </label>
                  <input
                    id="delete-room-name"
                    className={s.input}
                    value={typedName}
                    placeholder={view.you ?? "your name"}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    onChange={(e) => setTypedName(e.target.value)}
                  />
                  <button
                    className={`${s.btn} ${d.confirm}`}
                    disabled={
                      ending || !view.you || typedName.trim().toLowerCase() !== view.you.trim().toLowerCase()
                    }
                    onClick={() => void exit.endRoom()}
                  >
                    {ending ? "deleting…" : "Delete this room for both of us"}
                  </button>
                </>
              ) : (
                <button
                  className={`${s.btn} ${d.confirm}`}
                  disabled={ending}
                  onClick={() => (leaveArmed ? void exit.leave() : setLeaveArmed(true))}
                >
                  {ending ? "leaving…" : leaveArmed ? "Yes, take my side out of it" : "Leave this room"}
                </button>
              )}
            </div>
          </details>
        </section>
      )}
    </details>
  );
}

export function RoomSettingsLink() {
  return (
    <a
      className={s.settingsLink}
      href="#room-account"
      onClick={(event) => {
        const panel = document.getElementById("room-account");
        if (!(panel instanceof HTMLDetailsElement)) return;
        event.preventDefault();
        panel.open = true;
        panel.querySelector("summary")?.focus();
        panel.scrollIntoView({ block: "start" });
      }}
    >
      <Icon id="settings" size={21} />
      <span>Room &amp; account</span>
    </a>
  );
}
