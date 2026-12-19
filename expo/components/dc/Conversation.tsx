import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BackBar } from "@/components/dc/BackBar";
import { Ground } from "@/components/dc/Ground";
import { MessageCircle, Send } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Tx } from "@/components/dc/Tx";
import type { GetChatOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { alpha, fonts, useThemeColors } from "@/lib/theme";

export type Message = GetChatOutput["messages"][number];
export const clock = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** One conversation: the bubbles and the bar to write in. Shared by the customer's chat and the shop's. */
export function Conversation({
  place,
  me,
  messages,
  failed,
  onRetry,
  onSend,
  empty,
}: {
  place: string;
  /** Whose bubbles sit on the right, in red. */
  me: Message["from"];
  messages: Message[] | null;
  failed: boolean;
  onRetry: () => void;
  onSend: (text: string) => Promise<void>;
  empty: string;
}) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState(false);

  const send = async () => {
    const message = text.trim();
    if (!message || sending) return;
    setSending(true);
    setProblem(false);
    try {
      await onSend(message);
      setText("");
    } catch {
      setProblem(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <Ground />
        <View style={[readable, { paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: 8 }]}>
          <BackBar label={place} />
        </View>
        <FlatList
          // Newest at the bottom, and the list opens there.
          inverted
          data={messages ? [...messages].reverse() : []}
          keyExtractor={(m) => m.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[readable, { paddingHorizontal: 16, paddingVertical: 12, gap: 8, flexGrow: 1 }]}
          ListEmptyComponent={
            // An inverted list draws its empty state upside down.
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24, transform: [{ scaleY: -1 }] }}>
              {failed ? (
                <>
                  <Tx size={15} style={{ textAlign: "center" }}>
                    No se pudieron cargar los mensajes.
                  </Tx>
                  <Pill tone="soft" label="Reintentar" onPress={onRetry} />
                </>
              ) : messages ? (
                <>
                  <MessageCircle size={44} color={c.mutedForeground} />
                  <Tx size={15} color={c.mutedForeground} style={{ textAlign: "center" }}>
                    {empty}
                  </Tx>
                </>
              ) : (
                <View accessibilityLabel="Cargando" style={{ alignSelf: "stretch", gap: 10 }}>
                  <View className="bg-muted" style={{ height: 40, width: "60%", borderRadius: 18 }} />
                  <View className="bg-muted" style={{ height: 40, width: "45%", borderRadius: 18, alignSelf: "flex-end" }} />
                </View>
              )}
            </View>
          }
          renderItem={({ item }) => {
            const mine = item.from === me;
            return (
              <View
                accessible
                accessibilityLabel={`${mine ? "Tú" : item.from === "shop" ? "DIEGCUTZ" : item.from === "customer" ? "Cliente" : "Mensaje"}, ${clock(item.sentAt)}: ${item.text}`}
                style={{
                  alignSelf: mine ? "flex-end" : "flex-start",
                  maxWidth: "82%",
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                  borderRadius: 18,
                  borderBottomRightRadius: mine ? 4 : 18,
                  borderBottomLeftRadius: mine ? 18 : 4,
                  backgroundColor: mine ? c.primary : c.card,
                  borderWidth: mine ? 0 : 1,
                  borderColor: c.border,
                }}
              >
                <Tx size={15} color={mine ? c.primaryForeground : c.foreground}>
                  {item.text}
                </Tx>
                <Tx size={10.5} color={mine ? alpha(c.primaryForeground, 0.7) : c.mutedForeground} style={{ marginTop: 2, textAlign: "right" }}>
                  {clock(item.sentAt)}
                </Tx>
              </View>
            );
          }}
        />
        <View style={[readable, { paddingHorizontal: 16, paddingTop: 8, paddingBottom: insets.bottom + 10, gap: 6 }]}>
          {problem ? (
            <Tx accessibilityLiveRegion="polite" size={13} color={c.destructive}>
              No se pudo enviar el mensaje. Inténtalo de nuevo.
            </Tx>
          ) : null}
          <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
            <TextInput
              accessibilityLabel="Escribe un mensaje"
              placeholder="Escribe un mensaje…"
              placeholderTextColor={c.mutedForeground}
              multiline
              rows={1}
              maxLength={1000}
              value={text}
              onChangeText={setText}
              style={{ flex: 1, minHeight: 46, maxHeight: 120, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 23, borderWidth: 1, borderColor: alpha(c.foreground, 0.25), backgroundColor: c.card, color: c.foreground, fontFamily: fonts.body, fontSize: 16 }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Enviar"
              aria-disabled={!text.trim() || sending}
              disabled={!text.trim() || sending}
              className="active:opacity-70"
              style={{ width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", backgroundColor: c.primary, opacity: !text.trim() || sending ? 0.5 : 1 }}
              onPress={() => void send()}
            >
              <Send size={19} color={c.primaryForeground} />
            </Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
