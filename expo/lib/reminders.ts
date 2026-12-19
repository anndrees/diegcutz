// Appointment reminders on this phone: the day before and two hours before, kept equal to the appointments to come.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

import type { MyBooking } from "@/lib/bookings";
import { capitalize, longDate, parseKey } from "@/lib/format";
import { defineNotifications, type Planned } from "@/lib/os/notifications";

const KEY = "dc.reminders";
export const reminders = defineNotifications({ cita: { label: "Recordatorios de cita", thread: "citas" } });

/** When each reminder for an appointment is due; past moments are dropped by the scheduler. */
export function reminderTimes(booking: { date: string; time: string }): { id: string; at: Date; lead: "day" | "hours" }[] {
  const { year, month, day } = parseKey(booking.date);
  const [hour = 0, minute = 0] = booking.time.split(":").map(Number);
  const start = new Date(year, month, day, hour, minute).getTime();
  return [
    { id: "day", at: new Date(start - 24 * 3600000), lead: "day" as const },
    { id: "hours", at: new Date(start - 2 * 3600000), lead: "hours" as const },
  ];
}

let enabled = true;
const listeners = new Set<() => void>();
let read = false;

export function useRemindersEnabled(): [boolean, (next: boolean) => void] {
  const [value, setValue] = useState(enabled);
  useEffect(() => {
    const listener = () => setValue(enabled);
    listeners.add(listener);
    if (!read) {
      read = true;
      void AsyncStorage.getItem(KEY).then((stored) => {
        enabled = stored !== "0";
        listeners.forEach((l) => l());
      });
    }
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return [
    value,
    (next) => {
      enabled = next;
      listeners.forEach((l) => l());
      void AsyncStorage.setItem(KEY, next ? "1" : "0");
    },
  ];
}

export function plannedReminders(upcoming: MyBooking[], on: boolean): Planned<"cita">[] {
  if (!on) return [];
  return upcoming.flatMap((booking) =>
    reminderTimes(booking).map(({ id, at, lead }) => ({
      id: `${booking.id}:${id}`,
      kind: "cita" as const,
      title: lead === "day" ? `Mañana a las ${booking.time.slice(0, 5)} tienes cita` : `Tu cita es a las ${booking.time.slice(0, 5)}`,
      body: lead === "day" ? `${capitalize(longDate(booking.date))} en DIEGCUTZ.` : "Te esperamos en DIEGCUTZ en dos horas.",
      at,
    })),
  );
}
