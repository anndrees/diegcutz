import { useFocusEffect, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { ArrowUpRight, CalendarDays, Crown, LogIn, LogOut, Trash2 } from "@/components/dc/icons";
import { PageHead } from "@/components/dc/PageHead";
import { Pill } from "@/components/dc/Pill";
import { Screen } from "@/components/dc/Screen";
import { Tx } from "@/components/dc/Tx";
import { signOut, useAccount } from "@/lib/account";
import { deleteMyAccount, getAppLinks, listMyBookings, type GetAppLinksOutput, type ListMyBookingsOutput } from "@/lib/api.gen";
import { capitalize, longDate } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { alpha, useThemeColors } from "@/lib/theme";

export default function ProfileScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const { ready, signedIn, me } = useAccount();
  const [links, setLinks] = useState<GetAppLinksOutput | null>(null);
  const [next, setNext] = useState<ListMyBookingsOutput["upcoming"][number] | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    getAppLinks().then(setLinks, () => {});
  }, []);
  // The next appointment is read again whenever this screen comes back, such as after booking.
  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return setNext(null);
      listMyBookings().then(({ upcoming }) => setNext(upcoming[0] ?? null), () => {});
    }, [signedIn]),
  );

  const card = { borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, padding: 20 } as const;

  if (ready && !signedIn) {
    return (
      <Screen>
      <ScrollView contentContainerStyle={[readable, { paddingBottom: 32 }]}>
        <PageHead kicker="Área cliente" title="Entra o crea" accent="tu cuenta." lede="Tus citas, tu club y tus sorteos, con la misma cuenta que en diegcutz.es." />
        <View style={{ padding: 16, paddingTop: 32 }}>
          <Pill label="Iniciar sesión / Registrarse" height={52} icon={<LogIn size={18} color={c.primaryForeground} />} onPress={() => router.push("/acceso")} />
        </View>
      </ScrollView>
      </Screen>
    );
  }

  const remove = async () => {
    setDeleting(true);
    setProblem(null);
    try {
      await deleteMyAccount();
      await signOut();
      router.navigate("/");
    } catch {
      setProblem("No se pudo eliminar la cuenta. Inténtalo de nuevo.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Screen>
    <ScrollView contentContainerStyle={[readable, { paddingBottom: 32 }]}>
      <PageHead kicker="Área cliente" title={me?.fullName.trim().split(/\s+/)[0] ?? "Tu perfil"} accent={me ? `@${me.username}` : " "} />
      <View style={{ paddingHorizontal: 16, paddingTop: 24, gap: 16 }}>
        <View style={card}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <CalendarDays size={18} color={c.primary} />
            <Tx font="displayMedium" size={11.2} ls={0.14} upper color={c.primary}>
              Tu próxima cita
            </Tx>
          </View>
          {next ? (
            <>
              <Tx font="black" size={48} lh={1.1} style={{ marginTop: 8, fontVariant: ["tabular-nums"] }}>
                {next.time.slice(0, 5)}
              </Tx>
              <Tx font="bodyBold" size={16}>
                {capitalize(longDate(next.date))}
              </Tx>
            </>
          ) : (
            <>
              <Tx size={15} color={c.mutedForeground} style={{ marginTop: 8, marginBottom: 14 }}>
                Cuando reserves, tu cita aparecerá aquí.
              </Tx>
              <Pill label="Reservar cita" onPress={() => router.navigate("/reservar")} />
            </>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={me?.membership ? `Club ${me.membership.name}` : "Club DIEGCUTZ: ver membresías"}
          className="active:opacity-80"
          style={[card, { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: c.foreground, borderColor: c.foreground }]}
          onPress={() => {
            tick();
            router.navigate("/club");
          }}
        >
          <Crown size={22} color={c.background} />
          <View style={{ flex: 1 }}>
            <Tx font="displayBold" size={16} color={c.background}>
              {me?.membership ? `Club ${me.membership.name}` : "Club DIEGCUTZ"}
            </Tx>
            <Tx size={11.8} color={alpha(c.background, 0.6)}>
              {me?.membership ? "Tu membresía activa" : "Ventajas mensuales"}
            </Tx>
          </View>
          <ArrowUpRight size={18} color={c.background} />
        </Pressable>

        <View style={[card, { paddingVertical: 6 }]}>
          {[
            { title: "Privacidad", url: links?.privacyUrl },
            { title: "Condiciones", url: links?.termsUrl },
          ].map((row, i) => (
            <Pressable
              key={row.title}
              accessibilityRole="link"
              className="active:opacity-60"
              style={{ minHeight: 52, flexDirection: "row", alignItems: "center", borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}
              onPress={() => {
                tick();
                if (row.url) void WebBrowser.openBrowserAsync(row.url);
              }}
            >
              <Tx font="bodyMedium" size={15} style={{ flex: 1 }}>
                {row.title}
              </Tx>
              <ArrowUpRight size={16} color={c.mutedForeground} />
            </Pressable>
          ))}
        </View>

        <Pill tone="soft" label="Cerrar sesión" icon={<LogOut size={16} color={c.foreground} />} onPress={() => void signOut().then(() => router.navigate("/"))} />

        {confirming ? (
          <View style={[card, { gap: 12, borderColor: alpha(c.destructive, 0.4) }]}>
            <Tx font="displayBold" size={16}>
              ¿Eliminar tu cuenta?
            </Tx>
            <Tx size={14} color={c.mutedForeground}>
              Se borran tus citas, tus puntos y tus valoraciones. No se puede deshacer.
            </Tx>
            <Pressable
              accessibilityRole="button"
              aria-disabled={deleting}
              disabled={deleting}
              className="active:opacity-70"
              style={{ minHeight: 46, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: c.destructive, opacity: deleting ? 0.5 : 1 }}
              onPress={() => void remove()}
            >
              <Tx font="bodyStrong" size={12} ls={0.08} upper color={c.destructiveForeground}>
                {deleting ? "Eliminando…" : "Sí, eliminar mi cuenta"}
              </Tx>
            </Pressable>
            <Pill tone="soft" label="Cancelar" disabled={deleting} onPress={() => setConfirming(false)} />
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            className="active:opacity-60"
            style={{ minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
            onPress={() => setConfirming(true)}
          >
            <Trash2 size={15} color={c.destructive} />
            <Tx font="bodyStrong" size={12} ls={0.08} upper color={c.destructive}>
              Eliminar cuenta
            </Tx>
          </Pressable>
        )}
        {problem ? (
          <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
            {problem}
          </Tx>
        ) : null}
      </View>
    </ScrollView>
    </Screen>
  );
}
