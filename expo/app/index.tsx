import * as WebBrowser from "expo-web-browser";
import { SymbolView } from "expo-symbols";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DisplayText } from "@/components/ui/DisplayText";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { fonts, radius, space, useThemeColors } from "@/lib/theme";

const BOOKING_URL = "https://diegcutz.es/booking";

const STUDIO = [
  {
    icon: "mappin",
    title: "Cómo llegar",
    detail: "Carrer Sant Antoni · 03640 Monóvar",
    url: "https://maps.app.goo.gl/H1wTD6r3dBjsqRHA7",
  },
  { icon: "message", title: "WhatsApp", detail: "Escríbenos", url: "https://wa.me/34641637576" },
  { icon: "camera", title: "Instagram", detail: "@diegcutz", url: "https://instagram.com/diegcutz" },
] as const;

function greeting() {
  const hour = new Date().getHours();
  return hour < 14 ? "Buenos días" : hour < 21 ? "Buenas tardes" : "Buenas noches";
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={[
        readable,
        { paddingTop: insets.top + space.group, paddingBottom: insets.bottom + space.group, paddingHorizontal: space.margin },
      ]}
    >
      <Text className="text-[15px] text-muted-foreground" style={{ fontFamily: fonts.body }}>
        {greeting()}
      </Text>
      <Text
        accessibilityRole="header"
        className="mt-inline text-[40px] text-foreground"
        style={{ fontFamily: fonts.display, lineHeight: 48, letterSpacing: -1 }}
      >
        ¿Toca{" "}
        <Text className="text-primary" style={{ fontFamily: fonts.serifItalic, letterSpacing: 0 }}>
          retoque
        </Text>
        ?
      </Text>

      <View
        className="mt-group overflow-hidden bg-foreground p-margin"
        style={{ borderRadius: radius.hero, boxShadow: "0 18px 36px -18px rgba(22, 20, 19, 0.45)" }}
      >
        {/* The red cut of the DC monogram, crossing the ink. */}
        <View
          accessibilityElementsHidden
          importantForAccessibility="no"
          className="absolute bg-primary"
          style={{ width: 520, height: 10, top: 96, left: -60, transform: [{ rotate: "-14deg" }] }}
        />
        <DisplayText size={64} weight="800" family={fonts.display} letterSpacing={-2} fit style={{ color: colors.card, lineHeight: 76 }}>
          DIEGCUTZ
        </DisplayText>
        <Text className="mt-hero text-[17px] text-card" style={{ fontFamily: fonts.body, lineHeight: 24 }}>
          Barbería urbana en Monóvar. Precisión sin prisas.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reservar cita"
          className="mt-inset min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-primary px-inset active:opacity-80"
          onPress={() => {
            tick();
            void WebBrowser.openBrowserAsync(BOOKING_URL);
          }}
        >
          <Text className="text-[17px] text-primary-foreground" style={{ fontFamily: fonts.bodyStrong }}>
            Reservar cita
          </Text>
          <SymbolView {...symbolProps("arrow.up.right", { android: "arrow_outward" })} size={18} tintColor={colors.primaryForeground} />
        </Pressable>
      </View>

      <Text
        accessibilityRole="header"
        className="mb-item mt-pause text-[22px] text-foreground"
        style={{ fontFamily: fonts.display, letterSpacing: -0.5 }}
      >
        El estudio
      </Text>
      {STUDIO.map((row, index) => (
        <View key={row.title}>
          {index > 0 ? <View className="ml-[44px] h-hairline bg-border" /> : null}
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${row.title}: ${row.detail}`}
            className="min-h-[64px] flex-row items-center gap-inset active:opacity-60"
            onPress={() => {
              tick();
              void Linking.openURL(row.url);
            }}
          >
            <SymbolView {...symbolProps(row.icon)} size={28} tintColor={colors.primary} />
            <View className="flex-1">
              <Text className="text-[17px] text-foreground" style={{ fontFamily: fonts.bodyStrong }}>
                {row.title}
              </Text>
              <Text className="text-[15px] text-muted-foreground" style={{ fontFamily: fonts.body }}>
                {row.detail}
              </Text>
            </View>
            <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}
