import { usePathname, useRouter } from "expo-router";
import { useEffect } from "react";

import { useAccount } from "@/lib/account";
import { clearMyBookings, refreshMyBookings, useMyBookings } from "@/lib/bookings";
import { useNotificationPermission } from "@/lib/os/notifications";
import { plannedReminders, reminders, useRemindersEnabled } from "@/lib/reminders";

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

  useEffect(() => {
    if (me?.mustChangePassword && pathname !== "/cuenta") router.replace("/cuenta");
  }, [me?.mustChangePassword, pathname, router]);

  useEffect(() => {
    if (signedIn) void refreshMyBookings();
    else clearMyBookings();
  }, [signedIn]);

  reminders.useSchedule(plannedReminders(signedIn ? upcoming : [], enabled && allowed));
  return null;
}
