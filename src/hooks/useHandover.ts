import { useEffect, useState } from "react";
import { HANDOVER_AT, isHandedOver } from "@/lib/grade-one-transition";

/** True from 4 January 00:00 (shop time); a tab left open switches over on its own at that moment. */
export function useHandover(): boolean {
  const [done, setDone] = useState(() => isHandedOver());
  useEffect(() => {
    if (done) return;
    const wait = HANDOVER_AT - Date.now();
    if (wait <= 0) { setDone(true); return; }
    // Timers cap near 24 days; a longer wait is simply re-armed.
    const timer = setTimeout(() => setDone(isHandedOver()), Math.min(wait, 2_000_000_000));
    return () => clearTimeout(timer);
  }, [done]);
  return done;
}
