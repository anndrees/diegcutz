import type { Ref } from "react";
import { TextInput, type TextInputInstance, type TextInputProps, View } from "react-native";

import { alpha, fonts, useThemeColors } from "@/lib/theme";

import { Tx } from "./Tx";

type Props = TextInputProps & { label: string; hint?: string | null; hintTone?: "muted" | "bad" | "good"; ref?: Ref<TextInputInstance> };

/** The website's pill field with its label above. */
export function Field({ label, hint, hintTone = "muted", style, ...props }: Props) {
  const c = useThemeColors();
  return (
    <View style={{ gap: 6 }}>
      <Tx font="bodyMedium" size={14}>
        {label}
      </Tx>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.mutedForeground}
        style={[
          {
            minHeight: props.multiline ? 96 : 46,
            paddingHorizontal: 18,
            paddingVertical: props.multiline ? 12 : 0,
            borderRadius: 23,
            borderWidth: 1,
            borderColor: alpha(c.foreground, 0.25),
            backgroundColor: c.card,
            color: c.foreground,
            fontFamily: fonts.body,
            fontSize: 16,
            textAlignVertical: props.multiline ? "top" : "center",
          },
          style,
        ]}
        {...props}
      />
      {hint ? (
        <Tx accessibilityLiveRegion="polite" size={13} color={hintTone === "bad" ? c.destructive : hintTone === "good" ? c.success : c.mutedForeground}>
          {hint}
        </Tx>
      ) : null}
    </View>
  );
}
