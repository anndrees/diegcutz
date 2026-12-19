import { Redirect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action } from "@/components/dc/Action";
import { T } from "@/components/dc/T";
import { useDraft } from "@/lib/booking-draft";
import { capitalize, longDate, price } from "@/lib/format";
import { tempo, useReduceMotion } from "@/lib/motion";
import { symbolProps } from "@/lib/symbols";
import { fonts, space, useThemeColors } from "@/lib/theme";

export default function DoneScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const reduceMotion = useReduceMotion();
  const { confirmed } = useDraft();
  const cut = useSharedValue(reduceMotion ? 1 : 0);
  const check = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) return;
    // The red cut crosses first, then the check lands on it.
    cut.value = withSpring(1, { dampingRatio: 1, duration: tempo.screen });
    check.value = withDelay(260, withSpring(1, { dampingRatio: 0.8, duration: tempo.card }));
  }, [cut, check, reduceMotion]);

  const cutStyle = useAnimatedStyle(() => ({ transform: [{ rotate: "-14deg" }, { scaleX: cut.value }] }));
  const checkStyle = useAnimatedStyle(() => ({ opacity: check.value, transform: [{ scale: 0.6 + 0.4 * check.value }] }));

  if (!confirmed) return <Redirect href="/" />;

  return (
    <View
      className="flex-1 bg-foreground"
      style={{ paddingTop: insets.top + space.pause, paddingBottom: insets.bottom + space.margin, paddingHorizontal: space.margin }}
    >
      <View className="flex-1 justify-center">
        <View className="h-[120px] justify-center">
          <Animated.View
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={[{ position: "absolute", backgroundColor: colors.primary, height: 10, top: 55, left: -80, right: -80 }, cutStyle]}
          />
          <Animated.View style={checkStyle}>
            <View className="h-[96px] w-[96px] items-center justify-center rounded-full" style={{ backgroundColor: colors.success }}>
              <SymbolView {...symbolProps("checkmark")} size={60} tintColor={colors.card} />
            </View>
          </Animated.View>
        </View>
        <T kind="display" accessibilityRole="header" className="mt-group text-card" style={{ fontSize: 56, lineHeight: 66, letterSpacing: -2 }}>
          Todo listo.
        </T>
        <T className="mt-item text-card" style={{ fontFamily: fonts.serifItalic, fontSize: 28, lineHeight: 34 }}>
          Nos vemos pronto.
        </T>
        <T className="mt-group text-card">
          {capitalize(longDate(confirmed.date))} a las {confirmed.time}
        </T>
        <T kind="small" className="mt-inline" style={{ color: colors.border }}>
          {price(confirmed.total)} · Se paga en la barbería
        </T>
      </View>
      <Action label="Volver al inicio" onPress={() => router.dismissTo("/")} />
    </View>
  );
}
