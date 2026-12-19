import { Text, type TextProps } from "react-native";

import { fonts, useThemeColors } from "@/lib/theme";

type Props = TextProps & {
  /** A face from the theme: Archivo for names and numbers, DM Sans for everything read, the serif for the red word. */
  font?: keyof typeof fonts;
  size?: number;
  color?: string;
  /** Line height as a multiple of the size, as the website's CSS states it. */
  lh?: number;
  /** Letter spacing in em. */
  ls?: number;
  upper?: boolean;
};

/** Text set the way the website sets it: face, size, leading and tracking straight from its stylesheet. */
export function Tx({ font = "body", size = 15, color, lh = 1.4, ls = 0, upper, style, ...props }: Props) {
  const colors = useThemeColors();
  return (
    <Text
      style={[
        {
          fontFamily: fonts[font],
          fontSize: size,
          lineHeight: Math.round(size * lh),
          letterSpacing: ls * size,
          color: color ?? colors.foreground,
          textTransform: upper ? "uppercase" : "none",
        },
        style,
      ]}
      {...props}
    />
  );
}
