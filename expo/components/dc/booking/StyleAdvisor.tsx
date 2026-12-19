import { useRouter } from "expo-router";
import { useState } from "react";
import { TextInput, View } from "react-native";

import { useAccount } from "@/lib/account";
import { apiMessage } from "@/lib/api-errors";
import { getStyleAdvice, type GetBookingCatalogOutput, type GetStyleAdviceOutput } from "@/lib/api.gen";
import { getDraft, setDraft } from "@/lib/booking-draft";
import { alpha, fonts, useThemeColors } from "@/lib/theme";

import { CalendarDays, Check, Sparkles } from "../icons";
import { Pill } from "../Pill";
import { Tx } from "../Tx";

/** The website's style advisor: describe the occasion, get services added and a free slot suggested. */
export function StyleAdvisor({ catalog }: { catalog: GetBookingCatalogOutput }) {
  const c = useThemeColors();
  const router = useRouter();
  const { signedIn } = useAccount();
  const [description, setDescription] = useState("");
  const [preferences, setPreferences] = useState("");
  const [loading, setLoading] = useState(false);
  const [advice, setAdvice] = useState<GetStyleAdviceOutput | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const [slotUsed, setSlotUsed] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const recommend = async () => {
    if (!signedIn) return router.push({ pathname: "/acceso", params: { next: "reserva" } });
    if (description.trim().length < 10) return setProblem("Cuéntanos un poco más sobre la ocasión o el estilo que buscas.");
    setLoading(true);
    setProblem(null);
    setAdvice(null);
    setAdded([]);
    setSlotUsed(false);
    try {
      const next = await getStyleAdvice({ description: description.trim(), preferences: preferences.trim() });
      setAdvice(next);
      const draft = getDraft();
      const included = catalog.packs.find((p) => p.id === draft.packId)?.includedServiceIds ?? [];
      const ids = next.serviceIds.filter((id) => catalog.services.some((s) => s.id === id && !s.comingSoon) && !included.includes(id));
      if (ids.length) {
        setAdded(ids);
        setDraft({ serviceIds: [...new Set([...draft.serviceIds, ...ids])] });
      }
    } catch (error) {
      setProblem(apiMessage(error) || "No se pudo obtener la recomendación.");
    } finally {
      setLoading(false);
    }
  };

  const input = {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: alpha(c.foreground, 0.25),
    backgroundColor: c.background,
    color: c.foreground,
    fontFamily: fonts.body,
    fontSize: 16,
  } as const;

  return (
    <View style={{ borderWidth: 1, borderColor: c.border, backgroundColor: c.card, padding: 20, gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 14 }}>
        <View style={{ width: 40, height: 40, borderWidth: 1, borderColor: c.primary, alignItems: "center", justifyContent: "center" }}>
          <Sparkles size={16} color={c.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Tx font="displayMedium" size={10.4} ls={0.14} upper color={c.primary}>
            Asesor de estilo / IA
          </Tx>
          <Tx accessibilityRole="header" font="displayBold" size={20} lh={1.2} style={{ marginTop: 6 }}>
            Cuéntanos qué buscas y te lo montamos
          </Tx>
        </View>
      </View>
      <Tx size={13.6} color={c.mutedForeground}>
        Dinos la ocasión o el corte que tienes en mente y cuándo te viene bien. Podemos combinar varios servicios en la misma cita.
      </Tx>
      <TextInput
        accessibilityLabel="Qué buscas"
        placeholder="Por ejemplo: tengo una boda, quiero verme elegante pero mantener un acabado moderno..."
        placeholderTextColor={c.mutedForeground}
        multiline
        maxLength={600}
        value={description}
        onChangeText={setDescription}
        style={[input, { minHeight: 96, textAlignVertical: "top" }]}
      />
      <TextInput
        accessibilityLabel="Preferencias de día y hora"
        placeholder="Día y hora: viernes o sábado por la tarde"
        placeholderTextColor={c.mutedForeground}
        maxLength={300}
        value={preferences}
        onChangeText={setPreferences}
        style={[input, { minHeight: 46, paddingVertical: 0 }]}
      />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <Tx size={12} color={c.mutedForeground}>
          {description.length}/600
        </Tx>
        <Pill tone="ink" height={44} label={loading ? "Pensando..." : "Recomendarme"} busy={loading} icon={<Sparkles size={15} color={c.background} />} onPress={() => void recommend()} />
      </View>
      {advice ? (
        <View accessibilityLiveRegion="polite" style={{ borderLeftWidth: 1, borderLeftColor: c.primary, paddingLeft: 14, gap: 8 }}>
          <Tx size={14} lh={1.55}>
            {advice.message}
          </Tx>
          {added.length > 0 ? (
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Check size={14} color={c.primary} style={{ marginTop: 2 }} />
              <Tx size={12.5} color={c.primary} style={{ flex: 1 }}>
                {added.length === 1 ? "Servicio añadido" : `${added.length} servicios añadidos`}: {added.map((id) => catalog.services.find((s) => s.id === id)?.name).filter(Boolean).join(" + ")}. Puedes ajustarlo abajo.
              </Tx>
            </View>
          ) : null}
          {advice.slot ? (
            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <CalendarDays size={16} color={c.primary} />
                <Tx size={14} style={{ flex: 1 }}>
                  Hueco sugerido: {advice.slot.label}
                </Tx>
              </View>
              <Pill
                tone="soft"
                height={44}
                label={slotUsed ? "Cita aplicada" : "Usar esta cita"}
                disabled={slotUsed}
                onPress={() => {
                  if (!advice.slot) return;
                  setDraft({ date: advice.slot.date, time: advice.slot.time });
                  setSlotUsed(true);
                }}
              />
            </View>
          ) : null}
        </View>
      ) : null}
      {problem ? (
        <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
          {problem}
        </Tx>
      ) : null}
    </View>
  );
}
