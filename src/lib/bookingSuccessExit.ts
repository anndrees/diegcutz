// Departure timing for the "reserva confirmada" celebration screen.
// The screen must animate out (the user asked for a real exit, not a hard cut),
// so the numbers live here where they can be asserted.
export type MotionTarget = {
  opacity?: number;
  scale?: number;
  y?: number;
  transition?: { duration: number; delay?: number; ease?: [number, number, number, number] };
};

const FULL = { duration: 0.55, delay: 0.1, scale: 1.04, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] };
const REDUCED = { duration: 0.22 };
const CONTENT = { duration: 0.42, lift: -30, ease: [0.4, 0, 1, 1] as [number, number, number, number] };

/** Whole overlay: fades while opening slightly, after the content has already left. */
export function successExitTarget(reduce: boolean): MotionTarget {
  if (reduce) return { opacity: 0, transition: { duration: REDUCED.duration } };
  return {
    opacity: 0,
    scale: FULL.scale,
    transition: { duration: FULL.duration, delay: FULL.delay, ease: FULL.ease },
  };
}

/** Check + texts: lift and fade first, so the screen never leaves all at once. */
export function successContentExitTarget(reduce: boolean): MotionTarget {
  if (reduce) return { opacity: 0, transition: { duration: 0.2 } };
  return { y: CONTENT.lift, opacity: 0, transition: { duration: CONTENT.duration, ease: CONTENT.ease } };
}

/** Red slash sweeps back across the screen as the overlay departs. */
export const successSlashExit = {
  x: "-70vw",
  transition: { duration: 0.5, ease: [0.7, 0, 0.3, 1] as [number, number, number, number] },
};
