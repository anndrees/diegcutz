import { Linking, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tick } from "@/lib/haptics";
import { useHome } from "@/lib/home";
import { alpha, useThemeColors } from "@/lib/theme";

import { Instagram, WhatsApp } from "./icons";
import { Tx } from "./Tx";

/** The customer header of the website's mobile version: the wordmark with its red point, Instagram and WhatsApp. */
export function TopHeader() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { home } = useHome();
  const circle = {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: alpha(c.foreground, 0.06),
  } as const;
  const open = (url: string) => {
    tick();
    void Linking.openURL(url);
  };
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingTop: insets.top + 11,
        paddingBottom: 11,
        paddingLeft: Math.max(16, insets.left),
        paddingRight: Math.max(16, insets.right),
        backgroundColor: alpha(c.background, 0.92),
      }}
    >
      <Tx accessibilityRole="header" accessibilityLabel="DIEGCUTZ" font="brand" size={21.6} lh={1.1} ls={-0.02}>
        DIEGCUTZ<Tx font="brand" size={21.6} lh={1.1} color={c.primary}>.</Tx>
      </Tx>
      <View style={{ flexDirection: "row", gap: 6 }}>
        {home?.igEnabled === false ? null : (
          <Pressable accessibilityRole="link" accessibilityLabel="Instagram" className="active:opacity-60" style={circle} onPress={() => open("https://instagram.com/diegcutz")}>
            <Instagram size={19} color={c.foreground} />
          </Pressable>
        )}
        <Pressable accessibilityRole="link" accessibilityLabel="WhatsApp" className="active:opacity-60" style={circle} onPress={() => open("https://wa.me/34641637576")}>
          <WhatsApp size={19} color={c.foreground} />
        </Pressable>
      </View>
    </View>
  );
}
