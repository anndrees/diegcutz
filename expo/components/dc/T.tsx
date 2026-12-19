import { Text, type TextProps } from "react-native";

import { fonts } from "@/lib/theme";
import { cn } from "@/lib/utils";

// DIEGCUTZ type roles: Archivo for names and titles, DM Sans for everything read.
const roles = {
  display: { className: "text-[34px] text-foreground", font: fonts.display, lineHeight: 41, letterSpacing: -1 },
  title: { className: "text-[22px] text-foreground", font: fonts.display, lineHeight: 28, letterSpacing: -0.5 },
  strong: { className: "text-[17px] text-foreground", font: fonts.bodyStrong, lineHeight: 22, letterSpacing: 0 },
  body: { className: "text-[17px] text-foreground", font: fonts.body, lineHeight: 24, letterSpacing: 0 },
  small: { className: "text-[15px] text-muted-foreground", font: fonts.body, lineHeight: 20, letterSpacing: 0 },
} as const;

export function T({ kind = "body", className, style, ...props }: TextProps & { kind?: keyof typeof roles }) {
  const r = roles[kind];
  return (
    <Text
      className={cn(r.className, className)}
      style={[{ fontFamily: r.font, lineHeight: r.lineHeight, letterSpacing: r.letterSpacing }, style]}
      {...props}
    />
  );
}
