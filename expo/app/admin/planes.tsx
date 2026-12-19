import { useState } from "react";

import { Empty, Pending, Problem, Row, Toggle, amount, refusal, useLoad } from "@/components/dc/admin";
import { Field } from "@/components/dc/Field";
import { Crown } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Label, Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useToast } from "@/components/ui/Toast";
import { listAdminPlans, saveAdminPlan } from "@/lib/api.gen";
import { euro } from "@/lib/format";
import { success } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";

type Draft = { id: string; name: string; price: string; active: boolean; comingSoon: boolean };

export default function AdminPlansScreen() {
  const c = useThemeColors();
  const toast = useToast();
  const { data, failed, reload, refreshing, refresh } = useLoad(listAdminPlans);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const save = async () => {
    if (!draft) return;
    const price = amount(draft.price);
    if (!draft.name.trim()) return setProblem("Escribe el nombre del plan.");
    if (!Number.isFinite(price) || price < 0) return setProblem("Escribe un precio válido.");
    setBusy(true);
    setProblem(null);
    try {
      await saveAdminPlan({ id: draft.id, name: draft.name.trim(), price, active: draft.active, comingSoon: draft.comingSoon });
      await reload();
      success();
      toast.show({ message: "Plan guardado." });
      setDraft(null);
    } catch (error) {
      setProblem(refusal(error, "No se pudo guardar el plan."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sub place="Administración" kicker="Club DIEGCUTZ" title="Planes" accent="de membresía." refreshing={refreshing} onRefresh={refresh}>
      {draft ? (
        <Panel gap={14}>
          <Label icon={<Crown size={16} color={c.primary} />}>Editar plan</Label>
          <Field label="Nombre" maxLength={60} value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} />
          <Field label="Precio al mes en euros" keyboardType="decimal-pad" value={draft.price} onChangeText={(price) => setDraft({ ...draft, price })} />
          <Toggle label="A la venta" detail="Un plan fuera de venta no aparece en el club." value={draft.active} onChange={(active) => setDraft({ ...draft, active })} />
          <Toggle label="Próximamente" detail="Se ve en el club, pero todavía no se puede contratar." value={draft.comingSoon} onChange={(comingSoon) => setDraft({ ...draft, comingSoon })} />
          <Problem>{problem}</Problem>
          <Pill label="Guardar" busy={busy} onPress={() => void save()} />
          <Pill tone="soft" label="Cancelar" disabled={busy} onPress={() => setDraft(null)} />
        </Panel>
      ) : !data ? (
        <Pending failed={failed} what="los planes" onRetry={() => void reload()} />
      ) : (
        <>
          <Tx size={14} color={c.mutedForeground}>
            La membresía de cada cliente se activa, renueva o cancela desde su ficha, en Clientes. Las ventajas de cada plan se editan en la web.
          </Tx>
          {data.plans.length ? (
            data.plans.map((plan) => (
              <Row
                key={plan.id}
                title={plan.name}
                detail={`${plan.members} ${plan.members === 1 ? "miembro" : "miembros"}`}
                side={`${euro(plan.price)}/mes`}
                muted={!plan.active}
                tag={!plan.active ? "Fuera de venta" : plan.comingSoon ? "Próximamente" : undefined}
                onPress={() => {
                  setProblem(null);
                  setDraft({ id: plan.id, name: plan.name, price: String(plan.price), active: plan.active, comingSoon: plan.comingSoon });
                }}
              />
            ))
          ) : (
            <Empty>Todavía no hay planes. Los planes nuevos se crean en la web.</Empty>
          )}
        </>
      )}
    </Sub>
  );
}
