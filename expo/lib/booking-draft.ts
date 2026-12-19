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
  /** Spends a loyalty free cut: its services are included at 0 €, with no pack and no coupon. */
  freeCut: boolean;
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
  freeCut: false,
  confirmed: null,
};

let draft: Draft = empty;
const listeners = new Set<() => void>();

export const getDraft = (): Draft => draft;

export function setDraft(next: Partial<Draft>) {
  draft = { ...draft, ...next };
  listeners.forEach((listener) => listener());
}

/** Read the current selection when an availability request finishes, not when it started. */
export function reconcileDraftAvailability(days: { date: string; slots: { time: string; free: boolean }[] }[]) {
  const chosen = days.find((day) => day.date === draft.date)?.slots.find((slot) => slot.time === draft.time);
  if (draft.time && !chosen?.free) setDraft({ time: null });
}

/** Starts a booking over, such as a free cut from the loyalty card. */
export function resetDraft(next: Partial<Draft> = {}) {
  setDraft({ ...empty, ...next });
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
