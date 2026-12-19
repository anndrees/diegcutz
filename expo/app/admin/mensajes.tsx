import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BackBar } from "@/components/dc/BackBar";
import { Ground } from "@/components/dc/Ground";
import { ChevronRight, MessageCircle } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Tx } from "@/components/dc/Tx";
import { listAdminChats, type ListAdminChatsOutput } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

const when = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` : `${d.getDate()}/${d.getMonth() + 1}`;
};

export default function AdminChatsScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [chats, setChats] = useState<ListAdminChatsOutput["chats"] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    return listAdminChats().then(({ chats: next }) => setChats(next), () => setFailed(true));
  }, []);
  // Customers write at any time: the list is read again on every return and every few seconds while in view.
  useFocusEffect(
    useCallback(() => {
      void load();
      const timer = setInterval(() => void load(), 15000);
      return () => clearInterval(timer);
    }, [load]),
  );

  return (
    <View className="flex-1 bg-background">
      <Ground />
      <FlatList
        data={chats ?? []}
        keyExtractor={(chat) => chat.id}
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          void load().finally(() => setRefreshing(false));
        }}
        contentContainerStyle={[readable, { paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 }]}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 14 }}>
            <BackBar label="Administración" />
            <Tx font="displayMedium" size={11.8} lh={1.2} ls={0.14} upper color={c.primary} style={{ marginTop: 12 }}>
              Chat con clientes
            </Tx>
            <Tx accessibilityRole="header" font="display" size={30} lh={1.1} ls={-0.025}>
              Mensajes
            </Tx>
          </View>
        }
        ListEmptyComponent={
          <View style={{ padding: 24, borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, gap: 12, alignItems: "center" }}>
            {failed ? (
              <>
                <Tx size={15}>No se pudieron cargar los mensajes.</Tx>
                <Pill tone="soft" label="Reintentar" onPress={() => void load()} />
              </>
            ) : chats ? (
              <>
                <MessageCircle size={44} color={c.mutedForeground} />
                <Tx size={15} color={c.mutedForeground} style={{ textAlign: "center" }}>
                  Cuando un cliente te escriba, su conversación aparecerá aquí.
                </Tx>
              </>
            ) : (
              <View accessibilityLabel="Cargando" style={{ alignSelf: "stretch", gap: 12 }}>
                <View className="bg-muted" style={{ height: 20, width: "60%", borderRadius: 8 }} />
                <View className="bg-muted" style={{ height: 20, width: "85%", borderRadius: 8 }} />
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.fullName}${item.unread ? ", sin leer" : ""}: ${item.lastMessage}`}
            className="active:opacity-70"
            style={{ minHeight: 68, flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: item.unread ? c.primary : c.border, backgroundColor: c.card, opacity: item.archived ? 0.6 : 1 }}
            onPress={() => {
              tick();
              router.push({ pathname: "/admin/chat", params: { id: item.id } });
            }}
          >
            {item.unread ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary }} /> : null}
            <View style={{ flex: 1 }}>
              <Tx font={item.unread ? "bodyBold" : "bodyStrong"} size={15} numberOfLines={1}>
                {item.fullName}
                {item.username ? (
                  <Tx size={12.5} color={c.mutedForeground}>
                    {`  @${item.username}`}
                  </Tx>
                ) : null}
              </Tx>
              <Tx size={13} color={c.mutedForeground} numberOfLines={1}>
                {item.lastMessage || "Sin mensajes"}
              </Tx>
            </View>
            <Tx size={12} color={c.mutedForeground}>
              {when(item.lastAt)}
            </Tx>
            <ChevronRight size={16} color={c.mutedForeground} />
          </Pressable>
        )}
      />
    </View>
  );
}
