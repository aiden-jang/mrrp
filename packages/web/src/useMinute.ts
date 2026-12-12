import { useEffect, useState } from "react";

export function useMinute() {
  const [at, setAt] = useState(Date.now);
  useEffect(() => {
    let timer: number;
    function sync() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const now = Date.now();
      setAt(now);
      timer = window.setTimeout(sync, 60_000 - (now % 60_000));
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return at;
}
