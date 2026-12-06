import { useEffect, useRef, useState } from "react";

/**
 * A short animation that can be started again while it is still playing. A CSS animation only restarts when its name
 * changes, so each trigger flips between two names ("a" and "b"); the value is undefined once `ms` has passed.
 * Refreshing twice in quick succession therefore plays the whole animation twice instead of being cut off.
 */
export function nextPulse(current: "a" | "b" | undefined): "a" | "b" {
  return current === "a" ? "b" : "a";
}

export function usePulse(trigger: number, ms: number): "a" | "b" | undefined {
  const [pulse, setPulse] = useState<"a" | "b" | undefined>(undefined);
  const last = useRef<"a" | "b" | undefined>(undefined);
  // Ignore an already-populated timestamp on initial mount so navigating tabs/folders doesn't replay a stale reload.
  const seen = useRef(trigger);
  useEffect(() => {
    if (!trigger || trigger === seen.current) return;
    seen.current = trigger;
    last.current = nextPulse(last.current);
    setPulse(last.current);
    const t = setTimeout(() => setPulse(undefined), ms);
    return () => clearTimeout(t);
  }, [trigger, ms]);
  return pulse;
}
