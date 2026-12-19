import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// DIEGCUTZ: a barbershop poster that opens on the appointment. Paper, ink and signal red; Archivo 800 display,
// Instrument Serif italic for the red word, DM Sans for text. One light appearance, like the website.
export const fonts = {
  // Archivo cut at the widths the website uses: the wide 900 of the wordmark, the 800 of headings, 700 for names.
  brand: "ArchivoDC-Brand",
  black: "ArchivoDC-Black",
  display: "ArchivoDC-Display",
  displayBold: "ArchivoDC-Bold",
  displayMedium: "ArchivoDC-Medium",
  serif: "InstrumentSerif_400Regular",
  serifItalic: "InstrumentSerif_400Regular_Italic",
  body: "DMSans_400Regular",
  bodyMedium: "DMSans_500Medium",
  bodyStrong: "DMSans_600SemiBold",
  bodyBold: "DMSans_700Bold",
} as const;

/** A theme color at an opacity, as the website's `hsl(var(--ink) / .12)`. */
export const alpha = (hex: string, opacity: number) =>
  `${hex}${Math.round(Math.max(0, Math.min(1, opacity)) * 255).toString(16).padStart(2, "0")}`;

export const palette = {
  light: {
    background: "#efece7",
    foreground: "#161413",
    card: "#f7f6f2",
    cardForeground: "#161413",
    primary: "#f03619",
    primaryForeground: "#f7f6f2",
    secondary: "#e0ddd7",
    secondaryForeground: "#161413",
    muted: "#e0ddd7",
    mutedForeground: "#605c57",
    destructive: "#b81e1e",
    success: "#27a352",
    few: "#f59e0b",
    warning: "#e6ac05",
    destructiveForeground: "#f7f6f2",
    border: "#d1cec9",
    input: "#e0ddd7",
  },
  dark: {
    background: "#efece7",
    foreground: "#161413",
    card: "#f7f6f2",
    cardForeground: "#161413",
    primary: "#f03619",
    primaryForeground: "#f7f6f2",
    secondary: "#e0ddd7",
    secondaryForeground: "#161413",
    muted: "#e0ddd7",
    mutedForeground: "#605c57",
    destructive: "#b81e1e",
    success: "#27a352",
    few: "#f59e0b",
    warning: "#e6ac05",
    destructiveForeground: "#f7f6f2",
    border: "#d1cec9",
    input: "#e0ddd7",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
