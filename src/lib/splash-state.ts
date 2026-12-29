/** Where the entry splash stands; whatever must animate after it waits only while it is really playing. */
type SplashPhase = "idle" | "playing" | "done";
let phase: SplashPhase = "idle";
const listeners = new Set<() => void>();
const set = (next: SplashPhase) => {
  if (phase === next || phase === "done") return;
  phase = next;
  listeners.forEach(listener => listener());
};

export const markSplashPlaying = (): void => set("playing");
export const markSplashDone = (): void => set("done");
export const subscribeSplash = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const splashPhase = (): SplashPhase => phase;
