import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BackBar } from "@/components/dc/BackBar";
import { Ground } from "@/components/dc/Ground";
import { ChevronRight, Search } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Tx } from "@/components/dc/Tx";
import { listAdminClients, type ListAdminClientsOutput } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { alpha, fonts, useThemeColors } from "@/lib/theme";

export default function AdminClientsScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [result, setResult] = useState<ListAdminClientsOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // The list follows what is typed, a moment after the last key.
  useEffect(() => {
    let live = true;
    setFailed(false);
    const timer = setTimeout(
      () =>
        listAdminClients(search.trim() ? { search: search.trim() } : {}).then(
          (next) => live && setResult(next),
          () => live && setFailed(true),
        ),
      search ? 300 : 0,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [search, attempt]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <Ground />
        <FlatList
          data={result?.clients ?? []}
          keyExtractor={(p) => p.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[readable, { paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 }]}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          ListHeaderComponent={
            <View style={{ gap: 14, marginBottom: 14 }}>
              <BackBar label="Administración" />
              <Tx font="displayMedium" size={11.8} lh={1.2} ls={0.14} upper color={c.primary} style={{ marginTop: 12 }}>
                {result ? `${result.total} clientes` : "Clientes"}
              </Tx>
              <Tx accessibilityRole="header" font="display" size={30} lh={1.1} ls={-0.025}>
                Clientes
              </Tx>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 46, paddingHorizontal: 16, borderRadius: 23, borderWidth: 1, borderColor: alpha(c.foreground, 0.25), backgroundColor: c.card }}>
                <Search size={18} color={c.mutedForeground} />
                <TextInput
                  accessibilityLabel="Buscar cliente"
                  placeholder="Buscar por nombre o usuario"
                  placeholderTextColor={c.mutedForeground}
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={search}
                  onChangeText={setSearch}
                  style={{ flex: 1, minHeight: 44, color: c.foreground, fontFamily: fonts.body, fontSize: 16 }}
                />
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={{ padding: 24, borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, gap: 12 }}>
              {failed ? (
                <>
                  <Tx size={15}>No se pudieron cargar los clientes.</Tx>
                  <Pill tone="soft" label="Reintentar" onPress={() => setAttempt((n) => n + 1)} />
                </>
              ) : result ? (
                <Tx size={15} color={c.mutedForeground}>
                  {search ? "Ningún cliente coincide con esa búsqueda." : "Todavía no hay clientes registrados."}
                </Tx>
              ) : (
                <View accessibilityLabel="Cargando" style={{ gap: 12 }}>
                  <View className="bg-muted" style={{ height: 20, width: "60%", borderRadius: 8 }} />
                  <View className="bg-muted" style={{ height: 20, width: "80%", borderRadius: 8 }} />
                  <View className="bg-muted" style={{ height: 20, width: "50%", borderRadius: 8 }} />
                </View>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.fullName}, @${item.username}`}
              className="active:opacity-70"
              style={{ minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}
              onPress={() => {
                tick();
                router.push({ pathname: "/admin/cliente", params: { id: item.id } });
              }}
            >
              <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: alpha(c.primary, 0.14) }}>
                <Tx font="displayBold" size={15} color={c.primary}>
                  {item.fullName.split(/\s+/).map((n) => n[0] ?? "").join("").slice(0, 2).toUpperCase()}
                </Tx>
              </View>
              <View style={{ flex: 1 }}>
                <Tx font="bodyStrong" size={15} numberOfLines={1}>
                  {item.fullName}
                </Tx>
                <Tx size={12.5} color={c.mutedForeground} numberOfLines={1}>
                  @{item.username} · {item.contact}
                </Tx>
              </View>
              {item.banned || item.restricted ? (
                <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: alpha(c.destructive, 0.12) }}>
                  <Tx font="bodyStrong" size={11} color={c.destructive}>
                    {item.banned ? "Suspendido" : "Restringido"}
                  </Tx>
                </View>
              ) : null}
              <ChevronRight size={16} color={c.mutedForeground} />
            </Pressable>
          )}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
