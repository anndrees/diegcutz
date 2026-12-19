import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Linking, View } from "react-native";

import { Calendar, CircleCheck, Clock, Gift, Trophy, Users } from "@/components/dc/icons";
import { Instagram } from "@/components/dc/icons";
import { PageHead } from "@/components/dc/PageHead";
import { Pill } from "@/components/dc/Pill";
import { Screen } from "@/components/dc/Screen";
import { Tx } from "@/components/dc/Tx";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { joinGiveaway, listGiveaways, type ListGiveawaysOutput } from "@/lib/api.gen";
import { MONTHS } from "@/lib/format";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { alpha, useThemeColors } from "@/lib/theme";

type Giveaway = ListGiveawaysOutput["giveaways"][number];
const shortDate = (iso: string, year = false) => {
  const d = new Date(iso);
  return `${d.getDate()} ${(MONTHS[d.getMonth()] ?? "").slice(0, 3)}${year ? ` ${d.getFullYear()}` : ""}`;
};
const endsIn = (iso: string) => {
  const hours = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 3600000));
  return hours < 24 ? `Termina en ${hours} h` : `Termina en ${Math.round(hours / 24)} días`;
};

export default function GiveawaysScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const toast = useToast();
  const { signedIn } = useAccount();
  const [list, setList] = useState<Giveaway[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [joining, setJoining] = useState<string | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    listGiveaways().then(({ giveaways }) => setList(giveaways), () => setFailed(true));
  }, []);
  useFocusEffect(load);

  const join = async (g: Giveaway) => {
    if (!signedIn) return router.push("/acceso");
    setJoining(g.id);
    // Shown as joined at once; the server confirms.
    setList((rows) => rows?.map((r) => (r.id === g.id ? { ...r, joined: true, participants: r.participants + 1 } : r)) ?? null);
    try {
      await joinGiveaway({ giveawayId: g.id });
      success();
      toast.show({ message: "¡Participando! Te has registrado en el sorteo." });
    } catch {
      setList((rows) => rows?.map((r) => (r.id === g.id ? { ...r, joined: false, participants: r.participants - 1 } : r)) ?? null);
      toast.show({ message: "No se pudo registrar tu participación." });
    } finally {
      setJoining(null);
    }
  };

  const card = { marginHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.card } as const;
  const sorted = list ? [...list.filter((g) => g.state !== "finished"), ...list.filter((g) => g.state === "finished")] : [];

  return (
    <Screen>
    <FlatList
      data={sorted}
      keyExtractor={(g) => g.id}
      contentContainerStyle={[readable, { paddingBottom: 32 }]}
      ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
      ListHeaderComponent={
        <View style={{ marginBottom: 48 }}>
          <PageHead kicker="Comunidad DIEGCUTZ" title="Puede tocarte" accent="a ti." lede="Premios, experiencias y detalles para quienes vuelven al estudio." />
        </View>
      }
      ListEmptyComponent={
        <View style={[card, { alignItems: "center", paddingVertical: 48, paddingHorizontal: 24 }]}>
          {failed ? (
            <>
              <Tx font="bodyBold" size={20} style={{ textAlign: "center" }}>
                No se pudieron cargar los sorteos
              </Tx>
              <Pill label="Reintentar" tone="soft" onPress={load} style={{ marginTop: 16 }} />
            </>
          ) : list ? (
            <>
              <Gift size={64} color={c.mutedForeground} />
              <Tx font="bodyBold" size={20} style={{ marginTop: 16, textAlign: "center" }}>
                No hay sorteos disponibles
              </Tx>
              <Tx size={16} lh={1.6} color={c.mutedForeground} style={{ marginTop: 8, textAlign: "center" }}>
                ¡Vuelve pronto para nuevas oportunidades!
              </Tx>
            </>
          ) : (
            <View accessibilityLabel="Cargando" style={{ alignSelf: "stretch", gap: 12 }}>
              <View className="bg-muted" style={{ height: 24, width: "60%", borderRadius: 8 }} />
              <View className="bg-muted" style={{ height: 16, width: "90%", borderRadius: 8 }} />
              <View className="bg-muted" style={{ height: 64, borderRadius: 8 }} />
            </View>
          )}
        </View>
      }
      renderItem={({ item: g }) =>
        g.state === "finished" ? (
          <View style={[card, { padding: 24, backgroundColor: alpha(c.muted, 0.5), flexDirection: "row", gap: 12 }]}>
            <View style={{ flex: 1 }}>
              <Tx font="bodyBold" size={18}>
                {g.title}
              </Tx>
              <Tx size={14} color={c.mutedForeground}>
                {g.prize}
              </Tx>
              <Tx size={12} color={c.mutedForeground} style={{ marginTop: 4 }}>
                {shortDate(g.startDate, true)} - {shortDate(g.endDate, true)}
              </Tx>
            </View>
            {g.winnerUsername ? (
              <View style={{ alignItems: "flex-end" }}>
                <Tx size={12} color={c.mutedForeground}>
                  Ganador
                </Tx>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Trophy size={16} color={c.foreground} />
                  <Tx font="bodyBold" size={15}>
                    @{g.winnerUsername}
                  </Tx>
                </View>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={[card, { padding: 24, gap: 16 }]}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Tx font="display" size={24} lh={1.2} ls={-0.025} color={c.primary}>
                  {g.title}
                </Tx>
                {g.description ? (
                  <Tx size={14} color={c.mutedForeground} style={{ marginTop: 8 }}>
                    {g.description}
                  </Tx>
                ) : null}
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: g.state === "active" ? c.primary : "transparent", borderWidth: 1, borderColor: g.state === "active" ? c.primary : c.border }}>
                {g.state === "active" ? <Gift size={12} color={c.primaryForeground} /> : <Clock size={12} color={c.foreground} />}
                <Tx font="bodyStrong" size={12} color={g.state === "active" ? c.primaryForeground : c.foreground}>
                  {g.state === "active" ? "Activo" : "Próximamente"}
                </Tx>
              </View>
            </View>
            <View style={{ padding: 16, backgroundColor: c.background, borderLeftWidth: 2, borderLeftColor: c.primary }}>
              <Tx font="bodyBold" size={14} upper>
                Premio
              </Tx>
              <Tx font="bodyBold" size={20}>
                {g.prize}
              </Tx>
            </View>
            {g.requirements ? (
              <View>
                <Tx font="bodyBold" size={14} color={c.mutedForeground}>
                  Requisitos:
                </Tx>
                <Tx size={14}>{g.requirements}</Tx>
              </View>
            ) : null}
            {g.instagramUrl ? (
              <Pill
                tone="soft"
                label="Ir a la publicación del sorteo"
                icon={<Instagram size={18} color={c.foreground} />}
                onPress={() => void Linking.openURL(g.instagramUrl ?? "")}
              />
            ) : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 8 }}>
              {[
                { Icon: Calendar, text: `${shortDate(g.startDate)} - ${shortDate(g.endDate, true)}` },
                { Icon: Users, text: `${g.participants} participantes` },
                ...(g.state === "active" ? [{ Icon: Clock, text: endsIn(g.endDate) }] : []),
              ].map(({ Icon, text }) => (
                <View key={text} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Icon size={16} color={c.mutedForeground} />
                  <Tx size={14}>{text}</Tx>
                </View>
              ))}
            </View>
            {g.state === "active" ? (
              g.joined ? (
                <Pill tone="soft" disabled label="Ya estás participando" icon={<CircleCheck size={16} color={c.success} />} onPress={() => {}} />
              ) : (
                <Pill label="¡Participar!" busy={joining === g.id} icon={<Gift size={16} color={c.primaryForeground} />} onPress={() => void join(g)} />
              )
            ) : null}
          </View>
        )
      }
    />
    </Screen>
  );
}
