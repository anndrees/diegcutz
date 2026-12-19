import { useGlobalSearchParams, usePathname, useRouter } from "expo-router";
import { useEffect, useSyncExternalStore } from "react";

import { useAccount } from "@/lib/account";
import { clearMyBookings, refreshMyBookings, useMyBookings } from "@/lib/bookings";
import { useNotificationPermission } from "@/lib/os/notifications";
import { plannedReminders, reminders, useRemindersEnabled } from "@/lib/reminders";
import { sampleDataOn, setSampleData, subscribeSampleData } from "@/lib/sample-data";

/**
 * What follows the signed-in person around the app: the temporary password must be replaced before anything else,
 * and the reminders on this phone match their appointments to come.
 */
export function AccountDuties() {
  const router = useRouter();
  const pathname = usePathname();
  const { signedIn, me } = useAccount();
  const { upcoming } = useMyBookings();
  const [enabled] = useRemindersEnabled();
  const { allowed } = useNotificationPermission();
  // Store screenshots: a link carrying lovable-sample-data=1 shows made-up records until one with 0, or a restart.
  const params = useGlobalSearchParams<{ "lovable-sample-data"?: string }>();
  const flag = params["lovable-sample-data"];
  const sample = useSyncExternalStore(subscribeSampleData, sampleDataOn, sampleDataOn);
  useEffect(() => {
    if (flag === "1") setSampleData(true);
    else if (flag === "0") setSampleData(false);
  }, [flag]);

  useEffect(() => {
    if (me?.mustChangePassword && pathname !== "/cuenta") router.replace("/cuenta");
  }, [me?.mustChangePassword, pathname, router]);

  useEffect(() => {
    if (signedIn) void refreshMyBookings();
    else clearMyBookings();
  }, [signedIn, sample]);

  // A made-up appointment must never ring on a real phone.
  reminders.useSchedule(plannedReminders(signedIn && !sample ? upcoming : [], enabled && allowed));
  return null;
}
