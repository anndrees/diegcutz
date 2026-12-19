import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState, type ReactNode } from "react";
import { Linking, Pressable, RefreshControl, ScrollView, useWindowDimensions, View } from "react-native";

import { ReviewsShowcase } from "@/components/dc/home/Reviews";
import { Stories } from "@/components/dc/home/Stories";
import { Ticker } from "@/components/dc/home/Ticker";
import { ArrowUpRight, ChevronDown, Crown, Gift, MapPin, Scissors } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Screen } from "@/components/dc/Screen";
import { Tx } from "@/components/dc/Tx";
import { useAccount } from "@/lib/account";
import { getAppLinks, type GetAppLinksOutput } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { loadHome, useHome } from "@/lib/home";
import { READABLE_WIDTH, readable } from "@/lib/layout";
import { alpha, useThemeColors } from "@/lib/theme";

const MAPS = "https://maps.app.goo.gl/H1wTD6r3dBjsqRHA7";

function greeting() {
  const h = new Date().getHours();
  return h < 14 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches";
}

function Section({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 22 }}>
      {title ? (
        <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginBottom: 13 }}>
          <Tx accessibilityRole="header" font="display" size={19.2} lh={1.2} ls={-0.02}>
            {title}
          </Tx>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}

type TileProps = { icon: (color: string) => ReactNode; title: string; detail: string; ink?: boolean; onPress: () => void; tall?: boolean };
function Tile({ icon, title, detail, ink, onPress, tall }: TileProps) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      className="active:opacity-80"
      style={{
        flexGrow: 1,
        flexBasis: tall ? "100%" : "45%",
        minHeight: tall ? 144 : 120,
        justifyContent: "space-between",
        gap: 26,
        padding: 16,
        borderRadius: 20.8,
        borderWidth: 1,
        backgroundColor: ink ? c.foreground : c.card,
        borderColor: ink ? c.foreground : c.border,
      }}
      onPress={onPress}
    >
      {icon(ink ? c.background : c.foreground)}
      <View>
        <Tx font="displayBold" size={tall ? 24 : 16} lh={1.25} color={ink ? c.background : c.foreground}>
          {title}
        </Tx>
        <Tx size={11.8} color={ink ? alpha(c.background, 0.6) : c.mutedForeground}>
          {detail}
        </Tx>
      </View>
    </Pressable>
  );
}

