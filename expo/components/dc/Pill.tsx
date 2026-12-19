import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, type ViewStyle } from "react-native";

import { tick } from "@/lib/haptics";
import { alpha, useThemeColors } from "@/lib/theme";

import { Tx } from "./Tx";

type Props = {
  label: string;
  onPress: () => void;
  tone?: "signal" | "ink" | "outline" | "soft";
  icon?: ReactNode;
  iconAfter?: ReactNode;
  disabled?: boolean;
  busy?: boolean;
  height?: number;
  style?: ViewStyle;
  accessibilityLabel?: string;
};

/** The website's button: a full pill, the label in small tracked capitals. */
export function Pill({ label, onPress, tone = "signal", icon, iconAfter, disabled, busy, height = 46, style, accessibilityLabel }: Props) {
  const c = useThemeColors();
  const tones = {
    signal: { bg: c.primary, fg: c.primaryForeground, border: c.primary },
    ink: { bg: c.foreground, fg: c.background, border: c.foreground },
    outline: { bg: "transparent", fg: c.foreground, border: alpha(c.primary, 0.45) },
    soft: { bg: c.card, fg: c.foreground, border: alpha(c.foreground, 0.2) },
  } as const;
  const t = tones[tone];
  const off = !!disabled || !!busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      aria-disabled={off}
      disabled={off}
      className="active:opacity-70"
      style={[
        {
          minHeight: Math.max(44, height),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          paddingHorizontal: 18,
          borderRadius: 999,
          borderWidth: 1,
          backgroundColor: t.bg,
          borderColor: t.border,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
      onPress={() => {
        tick();
        onPress();
      }}
    >
      {busy ? <ActivityIndicator color={t.fg} /> : icon}
      <Tx font="bodyStrong" size={12} ls={0.08} upper color={t.fg}>
        {label}
      </Tx>
      {iconAfter}
    </Pressable>
  );
}
