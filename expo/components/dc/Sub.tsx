import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { useThemeColors } from "@/lib/theme";

import { BackBar } from "./BackBar";
import { Ground } from "./Ground";
import { Tx } from "./Tx";

type Props = {
  /** Where the person is, under the wordmark in the bar. */
  place: string;
  kicker: string;
  title: string;
  accent?: string;
  children: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
};

/** A screen opened over the sections, as the website's inner pages: the back pill, a red kicker and the title. */
export function Sub({ place, kicker, title, accent, children, onRefresh, refreshing = false }: Props) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <Ground />
        <ScrollView
          {...keyboardScrollProps}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} /> : undefined}
          contentContainerStyle={[readable, { paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, gap: 14 }]}
        >
          <BackBar label={place} />
          <Tx font="displayMedium" size={11.8} lh={1.2} ls={0.14} upper color={c.primary} style={{ marginTop: 12 }}>
            {kicker}
          </Tx>
          <Tx accessibilityRole="header" accessibilityLabel={accent ? `${title} ${accent}` : title} font="display" size={30} lh={1.1} ls={-0.025} style={{ marginBottom: 8 }}>
            {title}
            {accent ? (
              <Tx font="serifItalic" size={32} lh={1.1} color={c.primary}>
                {`\n${accent}`}
              </Tx>
            ) : null}
          </Tx>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

/** The website's card: paper-white, hairline border, generous corners. */
export function Panel({ children, tone = "card", gap = 12, padding = 20 }: { children: ReactNode; tone?: "card" | "ink"; gap?: number; padding?: number }) {
  const c = useThemeColors();
  return (
    <View style={{ borderRadius: 22, borderWidth: 1, borderColor: tone === "ink" ? c.foreground : c.border, backgroundColor: tone === "ink" ? c.foreground : c.card, padding, gap }}>
      {children}
    </View>
  );
}

/** A small tracked label over a card's content. */
export function Label({ children, icon }: { children: string; icon?: ReactNode }) {
  const c = useThemeColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      {icon}
      <Tx font="displayMedium" size={11.2} ls={0.14} upper color={c.primary}>
        {children}
      </Tx>
    </View>
  );
}

/** Placeholder blocks in the shape of a card's lines while it loads. */
export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <View accessibilityLabel="Cargando" style={{ gap: 12 }}>
      {Array.from({ length: lines }, (_, i) => (
        <View key={i} className="bg-muted" style={{ height: i === 0 ? 24 : 16, width: i === 0 ? "60%" : i % 2 ? "90%" : "75%", borderRadius: 8 }} />
      ))}
    </View>
  );
}
