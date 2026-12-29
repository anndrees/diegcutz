/** Whether the entry splash has finished leaving; whatever must animate after it waits for this. */
let done = false;
const listeners = new Set<() => void>();

export function markSplashDone(): void {
  if (done) return;
  done = true;
  listeners.forEach(listener => listener());
}
export const subscribeSplash = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const splashDone = () => done;
