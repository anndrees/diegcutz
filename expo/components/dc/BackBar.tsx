import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import { useThemeColors } from "@/lib/theme";

import { ChevronLeft } from "./icons";
import { Tx } from "./Tx";

/** The pill that heads a screen opened over the sections: back, the DC mark and where the person is. */
export function BackBar({ label = "Monóvar" }: { label?: string }) {
  const c = useThemeColors();
  const router = useRouter();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 52, paddingHorizontal: 8, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        className="active:opacity-60"
        style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      >
        <ChevronLeft size={22} color={c.foreground} />
      </Pressable>
      <Image source={require("../../assets/icon.png")} style={{ width: 34, height: 34, borderRadius: 8 }} accessibilityIgnoresInvertColors />
      <View style={{ flex: 1 }}>
        <Tx font="brand" size={13} lh={1.2} ls={0.04}>
          DIEGCUTZ
        </Tx>
        <Tx size={8.5} lh={1.3} ls={0.2} upper color={c.mutedForeground} numberOfLines={1}>
          {label}
        </Tx>
      </View>
    </View>
  );
}
