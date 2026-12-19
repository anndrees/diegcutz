import { useCallback, useState } from "react";
import { View } from "react-native";

import { useToast } from "@/components/ui/Toast";
import { changeAdminClientMembership, getAdminClientMembership } from "@/lib/api.gen";
import { euro } from "@/lib/format";
import { success } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";

import { Choices, Problem, refusal, sayDay, useLoad } from "./admin";
import { Crown } from "./icons";
import { Pill } from "./Pill";
import { Label, Panel, Skeleton } from "./Sub";
import { Tx } from "./Tx";

type Action = "activate" | "renew" | "pause" | "resume" | "cancel";
const done: Record<Action, string> = {
  activate: "Membresía activada por 30 días.",
  renew: "Membresía renovada 30 días más.",
  pause: "Membresía en pausa.",
  resume: "Membresía reanudada; se devuelven los días en pausa.",
  cancel: "Membresía cancelada.",
};

/** A customer's club plan in their record: start it, renew it, pause it or cancel it, as the website's panel does. */
export function ClientMembership({ clientId, onChange }: { clientId: string; onChange: () => void }) {
  const c = useThemeColors();
  const toast = useToast();
  const read = useCallback(() => getAdminClientMembership({ clientId }), [clientId]);
  const { data, setData, failed, reload } = useLoad(read);
  const [planId, setPlanId] = useState<string | null>(null);
  const [asking, setAsking] = useState<"cancel" | "switch" | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const act = async (action: Action, plan?: string | null) => {
    setBusy(action);
    setProblem(null);
    try {
      setData(await changeAdminClientMembership({ clientId, action, ...(action === "activate" && plan ? { planId: plan } : {}) }));
      success();
      toast.show({ message: done[action] });
      setAsking(null);
      setPlanId(null);
      onChange();
    } catch (error) {
      setProblem(refusal(error, "No se pudo cambiar la membresía."));
    } finally {
      setBusy(null);
    }
  };

  const active = data?.active;
  const others = data?.plans.filter((p) => p.id !== active?.planId) ?? [];
  const chosen = planId ?? others[0]?.id ?? null;
  return (
    <Panel gap={12}>
      <Label icon={<Crown size={16} color={c.primary} />}>Membresía del club</Label>
      {!data ? (
        failed ? (
          <>
            <Tx size={15}>No se pudo cargar la membresía.</Tx>
            <Pill tone="soft" label="Reintentar" onPress={() => void reload()} />
          </>
        ) : (
          <Skeleton lines={2} />
        )
      ) : (
        <>
          {active ? (
            <>
              <Tx font="displayBold" size={20}>
                {active.planName}
                {active.paused ? " · en pausa" : ""}
              </Tx>
              <Tx size={14} color={c.mutedForeground}>
                Hasta el {sayDay(active.endDate).split(", ")[1] ?? active.endDate} · {active.freeServicesRemaining} servicios gratis y {active.beardsRemaining >= 999 ? "barbas ilimitadas" : `${active.beardsRemaining} barbas`} por usar
              </Tx>
              {asking === "cancel" ? (
                <>
                  <Tx size={14}>El cliente perderá sus ventajas desde hoy. ¿Cancelas su membresía?</Tx>
                  <Pill tone="ink" label="Sí, cancelar membresía" busy={busy === "cancel"} onPress={() => void act("cancel")} />
                  <Pill tone="soft" label="No, mantenerla" disabled={!!busy} onPress={() => setAsking(null)} />
                </>
              ) : (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  <Pill height={44} label="Renovar 30 días" busy={busy === "renew"} disabled={!!busy && busy !== "renew"} onPress={() => void act("renew")} />
                  {active.paused ? (
                    <Pill tone="soft" height={44} label="Reanudar" busy={busy === "resume"} disabled={!!busy && busy !== "resume"} onPress={() => void act("resume")} />
                  ) : (
                    <Pill tone="soft" height={44} label="Pausar" busy={busy === "pause"} disabled={!!busy && busy !== "pause"} onPress={() => void act("pause")} />
                  )}
                  <Pill tone="outline" height={44} label="Cancelar" disabled={!!busy} onPress={() => setAsking("cancel")} />
                </View>
              )}
            </>
          ) : (
            <Tx size={14} color={c.mutedForeground}>
              Este cliente no es miembro del club.
            </Tx>
          )}
          {others.length && asking !== "cancel" ? (
            <>
              <Choices
                label={active ? "Cambiar a otro plan" : "Activar un plan"}
                options={others.map((p) => ({ value: p.id, label: `${p.name} · ${euro(p.price)}` }))}
                value={chosen ?? ""}
                onChange={setPlanId}
              />
              {asking === "switch" ? (
                <>
                  <Tx size={14}>El plan actual termina hoy y el nuevo empieza con 30 días. ¿Cambias el plan?</Tx>
                  <Pill tone="ink" label="Sí, cambiar de plan" busy={busy === "activate"} onPress={() => void act("activate", chosen)} />
                  <Pill tone="soft" label="No" disabled={!!busy} onPress={() => setAsking(null)} />
                </>
              ) : (
                <Pill
                  tone={active ? "soft" : "signal"}
                  label={active ? "Cambiar de plan" : "Activar 30 días"}
                  busy={busy === "activate"}
                  disabled={!chosen || (!!busy && busy !== "activate")}
                  onPress={() => {
                    if (active) setAsking("switch");
                    else void act("activate", chosen);
                  }}
                />
              )}
            </>
          ) : null}
          <Problem>{problem}</Problem>
        </>
      )}
    </Panel>
  );

}
