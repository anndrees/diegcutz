import { ScrollView, View } from "react-native";

import type { ListMembershipsOutput } from "@/lib/api.gen";
import { alpha, useThemeColors } from "@/lib/theme";

import { Check, Crown, X } from "./icons";
import { Tx } from "./Tx";

type Plan = ListMembershipsOutput["plans"][number];
const LABEL = 132;
const COLUMN = 96;

const features: { label: string; value: (p: Plan) => string | boolean }[] = [
  { label: "Precio", value: (p) => `${p.price}€/mes` },
  { label: "Servicios gratis/mes", value: (p) => String(p.freeServicesPerMonth ?? 0) },
  { label: "Barbas incluidas", value: (p) => (p.beardsIncluded === -1 ? "Ilimitadas" : !p.beardsIncluded ? "—" : String(p.beardsIncluded)) },
  { label: "Descuento productos", value: (p) => (p.productDiscountPercent ? `${p.productDiscountPercent}%` : "—") },
  { label: "Productos gratis", value: (p) => (p.freeProducts?.count ? `${p.freeProducts.count} cada ${p.freeProducts.everyMonths} meses` : "—") },
  { label: "Asesoría de imagen", value: (p) => !!p.imageConsulting },
];

/** The website's plan comparison: one row per benefit, one column per plan, scrolling sideways when they do not fit. */
export function PlanComparator({ plans, activePlanId }: { plans: Plan[]; activePlanId: string | null }) {
  const c = useThemeColors();
  const cell = { width: COLUMN, paddingVertical: 10, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" } as const;
  return (
    <View style={{ marginTop: 16, borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, paddingVertical: 20 }}>
      <Tx accessibilityRole="header" font="display" size={22} lh={1.2} ls={-0.025} style={{ paddingHorizontal: 24, marginBottom: 12 }}>
        Compara los planes
      </Tx>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24 }}>
        <View>
          <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: c.border }}>
            <View style={{ width: LABEL, paddingVertical: 10, justifyContent: "flex-end" }}>
              <Tx size={13} color={c.mutedForeground}>
                Característica
              </Tx>
            </View>
            {plans.map((p) => (
              <View key={p.id} style={[cell, { gap: 4 }]}>
                <Crown size={12} color={c.primary} />
                <Tx font="bodyBold" size={13} color={c.primary} style={{ textAlign: "center" }}>
                  {p.name}
                </Tx>
                {activePlanId === p.id || p.comingSoon ? (
                  <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999, backgroundColor: activePlanId === p.id ? c.primary : c.muted }}>
                    <Tx font="bodyStrong" size={9} color={activePlanId === p.id ? c.primaryForeground : c.mutedForeground}>
                      {activePlanId === p.id ? "Tu plan" : "Pronto"}
                    </Tx>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
          {features.map((feature) => (
            <View key={feature.label} accessible accessibilityLabel={`${feature.label}: ${plans.map((p) => { const v = feature.value(p); return `${p.name} ${typeof v === "boolean" ? (v ? "sí" : "no") : v}`; }).join(", ")}`} style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: alpha(c.border, 0.5) }}>
              <View style={{ width: LABEL, paddingVertical: 10, justifyContent: "center" }}>
                <Tx size={13} color={c.mutedForeground}>
                  {feature.label}
                </Tx>
              </View>
              {plans.map((p) => {
                const value = feature.value(p);
                return (
                  <View key={p.id} style={[cell, { opacity: p.comingSoon ? 0.5 : 1 }]}>
                    {typeof value === "boolean" ? (
                      value ? <Check size={16} color={c.success} /> : <X size={16} color={alpha(c.mutedForeground, 0.3)} />
                    ) : (
                      <Tx font="bodyMedium" size={13} style={{ textAlign: "center" }}>
                        {value}
                      </Tx>
                    )}
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
