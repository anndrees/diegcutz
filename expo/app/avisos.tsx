import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { Empty, Pending, Toggle, useLoad } from "@/components/dc/admin";
import { Bell, Inbox } from "@/components/dc/icons";
import { Label, Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useAccount } from "@/lib/account";
import { listNotifications, updateNotificationPreferences, type ListNotificationsOutput } from "@/lib/api.gen";
import { inboxSeenAt, markInboxSeen } from "@/lib/inbox";
import { alpha, useThemeColors } from "@/lib/theme";

type Preferences = ListNotificationsOutput["preferences"];
const KINDS: { key: keyof Preferences; label: string; detail: string }[] = [
  { key: "bookingConfirmations", label: "Reservas confirmadas", detail: "Al reservar, cambiar o cancelar una cita." },
  { key: "chatMessages", label: "Mensajes de la barbería", detail: "Cuando te responden en el chat." },
  { key: "giveaways", label: "Sorteos", detail: "Sorteos nuevos y si has ganado." },
  { key: "promotions", label: "Novedades y promociones", detail: "Avisos generales de DIEGCUTZ." },
];
const when = (iso: string) => new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function InboxScreen() {
  const c = useThemeColors();
  const { ready, signedIn } = useAccount();
  const { data, setData, failed, reload, refreshing, refresh } = useLoad(listNotifications);
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [problem, setProblem] = useState(false);

  // What was new stays marked while the inbox is open; the next visit starts from here.
  const newest = data?.items[0]?.createdAt;
  useEffect(() => {
    void inboxSeenAt().then(setSeenAt);
  }, []);
  useEffect(() => {
    if (newest && seenAt !== null) void markInboxSeen(newest);
  }, [newest, seenAt]);

  if (ready && !signedIn) return <Redirect href="/acceso" />;

  const set = (key: keyof Preferences, value: boolean) => {
    if (!data) return;
    const before = data.preferences;
    setProblem(false);
    // The switch moves at once and goes back if the shop's server refuses it.
    setData({ ...data, preferences: { ...before, [key]: value } });
    updateNotificationPreferences({ [key]: value }).catch(() => {
      setData((current) => (current ? { ...current, preferences: before } : current));
      setProblem(true);
    });
  };
  const fresh = (iso: string) => seenAt !== null && (!seenAt || new Date(iso).getTime() > new Date(seenAt).getTime());

  return (
    <Sub place="Tu perfil" kicker="De la barbería para ti" title="Tus" accent="avisos." refreshing={refreshing} onRefresh={refresh}>
      {!data ? (
        <Pending failed={failed} what="tus avisos" onRetry={() => void reload()} />
      ) : (
        <>
          <Label icon={<Inbox size={16} color={c.primary} />}>Recibidos</Label>
          {data.items.length ? (
            data.items.map((notice) => (
              <Panel key={notice.id} padding={14} gap={4}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  {fresh(notice.createdAt) ? <View accessibilityLabel="Nuevo" style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.primary }} /> : null}
                  <Tx font="bodyStrong" size={15} style={{ flex: 1 }}>
                    {notice.title}
                  </Tx>
                  <Tx size={12} color={c.mutedForeground}>
                    {when(notice.createdAt)}
                  </Tx>
                </View>
                <Tx size={14} color={alpha(c.foreground, 0.75)}>
                  {notice.body}
                </Tx>
              </Panel>
            ))
          ) : (
            <Empty>Aquí verás los avisos de la barbería: confirmaciones de reserva, sorteos y novedades.</Empty>
          )}

          <Panel gap={6}>
            <Label icon={<Bell size={16} color={c.primary} />}>Qué quieres recibir</Label>
            {KINDS.map((kind) => (
              <Toggle key={kind.key} label={kind.label} detail={kind.detail} value={data.preferences[kind.key]} onChange={(value) => set(kind.key, value)} />
            ))}
            {problem ? (
              <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
                No se pudo guardar el cambio. Inténtalo de nuevo.
              </Tx>
            ) : null}
          </Panel>
        </>
      )}
    </Sub>
  );
}
