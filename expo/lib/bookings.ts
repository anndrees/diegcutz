// The signed-in customer's appointments, shared by the profile, the appointment screen and the reminders.
import { useSyncExternalStore } from "react";

import { listMyBookings, type ListMyBookingsOutput } from "@/lib/api.gen";

export type MyBooking = ListMyBookingsOutput["upcoming"][number];
type State = { loaded: boolean; failed: boolean; upcoming: MyBooking[]; past: MyBooking[] };

const empty: State = { loaded: false, failed: false, upcoming: [], past: [] };
let state: State = empty;
const listeners = new Set<() => void>();
const publish = (next: State) => {
  state = next;
  listeners.forEach((listener) => listener());
};

export async function refreshMyBookings(): Promise<void> {
  try {
    const { upcoming, past } = await listMyBookings();
    publish({ loaded: true, failed: false, upcoming, past });
  } catch {
    publish({ ...state, failed: true });
  }
}

export const clearMyBookings = () => publish(empty);

export function useMyBookings(): State {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => state,
    () => state,
  );
}
