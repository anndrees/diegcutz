import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tick } from "@/lib/haptics";
import { READABLE_WIDTH } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { T } from "./T";

type ActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  tone?: "primary" | "ink" | "quiet" | "danger";
  className?: string;
};

const tones = {
  primary: { box: "bg-primary", text: "text-primary-foreground" },
  ink: { box: "bg-foreground", text: "text-card" },
  quiet: { box: "bg-secondary", text: "text-foreground" },
  danger: { box: "bg-destructive", text: "text-destructive-foreground" },
} as const;

/** The app's button: one height, one corner, the label in DM Sans. */
export function Action({ label, onPress, disabled, busy, tone = "primary", className }: ActionProps) {
  const colors = useThemeColors();
  const t = tones[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || !!busy, busy: !!busy }}
      disabled={disabled || busy}
      className={cn(
        "min-h-[52px] flex-row items-center justify-center gap-stack rounded-control px-margin active:opacity-80",
        t.box,
        disabled && "opacity-40",
        className,
      )}
      onPress={() => {
        tick();
        onPress();
      }}
    >
      {busy ? <ActivityIndicator color={tone === "quiet" ? colors.foreground : colors.primaryForeground} /> : null}
      <T kind="strong" className={t.text}>
        {label}
      </T>
    </Pressable>
  );
}

export const BOTTOM_BAR = 52 + space.item * 2;

/** The step's action, held at the bottom within thumb reach; the screen pads its scroll by `BOTTOM_BAR` plus the inset. */
export function BottomBar({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  return (
    <View
      className="absolute bottom-0 left-0 right-0 bg-background"
      style={{
        paddingTop: space.item,
        paddingBottom: Math.max(insets.bottom, space.item),
        paddingHorizontal: space.margin,
        boxShadow: `0 -10px 24px -18px ${colors.foreground}59`,
      }}
    >
      <View className="flex-row items-center gap-inset" style={{ width: "100%", maxWidth: READABLE_WIDTH - space.margin * 2, alignSelf: "center" }}>
        {children}
      </View>
    </View>
  );
}

/** Rows of muted blocks in the shape of the list that is loading. */
export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <View accessibilityLabel="Cargando" className="gap-inset">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className="flex-row items-center gap-inset">
          <View className="flex-1 gap-stack">
            <View className="h-[18px] rounded-control bg-muted" style={{ width: `${55 + ((i * 17) % 30)}%` }} />
            <View className="h-[14px] w-2/3 rounded-control bg-muted" />
          </View>
          <View className="h-[18px] w-[48px] rounded-control bg-muted" />
        </View>
      ))}
    </View>
  );
}

/** A failed request: what failed, in plain words, and a way to try again. */
export function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <View className="items-start gap-item py-group">
      <T kind="title">No se pudo cargar</T>
      <T kind="small">{what}</T>
      <Action label="Reintentar" tone="quiet" onPress={onRetry} />
    </View>
  );
}
