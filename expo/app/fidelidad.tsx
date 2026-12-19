import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { Gift, Scissors, Star } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Panel, Skeleton, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useAccount } from "@/lib/account";
import { getLoyalty, type GetLoyaltyOutput } from "@/lib/api.gen";
import { resetDraft } from "@/lib/booking-draft";
import { alpha, useThemeColors } from "@/lib/theme";

export default function LoyaltyScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const { ready, signedIn, me } = useAccount();
  const [card, setCard] = useState<GetLoyaltyOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    return getLoyalty().then(setCard, () => setFailed(true));
  }, []);
  // A stamp is added at the shop while this screen may be open: it is read again on every return and on pull.
  useFocusEffect(
    useCallback(() => {
      if (signedIn) void load();
    }, [signedIn, load]),
  );

  if (ready && !signedIn) return <Redirect href="/acceso" />;

  const bookFree = () => {
    resetDraft({ freeCut: true });
    router.dismissTo("/reservar");
  };
  const plural = (n: number) => (n === 1 ? "" : "s");

  return (
    <Sub
      place={card && !card.enabled ? "Cortes gratis" : "Fidelización"}
      kicker={card && !card.enabled ? "Recompensas manuales" : "Loyalty card"}
      title={card && !card.enabled ? "Cortes gratis" : "Tu tarjeta"}
      accent={me ? `@${me.username}` : undefined}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void load().finally(() => setRefreshing(false));
      }}
    >
      {!card ? (
        <Panel>
          {failed ? (
            <>
              <Tx size={15}>No se pudo cargar tu tarjeta.</Tx>
              <Pill tone="soft" label="Reintentar" onPress={() => void load()} />
            </>
          ) : (
            <Skeleton lines={4} />
          )}
        </Panel>
      ) : !card.enabled ? (
        <Panel gap={16}>
          <View style={{ alignItems: "center", gap: 12, paddingVertical: 12 }}>
            <Gift size={48} color={c.primary} />
            {card.freeCuts > 0 ? (
              <>
                <Tx font="black" size={60} lh={1.1} color={c.primary}>
                  {card.freeCuts}
                </Tx>
                <Tx size={15} color={c.mutedForeground} style={{ textAlign: "center" }}>
                  Tienes {card.freeCuts} corte{plural(card.freeCuts)} gratis disponible{plural(card.freeCuts)}.
                </Tx>
              </>
            ) : (
              <Tx size={15} color={c.mutedForeground} style={{ textAlign: "center" }}>
                Ahora mismo no tienes cortes gratis disponibles.
              </Tx>
            )}
          </View>
          {card.freeCuts > 0 ? <Pill label="Reservar corte gratis" height={52} icon={<Scissors size={16} color={c.primaryForeground} />} onPress={bookFree} /> : null}
        </Panel>
      ) : (
        <>
          <View style={{ borderRadius: 14, borderWidth: 2, borderColor: alpha(c.primary, 0.5), backgroundColor: c.card, padding: 24, gap: 18 }}>
            <View style={{ alignItems: "center" }}>
              <Tx font="brand" size={24} ls={0.04} color={c.primary}>
                DIEGCUTZ
              </Tx>
              <Tx size={11} ls={0.3} upper color={alpha(c.primary, 0.6)} style={{ marginTop: 4 }}>
                Urban Barbershop · VIP Card
              </Tx>
            </View>
            <View accessibilityLabel={`${card.stamps} de 10 sellos`} style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
              {Array.from({ length: 10 }, (_, i) => {
                const stamped = i < card.stamps;
                return (
                  <View
                    key={i}
                    style={{
                      width: "17%",
                      aspectRatio: 1,
                      borderRadius: 999,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: stamped ? c.primary : i === 9 ? alpha(c.primary, 0.05) : "transparent",
                      borderWidth: stamped ? 0 : 2,
                      borderStyle: !stamped && i === 9 ? "dashed" : "solid",
                      borderColor: alpha(c.primary, i === 9 ? 0.4 : 0.2),
                    }}
                  >
                    {stamped ? (
                      <Star size={22} color={c.primaryForeground} fill={c.primaryForeground} />
                    ) : i === 9 ? (
                      <Gift size={20} color={alpha(c.primary, 0.4)} />
                    ) : (
                      <Tx font="bodyBold" size={10} color={alpha(c.primary, 0.3)}>
                        {i + 1}
                      </Tx>
                    )}
                  </View>
                );
              })}
            </View>
            <View style={{ alignItems: "center" }}>
              <Tx font="bodyBold" size={18}>
                {card.stamps}/10{" "}
                <Tx font="bodyBold" size={18} color={c.primary}>
                  sellos
                </Tx>
              </Tx>
              <Tx size={12} color={c.mutedForeground}>
                {card.stamps === 10 ? "¡Has completado la tarjeta!" : `Te faltan ${10 - card.stamps} para tu corte GRATIS`}
              </Tx>
            </View>
            {card.freeCuts > 0 ? (
              <View style={{ gap: 10, padding: 12, borderWidth: 1, borderColor: alpha(c.primary, 0.5), backgroundColor: alpha(c.primary, 0.1) }}>
                <Tx font="bodyBold" size={16} color={c.primary} style={{ textAlign: "center" }}>
                  ¡{card.freeCuts} CORTE{plural(card.freeCuts).toUpperCase()} GRATIS DISPONIBLE{plural(card.freeCuts).toUpperCase()}!
                </Tx>
                <Pill label="Reservar corte gratis" icon={<Scissors size={16} color={c.primaryForeground} />} onPress={bookFree} />
              </View>
            ) : null}
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Tx size={12} color={c.mutedForeground}>
                Total visitas: {card.totalVisits}
              </Tx>
              <Tx size={12} color={c.mutedForeground}>
                Tarjetas completadas: {Math.floor(card.totalVisits / 10)}
              </Tx>
            </View>
            {card.qrToken ? (
              <View style={{ alignItems: "center", gap: 12, paddingTop: 16, borderTopWidth: 1, borderStyle: "dashed", borderTopColor: alpha(c.primary, 0.2) }}>
                <Tx size={12} ls={0.2} upper color={alpha(c.primary, 0.6)}>
                  Escanea para sumar sello
                </Tx>
                <View accessible accessibilityRole="image" accessibilityLabel="Tu código de fidelización" style={{ padding: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}>
                  <QRCode value={card.qrToken} size={176} ecl="H" color={c.foreground} backgroundColor={c.card} />
                </View>
                <Tx size={10} color={c.mutedForeground}>
                  {card.qrToken.slice(0, 8)}...{card.qrToken.slice(-4)}
                </Tx>
              </View>
            ) : null}
          </View>
          <Tx size={14} color={c.mutedForeground} style={{ textAlign: "center" }}>
            Cada visita suma un sello. Al completar 10 sellos recibirás un corte GRATIS.
          </Tx>
        </>
      )}
    </Sub>
  );
}
