import type { ReactNode } from "react";
import { View } from "react-native";

import { useThemeColors } from "@/lib/theme";

import { Tx } from "./Tx";

/** The head of a customer page on the website: a red kicker, the wide title with its serif line, a lede and an ink rule. */
export function PageHead({ kicker, title, accent, lede, children }: { kicker: string; title: string; accent: string; lede?: string; children?: ReactNode }) {
  const c = useThemeColors();
  return (
    <View style={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: c.foreground }}>
      <Tx font="displayMedium" size={11.8} lh={1.2} ls={0.14} upper color={c.primary}>
        {kicker}
      </Tx>
      <Tx accessibilityRole="header" accessibilityLabel={`${title} ${accent}`} font="brand" size={40} lh={0.98} ls={-0.025} style={{ marginTop: 22 }}>
        {title}
        {"\n"}
        <Tx font="serifItalic" size={42} lh={0.98} color={c.primary}>
          {accent}
        </Tx>
      </Tx>
      {lede ? (
        <Tx size={16} lh={1.6} color={c.mutedForeground} style={{ marginTop: 14 }}>
          {lede}
        </Tx>
      ) : null}
      {children}
    </View>
  );
}
