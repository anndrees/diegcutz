import { Redirect, useRouter } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Check } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Tx } from "@/components/dc/Tx";
import { useDraft } from "@/lib/booking-draft";
import { capitalize, euro, longDate } from "@/lib/format";
import { tempo, useReduceMotion } from "@/lib/motion";
import { alpha, useThemeColors } from "@/lib/theme";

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
    <View style={{ flex: 1, backgroundColor: colors.foreground, paddingTop: insets.top + 48, paddingBottom: insets.bottom + 20, paddingHorizontal: 20 }}>
      <View style={{ flex: 1, justifyContent: "center" }}>
        <View style={{ height: 120, justifyContent: "center" }}>
          <Animated.View
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={[{ position: "absolute", backgroundColor: colors.primary, height: 10, top: 55, left: -80, right: -80 }, cutStyle]}
          />
          <Animated.View style={checkStyle}>
            <View style={{ width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center", backgroundColor: colors.success }}>
              <Check size={56} color={colors.card} strokeWidth={3} />
            </View>
          </Animated.View>
        </View>
        <Tx accessibilityRole="header" font="brand" size={46} lh={1.05} ls={-0.02} upper color={colors.background} style={{ marginTop: 32 }}>
          Todo listo
        </Tx>
        <Tx font="serifItalic" size={30} lh={1.2} color={colors.primary} style={{ marginTop: 10 }}>
          Nos vemos pronto.
        </Tx>
        <Tx font="bodyBold" size={17} color={colors.background} style={{ marginTop: 32 }}>
          {capitalize(longDate(confirmed.date))} a las {confirmed.time.slice(0, 5)}
        </Tx>
        <Tx size={14} color={alpha(colors.background, 0.65)} style={{ marginTop: 4 }}>
          {euro(confirmed.total)} · El pago se realizará en la barbería
        </Tx>
      </View>
      <Pill label="Volver al inicio" height={52} onPress={() => router.dismissTo("/")} />
    </View>
  );
}
