import type { ReactNode } from "react";
import { siteFooterLinks } from "@aidenjang/auth-client";
import { AUTH_URL } from "./config.js";
import type { Scene } from "./hours.js";
import { Pixel } from "./Pixels.js";
import { Brand, Clock, Icon } from "./RoomMarks.js";
import s from "./App.module.css";
import w from "./Welcome.module.css";

type Preview = { scene: Scene; children: ReactNode };

function Entrance({
  scene,
  children,
  actions,
  invited = false,
}: Preview & { actions: ReactNode; invited?: boolean }) {
  return (
    <div className={w.welcome}>
      <header className={w.header}>
        <Brand />
        {invited ? (
          <span>A room for two</span>
        ) : (
          <a href="#how-it-works">
            How it works <Icon id="down" size={15} />
          </a>
        )}
      </header>
      <div className={w.layout}>
        <div className={w.title}>
          {invited ? (
            <>
              <Pixel kind="letter" size={48} />
              <h1>You’re the cat.</h1>
            </>
          ) : (
            <h1>
              A room for two.
              <br />
              One of you is the cat.
            </h1>
          )}
        </div>
        <div className={w.actions}>
          <p className={w.lead}>
            {invited
              ? "Somebody made you a room. Come in and make yourself comfortable."
              : "You make the room. They get to be the cat."}
          </p>
          {actions}
          <p className={w.fine}>
            {invited
              ? "No account needed. No attendance taken."
              : "No account needed. Share the link with one person."}
          </p>
        </div>
        <figure className={w.preview} aria-label="Room preview">
          <div className={s.stage}>{children}</div>
          <figcaption>
            <span>
              {invited ? "Somebody’s been expecting you." : "Very little to do. Good company for it."}
            </span>
            <Clock scene={scene} />
          </figcaption>
        </figure>
      </div>
      {!invited && <HowItWorks />}
    </div>
  );
}

export function Invitation({
  scene,
  children,
  onEnter,
  recovery,
}: Preview & { onEnter: () => void; recovery?: ReactNode }) {
  return (
    <Entrance
      scene={scene}
      invited
      actions={
        <>
          <button type="button" className={`${s.btn} ${s.btnGo} ${w.enter}`} onClick={onEnter}>
            Go in
          </button>
          {recovery}
        </>
      }
    >
      {children}
    </Entrance>
  );
}

export function Welcome({
  name,
  onName,
  onMake,
  back,
  scene,
  children,
}: Preview & {
  name: string;
  onName: (name: string) => void;
  onMake: () => void;
  back: string | null;
}) {
  const form = (
    <form
      className={w.start}
      aria-label="Make your room"
      onSubmit={(event) => {
        event.preventDefault();
        onMake();
      }}
    >
      {back && (
        <>
          <a className={`${s.btn} ${s.btnGo}`} href={`/r/${back}`}>
            Back to the room
          </a>
          <p className={s.small}>Or make another room for somebody else.</p>
        </>
      )}
      <label htmlFor="welcome-name">Your name</label>
      <div className={w.fields}>
        <input
          id="welcome-name"
          name="name"
          className={s.input}
          value={name}
          maxLength={24}
          placeholder="your name"
          autoComplete="given-name"
          onChange={(event) => onName(event.target.value)}
        />
        <button type="submit" className={`${s.btn} ${back ? "" : s.btnGo}`} disabled={!name.trim()}>
          Make a room
        </button>
      </div>
    </form>
  );
  return (
    <Entrance scene={scene} actions={form}>
      {children}
    </Entrance>
  );
}

const steps = [
  ["sit", "Make a room.", "Name her and make it cozy."],
  ["letter", "Invite your person.", "They get to be the cat."],
  ["yarn", "Settle in.", "A note. Some company. Probably a nap."],
] as const;

function HowItWorks() {
  return (
    <>
      <ol id="how-it-works" tabIndex={-1} className={w.steps} aria-label="How Mrrp works">
        {steps.map(([kind, title, text]) => (
          <li key={kind}>
            <Pixel kind={kind} size={40} />
            <div>
              <strong>{title}</strong>
              <small>{text}</small>
            </div>
          </li>
        ))}
      </ol>
      <footer className={w.footer}>
        <span>No notifications. Nothing to keep up with.</span>
        <nav aria-label="About Mrrp">
          {siteFooterLinks(AUTH_URL).map((item) => (
            <a
              key={item.href}
              href={item.href}
              {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </footer>
    </>
  );
}
