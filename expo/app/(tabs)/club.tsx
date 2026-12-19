import { useFocusEffect } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useState } from "react";
import { Linking, Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Check, Crown, Info, MessageCircle, TriangleAlert } from "@/components/dc/icons";
import { PageHead } from "@/components/dc/PageHead";
import { PlanComparator } from "@/components/dc/PlanComparator";
import { Pill } from "@/components/dc/Pill";
import { Screen } from "@/components/dc/Screen";
import { Tx } from "@/components/dc/Tx";
import { getAppLinks, listMemberships, type ListMembershipsOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { alpha, useThemeColors } from "@/lib/theme";

type Plan = ListMembershipsOutput["plans"][number];

const TERMS = [
  "Los beneficios NO son acumulables entre periodos.",
  "Los servicios/cortes no utilizados NO podrán ser canjeados por dinero ni por otra cosa.",
  "La membresía es personal e intransferible.",
  "El pago se gestiona en persona con el administrador.",
  "La duración de cada periodo es de 30 días exactos.",
  "Los descuentos en productos se aplican automáticamente.",
  "DiegCutz se reserva el derecho de modificar los beneficios con previo aviso.",
];
const INFO = [
  "Las membresías tienen una duración de 30 días desde su activación.",
  "Los beneficios no utilizados durante el periodo no son acumulables ni transferibles.",
  "Los descuentos en productos se aplican automáticamente en la reserva.",
  "Los servicios gratuitos incluidos no pueden canjearse por dinero.",
  "Para gestionar tu membresía, contacta directamente con el administrador.",
];

export default function ClubScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<ListMembershipsOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [chosen, setChosen] = useState<Plan | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    listMemberships().then(setData, () => setFailed(true));
  }, []);
  useFocusEffect(load);

  const card = { borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, overflow: "hidden" } as const;
  const whatsapp = (plan: Plan) =>
    `https://wa.me/34641637576?text=${encodeURIComponent(`¡Hola! Me interesa la membresía "${plan.name}" (${plan.price}€/mes). ¿Cómo puedo adquirirla?`)}`;

  return (
    <Screen>
      <ScrollView contentContainerStyle={[readable, { paddingBottom: 32 }]}>
        <PageHead kicker="Membresías" title="Tu rutina," accent="mejor resuelta." lede="Planes flexibles para mantener tu estilo sin pensar cada vez desde cero." />
        <View style={{ paddingHorizontal: 16, paddingTop: 48, gap: 16 }}>
          {!data ? (
            failed ? (
              <View style={[card, { padding: 24, gap: 12, alignItems: "flex-start" }]}>
                <Tx font="bodyBold" size={18}>
                  No se pudieron cargar los planes
                </Tx>
                <Pill label="Reintentar" tone="soft" onPress={load} />
              </View>
            ) : (
              [0, 1].map((i) => (
                <View key={i} accessibilityLabel="Cargando" style={[card, { padding: 24, gap: 12 }]}>
                  <View className="bg-muted" style={{ height: 22, width: "40%", borderRadius: 8 }} />
                  <View className="bg-muted" style={{ height: 40, width: "55%", borderRadius: 8 }} />
                  <View className="bg-muted" style={{ height: 16, width: "70%", borderRadius: 8 }} />
                  <View className="bg-muted" style={{ height: 46, borderRadius: 999 }} />
                </View>
              ))
            )
          ) : (
            data.plans.map((plan, i) => {
              const premium = i >= 2;
              const active = data.activePlanId === plan.id;
              return (
                <View key={plan.id} style={[card, { opacity: plan.comingSoon ? 0.6 : 1 }]}>
                  {premium ? (
                    <View style={{ backgroundColor: c.primary, paddingVertical: 4, alignItems: "center" }}>
                      <Tx font="bodyBold" size={12} ls={0.05} upper color={c.background}>
                        {i === 3 ? "Próximamente" : "Popular"}
                      </Tx>
                    </View>
                  ) : null}
                  <View style={{ padding: 24 }}>
                    <Crown size={20} color={c.primary} />
                    <Tx accessibilityRole="header" font="bodyStrong" size={20} ls={0.025} upper style={{ marginTop: 16 }}>
                      {plan.name}
                    </Tx>
                    <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4, marginTop: 8 }}>
                      <Tx font="black" size={36} lh={1.1}>
                        {plan.price}€
                      </Tx>
                      <Tx size={16} color={c.mutedForeground}>
                        /mes
                      </Tx>
                    </View>
                    <Tx font="bodyStrong" size={14} ls={0.05} upper color={c.mutedForeground} style={{ marginTop: 16, marginBottom: 12 }}>
                      Incluye:
                    </Tx>
                    <View style={{ gap: 8 }}>
                      {plan.benefits.map((b, j) => (
                        <View key={j} style={{ flexDirection: "row", gap: 8 }}>
                          <Check size={16} color={c.primary} style={{ marginTop: 2 }} />
                          <Tx size={14} style={{ flex: 1 }}>
                            {b}
                          </Tx>
                        </View>
                      ))}
                    </View>
                    <View style={{ marginTop: 24 }}>
                      {active ? (
                        <View style={{ minHeight: 44, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: c.primary }}>
                          <Tx font="bodyStrong" size={12} color={c.background}>
                            Tu plan actual
                          </Tx>
                        </View>
                      ) : plan.comingSoon ? (
                        <Pill label="Próximamente" disabled onPress={() => {}} />
                      ) : (
                        <Pill label="Quiero esta membresía" onPress={() => setChosen(plan)} />
                      )}
                    </View>
                  </View>
                </View>
              );
            })
          )}

          {data && data.plans.length > 1 ? <PlanComparator plans={data.plans} activePlanId={data.activePlanId} /> : null}

          <View style={[card, { padding: 24, marginTop: 16 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <Info size={24} color={c.primary} />
              <Tx accessibilityRole="header" font="display" size={22} lh={1.2} ls={-0.025} style={{ flex: 1 }}>
                Información importante
              </Tx>
            </View>
            <View style={{ gap: 12 }}>
              {INFO.map((line) => (
                <Tx key={line} size={14} color={c.mutedForeground}>
                  • {line}
                </Tx>
              ))}
            </View>
            <Pressable
              accessibilityRole="link"
              className="active:opacity-60"
              style={{ minHeight: 44, justifyContent: "center", marginTop: 8 }}
              onPress={() => void getAppLinks().then((l) => WebBrowser.openBrowserAsync(l.privacyUrl.replace(/\/privacy$/, "/membership-policy")), () => {})}
            >
              <Tx font="bodyStrong" size={12} ls={0.08} upper color={c.primary}>
                Ver política completa de membresías →
              </Tx>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <Modal visible={!!chosen} transparent animationType="fade" onRequestClose={() => setChosen(null)} statusBarTranslucent>
        <Pressable accessibilityLabel="Cerrar" style={{ flex: 1, backgroundColor: alpha(c.foreground, 0.6), justifyContent: "center", padding: 16 }} onPress={() => setChosen(null)}>
          <Pressable
            accessibilityViewIsModal
            style={{ maxHeight: "85%", borderRadius: 22, backgroundColor: c.background, borderWidth: 1, borderColor: c.border, marginTop: insets.top, marginBottom: insets.bottom }}
            onPress={() => {}}
          >
            <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <TriangleAlert size={20} color={c.warning} />
                <Tx accessibilityRole="header" font="display" size={18}>
                  Antes de continuar
                </Tx>
              </View>
              <Tx size={14} color={c.mutedForeground}>
                Lee atentamente las condiciones de la membresía <Tx font="bodyBold" size={14}>{chosen?.name}</Tx>
              </Tx>
              <View style={{ padding: 12, borderRadius: 8, borderWidth: 1, borderColor: alpha(c.warning, 0.35), backgroundColor: alpha(c.warning, 0.1), gap: 4 }}>
                <Tx font="bodyBold" size={14} style={{ marginBottom: 4 }}>
                  Condiciones generales:
                </Tx>
                {TERMS.map((line) => (
                  <Tx key={line} size={14} color={c.mutedForeground}>
                    • {line}
                  </Tx>
                ))}
              </View>
              <Tx size={14} color={c.mutedForeground}>
                Para adquirir esta membresía, deberás contactar con un administrador por WhatsApp. El pago se realizará en persona.
              </Tx>
              <Pill
                label="Contactar por WhatsApp"
                icon={<MessageCircle size={16} color={c.primaryForeground} />}
                onPress={() => {
                  if (chosen) void Linking.openURL(whatsapp(chosen));
                  setChosen(null);
                }}
              />
              <Pill label="Cancelar" tone="soft" onPress={() => setChosen(null)} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
