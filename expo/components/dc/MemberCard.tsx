import { useState } from "react";
import { Pressable, View } from "react-native";

import { useToast } from "@/components/ui/Toast";
import { submitMembershipSurvey, type GetProfileOutput } from "@/lib/api.gen";
import { success, tick } from "@/lib/haptics";
import { alpha, useThemeColors } from "@/lib/theme";

import { Field } from "./Field";
import { Check, Crown, Star } from "./icons";
import { Pill } from "./Pill";
import { Label, Panel } from "./Sub";
import { Tx } from "./Tx";

type Membership = NonNullable<GetProfileOutput["membership"]>;
const day = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** What a member has left of their plan this period, and the plan survey when it is due. */
export function MemberCard({ membership, onAnswered }: { membership: Membership; onAnswered: () => void }) {
  const c = useThemeColors();
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const send = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await submitMembershipSurvey({ rating, comment: comment.trim() });
      success();
      toast.show({ message: "¡Gracias! Tu opinión nos ayuda a mejorar." });
      onAnswered();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const left = (value: string, label: string) => (
    <View style={{ flex: 1, padding: 14, borderRadius: 14, backgroundColor: alpha(c.foreground, 0.05), gap: 2 }}>
      <Tx font="black" size={26} lh={1.15}>
        {value}
      </Tx>
      <Tx size={12} color={c.mutedForeground}>
        {label}
      </Tx>
    </View>
  );

  return (
    <Panel gap={14}>
      <Label icon={<Crown size={16} color={c.primary} />}>Tu membresía</Label>
      <View>
        <Tx font="displayBold" size={20}>
          {membership.name}
        </Tx>
        <Tx size={14} color={c.mutedForeground}>
          {membership.paused ? "En pausa: los días se te devuelven al reanudar." : `Activa hasta el ${day(membership.endDate)}`}
        </Tx>
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {left(String(membership.freeServicesRemaining), "servicios gratis por usar")}
        {left(membership.beardsRemaining >= 999 ? "∞" : String(membership.beardsRemaining), "arreglos de barba")}
      </View>
      {membership.benefits.length ? (
        <View style={{ gap: 6 }}>
          {membership.benefits.map((benefit) => (
            <View key={benefit} style={{ flexDirection: "row", gap: 8 }}>
              <Check size={16} color={c.primary} />
              <Tx size={14} style={{ flex: 1 }}>
                {benefit}
              </Tx>
            </View>
          ))}
        </View>
      ) : null}
      <Tx size={12} color={c.mutedForeground}>
        Las ventajas no se acumulan de un periodo a otro.
      </Tx>
      {membership.surveyDue ? (
        <View style={{ gap: 10, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.border }}>
          <Tx font="bodyStrong" size={15}>
            ¿Qué te parece tu plan?
          </Tx>
          <View accessibilityRole="radiogroup" accessibilityLabel="Valoración del plan" style={{ flexDirection: "row", gap: 4 }}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityLabel={`${value} de 5`}
                accessibilityState={{ checked: rating === value }}
                aria-checked={rating === value}
                className="active:opacity-60"
                style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
                onPress={() => {
                  tick();
                  setRating(value);
                }}
              >
                <Star size={28} color={value <= rating ? c.primary : alpha(c.foreground, 0.25)} fill={value <= rating ? c.primary : "transparent"} />
              </Pressable>
            ))}
          </View>
          <Field label="Comentario (opcional)" multiline maxLength={600} value={comment} onChangeText={setComment} />
          {failed ? (
            <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
              No se pudo enviar tu opinión. Inténtalo de nuevo.
            </Tx>
          ) : null}
          <Pill label="Enviar opinión" disabled={!rating} busy={busy} onPress={() => void send()} />
        </View>
      ) : null}
    </Panel>
  );
}
