import { Redirect, Stack } from "expo-router";

import { platformStackOptions } from "@/components/native/stackOptions";
import { useAccount } from "@/lib/account";
import { useThemeColors } from "@/lib/theme";

/** The shop's own screens. Only shown to admins; every operation behind them checks the role again on the server. */
export default function AdminLayout() {
  const c = useThemeColors();
  const { ready, signedIn, me } = useAccount();
  if (ready && !signedIn) return <Redirect href="/acceso" />;
  if (me && !me.isAdmin) return <Redirect href="/" />;
  if (!me) return null;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background }, ...platformStackOptions }} />;
}
