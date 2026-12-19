import { useRouter } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAccount } from "@/lib/account";
import { tick } from "@/lib/haptics";
import { tabs, type TabName } from "@/lib/tabs";
import { alpha, useThemeColors } from "@/lib/theme";

import { CalendarPlus, Crown, Gift, House, UserRound } from "./icons";
import { Tx } from "./Tx";

const ICONS = { index: House, sorteos: Gift, reservar: CalendarPlus, club: Crown, perfil: UserRound } as const;
const MAIN = 53;

/** The bottom bar of the website's mobile version: five sections, the booking one raised on a red tile. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const router = useRouter();
  const { signedIn, me } = useAccount();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        paddingTop: 7,
        paddingHorizontal: 6,
        paddingBottom: 7 + insets.bottom,
        backgroundColor: c.background,
        borderTopWidth: 1,
        borderTopColor: alpha(c.foreground, 0.12),
      }}
    >
      {tabs.map((tab) => {
        const route = state.routes.find((r) => r.name === tab.name);
        if (!route) return null;
        const name: TabName = tab.name;
        const focused = state.routes[state.index]?.key === route.key;
        const main = name === "reservar";
        const account = name === "perfil";
        const label = account && !signedIn ? "Entrar" : tab.label;
        const Icon = ICONS[name];
        const tint = focused ? c.foreground : c.mutedForeground;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            aria-selected={focused}
            className="active:opacity-70"
            style={{ flex: 1, minHeight: 46, alignItems: "center", justifyContent: "flex-end", gap: 3, paddingVertical: 4 }}
            onPress={() => {
              tick();
              // Without an account the last tab is the way in, as on the website.
              if (account && !signedIn) return router.push("/acceso");
              const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
          >
            {focused && !main ? (
              <View style={{ position: "absolute", top: -7, width: 22, height: 3, borderRadius: 3, backgroundColor: c.primary }} />
            ) : null}
            {main ? (
              <View
                style={{
                  width: MAIN,
                  height: MAIN,
                  marginTop: -22,
                  borderRadius: 17.6,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: c.primary,
                  boxShadow: `0 10px 24px -8px ${alpha(c.primary, 0.7)}`,
                }}
              >
                <CalendarPlus size={23} color={c.primaryForeground} strokeWidth={2} />
              </View>
            ) : account && signedIn ? (
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: c.foreground,
                  boxShadow: focused ? `0 0 0 2px ${c.background}, 0 0 0 3.5px ${c.foreground}` : undefined,
                }}
              >
                <Tx font="bodyBold" size={9} lh={1.2} color={c.background}>
                  {(me?.username || "TU").slice(0, 2).toUpperCase()}
                </Tx>
              </View>
            ) : (
              <Icon size={24} color={tint} strokeWidth={focused ? 2.4 : 1.8} />
            )}
            <Tx font="bodyStrong" size={10} lh={1.25} ls={0.02} color={main && focused ? c.primary : tint}>
              {label}
            </Tx>
          </Pressable>
        );
      })}
    </View>
  );
}
