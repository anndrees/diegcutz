import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Pattern, Rect } from "react-native-svg";

import { useThemeColors } from "@/lib/theme";

/** The website's paper: a faint dot every 22 points behind every customer screen. */
export function Ground() {
  const colors = useThemeColors();
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="dc-dots" width={22} height={22} patternUnits="userSpaceOnUse">
            <Circle cx={1} cy={1} r={1} fill={colors.foreground} fillOpacity={0.08} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#dc-dots)" />
      </Svg>
    </View>
  );
}
