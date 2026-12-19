import { Redirect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action } from "@/components/dc/Action";
import { T } from "@/components/dc/T";
import { signOut, useAccount } from "@/lib/account";
import { deleteMyAccount, getAppLinks, type GetAppLinksOutput } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

export default function AccountScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { ready, signedIn, me } = useAccount();
  const [links, setLinks] = useState<GetAppLinksOutput | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    getAppLinks().then(setLinks, () => {});
  }, []);

  if (ready && !signedIn) return <Redirect href="/acceso" />;

  const rows = links
    ? [
        { title: "Privacidad", url: links.privacyUrl },
        { title: "Términos", url: links.termsUrl },
      ]
    : [];

  const remove = async () => {
    setDeleting(true);
    setProblem(null);
    try {
      await deleteMyAccount();
      await signOut();
      router.dismissTo("/");
    } catch {
      setProblem("No se pudo eliminar la cuenta. Inténtalo de nuevo.");
      setDeleting(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={[readable, { paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group }]}
    >
      {me ? (
        <>
          <T kind="display" accessibilityRole="header">
            {me.fullName}
          </T>
          <T kind="small">@{me.username}</T>
          {me.membership ? <T className="mt-item">Club {me.membership.name}</T> : null}
        </>
      ) : (
        <View accessibilityLabel="Cargando" className="gap-stack">
          <View className="h-[34px] w-2/3 rounded-control bg-muted" />
          <View className="h-[16px] w-1/3 rounded-control bg-muted" />
        </View>
      )}

      <View className="mt-group">
        {rows.map((row, index) => (
          <View key={row.title}>
            {index > 0 ? <View className="h-hairline bg-border" /> : null}
            <Pressable
              accessibilityRole="link"
              className="min-h-[52px] flex-row items-center active:opacity-60"
              onPress={() => {
                tick();
                void WebBrowser.openBrowserAsync(row.url);
              }}
            >
              <T className="flex-1">{row.title}</T>
              <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
            </Pressable>
          </View>
        ))}
      </View>

      <View className="mt-group gap-item">
        <Action
          label="Cerrar sesión"
          tone="quiet"
          onPress={() => {
            void signOut().then(() => router.dismissTo("/"));
          }}
        />
      </View>

      <View className="mt-pause gap-item">
        {confirming ? (
          <>
            <T kind="strong">¿Eliminar tu cuenta?</T>
            <T kind="small">Se borran tus citas, tus puntos y tus valoraciones. No se puede deshacer.</T>
            <Action label="Sí, eliminar mi cuenta" tone="danger" busy={deleting} onPress={() => void remove()} />
            <Action label="Cancelar" tone="quiet" disabled={deleting} onPress={() => setConfirming(false)} />
          </>
        ) : (
          <Pressable
            accessibilityRole="button"
            className="min-h-[44px] justify-center active:opacity-60"
            onPress={() => setConfirming(true)}
          >
            <T className="text-destructive">Eliminar cuenta</T>
          </Pressable>
        )}
        {problem ? (
          <T accessibilityLiveRegion="polite" className="text-destructive">
            {problem}
          </T>
        ) : null}
      </View>
    </ScrollView>
  );
}
