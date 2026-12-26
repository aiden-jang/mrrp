import s from "./App.module.css";
import d from "./RoomSettings.module.css";
import { useId } from "react";
import { ReturnSeat } from "./SeatAccountPanel.js";
import type { SeatAccount } from "./useSeatAccount.js";

export function SeatRecovery({ account }: { account: SeatAccount }) {
  const fieldId = useId();
  const errorId = `${fieldId}-error`;
  const { code: claimCode, setCode: setClaimCode, claiming, claimError: claimErr } = account;
  return (
    <section className={d.recover}>
      <h2>Both seats are taken.</h2>
      <p className={d.copy}>This room belongs to two people. You can still watch the cat.</p>
      <ReturnSeat account={account} />
      <form
        aria-label="Recover your seat"
        className={d.fields}
        onSubmit={(e) => {
          e.preventDefault();
          if (!claiming && claimCode.trim().length >= 8) void account.claim();
        }}
      >
        <h3>Is one of these seats yours?</h3>
        <p className={d.copy}>Enter your code to get back in, even on a new phone.</p>
        <label htmlFor={fieldId}>Recovery code</label>
        <input
          id={fieldId}
          className={s.input}
          name="recovery-code"
          autoComplete="off"
          aria-invalid={!!claimErr}
          aria-describedby={claimErr ? errorId : undefined}
          value={claimCode}
          placeholder="xxxx-xxxx-xxxx"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => setClaimCode(e.target.value)}
        />
        {claimErr && (
          <p id={errorId} role="alert" className={d.error}>
            {claimErr}
          </p>
        )}
        <button
          className={`${s.btn} ${s.btnGo}`}
          disabled={claiming || claimCode.trim().length < 8}
          type="submit"
        >
          {claiming ? "Checking…" : "This is my room"}
        </button>
      </form>
      <p className={d.copy}>No code? Ask the person who sent you the link to free your seat.</p>
    </section>
  );
}
