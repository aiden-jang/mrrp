import { useState } from "react";
import { doRotate } from "./api.js";
import s from "./App.module.css";
import { Icon } from "./RoomMarks.js";
import d from "./RoomSettings.module.css";

export function RoomAccess({ id, reload }: { id: string; reload: () => Promise<void> }) {
  const [phase, setPhase] = useState<"ready" | "working" | "done">("ready");
  const [error, setError] = useState<string | null>(null);
  return (
    <details>
      <summary>
        <span>refresh room access</span>
        <Icon id="chevron" size={16} />
      </summary>
      <div className={d.fields}>
        <p className={d.copy}>
          Replace your key to stop older browsers from using your seat. To return there, use your recovery
          code or linked account.
        </p>
        <p className={d.copy}>
          This browser keeps its seat. Your recovery code, the other person’s seat and your other rooms stay
          the same.
        </p>
        <button
          type="button"
          className={s.btn}
          disabled={phase === "working"}
          onClick={async () => {
            setPhase("working");
            setError(null);
            try {
              await doRotate(id);
              setPhase("done");
              await reload();
            } catch (e) {
              setPhase("ready");
              setError(e instanceof Error ? e.message : "Couldn't refresh access. Try again.");
            }
          }}
        >
          {phase === "working" ? "Replacing…" : "Replace my key"}
        </button>
        {phase === "done" && (
          <p className={d.copy} role="status">
            Your key was replaced. Your recovery code stays the same.
          </p>
        )}
        {error && (
          <p className={d.error} role="alert">
            {error}
          </p>
        )}
      </div>
    </details>
  );
}
