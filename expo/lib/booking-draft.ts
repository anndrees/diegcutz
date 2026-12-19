// The booking in progress. It lives outside the screens so nothing chosen is lost between steps or while signing in.
import { useSyncExternalStore } from "react";

import type { CreateBookingOutput } from "@/lib/api.gen";

export type Draft = {
  packId: string | null;
  serviceIds: string[];
  addonIds: string[];
  date: string | null;
  time: string | null;
  couponCode: string;
  playlistUrl: string;
  confirmed: CreateBookingOutput | null;
};

const empty: Draft = {
  packId: null,
  serviceIds: [],
  addonIds: [],
  date: null,
  time: null,
  couponCode: "",
  playlistUrl: "",
  confirmed: null,
};

let draft: Draft = empty;
const listeners = new Set<() => void>();

export function setDraft(next: Partial<Draft>) {
  draft = { ...draft, ...next };
  listeners.forEach((listener) => listener());
}

/** After a confirmed booking: keeps only what the success screen shows. */
export function finishDraft(confirmed: CreateBookingOutput) {
  setDraft({ ...empty, confirmed });
}

export function useDraft(): Draft {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => draft,
    () => draft,
  );
}

export const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
