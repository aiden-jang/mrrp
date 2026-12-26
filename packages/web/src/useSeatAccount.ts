import { useState } from "react";
import { doRecover } from "./api.js";
import { manageSeat, type SeatAction } from "./seatAccount.js";

export function useSeatAccount(id: string, reload: () => Promise<void>) {
  const [linking, setLinking] = useState(false);
  const [code, setCode] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  return {
    linking,
    manage: async (action: SeatAction, confirmation: string, seat: string | null) => {
      setLinking(true);
      try {
        await manageSeat(id, action, confirmation, seat);
        if (action !== "restore") await reload();
      } finally {
        setLinking(false);
      }
    },
    code,
    setCode,
    claiming,
    claimError,
    claim: async () => {
      setClaiming(true);
      setClaimError(null);
      try {
        await doRecover(id, code);
        await reload();
      } catch (e) {
        setClaimError(e instanceof Error ? e.message : "That didn't work.");
      }
      setClaiming(false);
    },
  };
}

export type SeatAccount = ReturnType<typeof useSeatAccount>;
