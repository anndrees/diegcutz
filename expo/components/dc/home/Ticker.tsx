import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

import { useReduceMotion } from "@/lib/motion";
import { useThemeColors } from "@/lib/theme";

import { Tx } from "../Tx";

/** The red strip of notices that runs under the hero. With reduced motion it stands still. */
export function Ticker({ items }: { items: string[] }) {
  const c = useThemeColors();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (!width || reduce) return;
    x.value = 0;
    x.value = withRepeat(withTiming(-width, { duration: width * 28, easing: Easing.linear }), -1);
    return () => cancelAnimation(x);
  }, [width, reduce, x]);
  const moving = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const row = (key: string, measure?: boolean) => (
    <View key={key} style={{ flexDirection: "row", gap: 32, paddingRight: 32 }} onLayout={measure ? (e) => setWidth(e.nativeEvent.layout.width) : undefined}>
      {items.map((text, i) => (
        <Tx key={i} font="displayBold" size={12.5} lh={1.3} ls={0.06} upper color={c.background}>
          {text}
        </Tx>
      ))}
    </View>
  );
  return (
    <View accessibilityLabel={`Avisos: ${items.join(", ")}`} style={{ marginHorizontal: 16, overflow: "hidden", borderRadius: 999, backgroundColor: c.primary, paddingVertical: 9 }}>
      <Animated.View style={[{ flexDirection: "row", width: 100000 }, moving]}>{[row("a", true), row("b"), row("c")]}</Animated.View>
    </View>
  );
}