/** The home of the website's mobile version, section by section. */
export default function HomeScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { me } = useAccount();
  const { home, failed } = useHome();
  const [weekOpen, setWeekOpen] = useState(false);
  const [links, setLinks] = useState<GetAppLinksOutput | null>(null);
  useEffect(() => {
    getAppLinks().then(setLinks, () => {});
  }, []);

  const go = (path: "/reservar" | "/club" | "/sorteos") => {
    tick();
    router.navigate(path);
  };
  const today = home?.week.find((d) => d.today);
  const column = Math.min(width, READABLE_WIDTH);

  return (
    <Screen>
    <ScrollView
      contentContainerStyle={[readable, { paddingBottom: 24 }]}
      refreshControl={<RefreshControl refreshing={false} onRefresh={loadHome} tintColor={c.primary} />}
    >
      <View style={{ paddingHorizontal: 16, paddingTop: 10 }}>
        <Tx size={12.8} color={c.mutedForeground}>
          {greeting()}
          {me?.username ? `, @${me.username}` : ""}
        </Tx>
        <Tx accessibilityRole="header" accessibilityLabel="¿Toca retoque?" font="display" size={30.4} lh={1.15} ls={-0.03} style={{ marginTop: 3 }}>
          ¿Toca{" "}
          <Tx font="serifItalic" size={33.6} lh={1.05} color={c.primary}>
            retoque
          </Tx>
          ?
        </Tx>
      </View>

      <Stories groups={home?.stories ?? []} onBook={() => go("/reservar")} />

      <View style={{ margin: 16, borderRadius: 28.8, backgroundColor: c.foreground, paddingTop: 30, paddingHorizontal: 16, paddingBottom: 18, overflow: "hidden" }}>
        <Tx accessibilityLabel="DIEGCUTZ" font="brand" size={(column - 64) / 6.7} lh={1.2} ls={-0.02} color={c.background} numberOfLines={1} style={{ textAlign: "center" }}>
          DIEGCUTZ
        </Tx>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 13, marginTop: 22 }}>
          <Tx size={13.6} lh={1.35} color={alpha(c.background, 0.75)} style={{ flex: 1 }}>
            Barbería urbana en Monóvar. Precisión sin prisas.
          </Tx>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reservar cita"
            className="active:opacity-80"
            style={{ minHeight: 46, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 18, borderRadius: 999, backgroundColor: c.primary }}
            onPress={() => go("/reservar")}
          >
            <Tx font="displayBold" size={14.4} color={c.background}>
              Cita
            </Tx>
            <ArrowUpRight size={16} color={c.background} />
          </Pressable>
        </View>
      </View>

      {home && home.marquee.length > 0 ? <Ticker items={home.marquee} /> : null}

      <Section title="Accesos rápidos">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 11 }}>
          <Tile ink icon={(color) => <Scissors size={22} color={color} />} title="Reservar" detail="Elige día y hora" onPress={() => go("/reservar")} />
          <Tile icon={(color) => <Crown size={22} color={color} />} title="Club" detail="Membresías" onPress={() => go("/club")} />
          <Tile icon={(color) => <Gift size={22} color={color} />} title="Sorteos" detail="Participa gratis" onPress={() => go("/sorteos")} />
          <Tile
            icon={(color) => <MapPin size={22} color={color} />}
            title="Cómo llegar"
            detail="Carrer Sant Antoni"
            onPress={() => {
              tick();
              void Linking.openURL(MAPS);
            }}
          />
        </View>
      </Section>

      {home?.giveaway ? (
        <Section>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Sorteo activo: ${home.giveaway.title}. ${home.giveaway.prize}`}
            className="active:opacity-80"
            style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 20.8, backgroundColor: c.primary }}
            onPress={() => go("/sorteos")}
          >
            <View style={{ width: 38, height: 38, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: alpha(c.background, 0.18) }}>
              <Gift size={20} color={c.background} />
            </View>
            <View style={{ flex: 1 }}>
              <Tx size={12.5} color={alpha(c.background, 0.8)}>
                Sorteo activo
              </Tx>
              <Tx font="displayBold" size={16} color={c.background}>
                {home.giveaway.title}
              </Tx>
              <Tx size={12.5} color={alpha(c.background, 0.8)}>
                {home.giveaway.prize}
              </Tx>
            </View>
            <ArrowUpRight size={22} color={c.background} />
          </Pressable>
        </Section>
      ) : null}

      <Section
        title="Hoy"
        action={
          <Pressable accessibilityRole="button" aria-expanded={weekOpen} hitSlop={14} className="active:opacity-60" onPress={() => setWeekOpen((o) => !o)}>
            <Tx font="bodyStrong" size={12.8} color={c.primary}>
              {weekOpen ? "Ocultar" : "Semana"}
            </Tx>
          </Pressable>
        }
      >
        <Pressable
          accessibilityRole="button"
          aria-expanded={weekOpen}
          accessibilityLabel={`Horario de hoy: ${today ? today.text : "consulta al reservar"}. Toca para ver la semana`}
          style={{ padding: 16, borderRadius: 20.8, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}
          onPress={() => setWeekOpen((o) => !o)}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 24 }}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: !today || today.closed ? c.primary : c.success,
                boxShadow: `0 0 0 4px ${alpha(!today || today.closed ? c.primary : c.success, 0.18)}`,
              }}
            />
            <Tx font="displayBold" size={16}>
              {today?.day ?? (home ? "Hoy" : " ")}
            </Tx>
            <Tx size={13} color={c.mutedForeground} style={{ flex: 1, textAlign: "right" }}>
              {today ? today.text : failed ? "Sin conexión" : home ? "Consulta al reservar" : ""}
            </Tx>
            <View style={{ transform: [{ rotate: weekOpen ? "180deg" : "0deg" }] }}>
              <ChevronDown size={16} color={c.foreground} />
            </View>
          </View>
          {weekOpen && home ? (
            <View style={{ marginTop: 13, paddingTop: 10, borderTopWidth: 1, borderTopColor: c.border }}>
              {home.week.map((d) => (
                <View key={d.day} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 5 }}>
                  <Tx font={d.today ? "bodyBold" : "body"} size={13.4} color={d.today ? c.primary : c.foreground}>
                    {d.day}
                  </Tx>
                  <Tx font={d.closed ? "body" : "bodyBold"} size={13.4} color={d.closed ? c.mutedForeground : d.today ? c.primary : c.foreground}>
                    {d.text}
                  </Tx>
                </View>
              ))}
            </View>
          ) : null}
        </Pressable>
        {failed ? (
          <View style={{ marginTop: 12, alignItems: "flex-start", gap: 8 }}>
            <Tx size={13} color={c.mutedForeground}>
              No se pudo cargar el contenido del inicio.
            </Tx>
            <Pill label="Reintentar" tone="soft" onPress={loadHome} />
          </View>
        ) : null}
      </Section>

      <Section>
        <View style={{ flexDirection: "row" }}>
          <Tile tall ink icon={(color) => <Crown size={22} color={color} />} title="Siempre a punto." detail="Ventajas mensuales del club DIEGCUTZ" onPress={() => go("/club")} />
        </View>
      </Section>

      {home && home.reviews.items.length > 0 ? <ReviewsShowcase reviews={home.reviews} /> : null}

      <Section title="El estudio">
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Cómo llegar: Carrer Sant Antoni, 03640 Monóvar, Alicante"
          className="active:opacity-70"
          style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6 }}
          onPress={() => {
            tick();
            void Linking.openURL(MAPS);
          }}
        >
          <MapPin size={14} color={c.mutedForeground} />
          <Tx size={12.8} color={c.mutedForeground} style={{ flex: 1 }}>
            Carrer Sant Antoni · 03640 Monóvar, Alicante
          </Tx>
          <ArrowUpRight size={16} color={c.primary} />
        </Pressable>
      </Section>

      <View style={{ paddingTop: 32, paddingHorizontal: 16, alignItems: "center", gap: 4 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {[
            { title: "Privacidad", url: links?.privacyUrl },
            { title: "Condiciones", url: links?.termsUrl },
          ].map((row) => (
            <Pressable
              key={row.title}
              accessibilityRole="link"
              className="active:opacity-60"
              style={{ minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: 6 }}
              onPress={() => {
                if (row.url) void WebBrowser.openBrowserAsync(row.url);
              }}
            >
              <Tx size={11.5} color={c.mutedForeground}>
                {row.title}
              </Tx>
            </Pressable>
          ))}
        </View>
        <Tx size={11.5} color={c.mutedForeground}>
          © {new Date().getFullYear()} · DIEGCUTZ - Monóvar
        </Tx>
      </View>
    </ScrollView>
    </Screen>
  );
}
