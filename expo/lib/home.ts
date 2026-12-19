// The home screen's content, read once and shared: the header needs to know whether Instagram is shown.
import { useSyncExternalStore } from "react";

import { getHome, type GetHomeOutput } from "@/lib/api.gen";

type State = { home: GetHomeOutput | null; failed: boolean };
let state: State = { home: null, failed: false };
let loading = false;
const listeners = new Set<() => void>();
const publish = (next: State) => {
  state = next;
  listeners.forEach((listener) => listener());
};

export function loadHome() {
  if (loading) return;
  loading = true;
  if (state.failed) publish({ ...state, failed: false });
  getHome()
    .then(
      (home) => publish({ home, failed: false }),
      () => publish({ home: state.home, failed: !state.home }),
    )
    .finally(() => {
      loading = false;
    });
}

export function useHome(): State {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      if (!state.home) loadHome();
      return () => {
        listeners.delete(listener);
      };
    },
    () => state,
    () => state,
  );
}
