import { useState } from "react";

import { Choices, DateStepper, Empty, Pending, Problem, Remove, Row, Toggle, amount, refusal, sayDay, shiftKey, todayKey, useLoad } from "@/components/dc/admin";
import { Field } from "@/components/dc/Field";
import { Plus, Tag } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Label, Panel, Sub } from "@/components/dc/Sub";
import { useToast } from "@/components/ui/Toast";
import { deleteAdminCoupon, listAdminCoupons, saveAdminCoupon, type ListAdminCouponsOutput } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";

type Coupon = ListAdminCouponsOutput["coupons"][number];
type Kind = "percentage" | "fixed";
type Draft = { id?: string; code: string; description: string; type: Kind; value: string; min: string; max: string; ends: boolean; end: string; active: boolean };
const TYPES = [
  { value: "percentage", label: "Porcentaje" },
  { value: "fixed", label: "Euros" },
] as const;
const worth = (coupon: Coupon) => (coupon.discountType === "fixed" ? `−${coupon.discountValue}€` : `−${coupon.discountValue}%`);

export default function AdminCouponsScreen() {
  const c = useThemeColors();
  const toast = useToast();
  const { data, failed, reload, refreshing, refresh } = useLoad(listAdminCoupons);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const finish = async (work: () => Promise<unknown>, message: string, fallback: string) => {
    setBusy(true);
    setProblem(null);
    try {
      await work();
      await reload();
      success();
      toast.show({ message });
      setDraft(null);
    } catch (error) {
      setProblem(refusal(error, fallback));
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    if (!draft) return;
    const value = amount(draft.value);
    const min = draft.min.trim() ? amount(draft.min) : 0;
    const max = draft.max.trim() ? Number(draft.max) : null;
    if (!/^[A-Za-z0-9_-]{3,24}$/.test(draft.code.trim())) return setProblem("El código lleva de 3 a 24 letras o números, sin espacios.");
    if (!Number.isFinite(value) || value <= 0) return setProblem("Escribe cuánto descuenta.");
    if (!Number.isFinite(min) || min < 0) return setProblem("La compra mínima no es válida.");
    if (max !== null && (!Number.isInteger(max) || max <= 0)) return setProblem("Los usos máximos deben ser un número entero.");
    void finish(
      () =>
        saveAdminCoupon({
          ...(draft.id ? { id: draft.id } : {}),
          code: draft.code.trim(),
          description: draft.description.trim(),
          discountType: draft.type,
          discountValue: value,
          minPurchase: min,
          maxUses: max,
          // The code works through the whole last day.
          endDate: draft.ends ? new Date(`${draft.end}T23:59:59`).toISOString() : null,
          active: draft.active,
        }),
      "Cupón guardado.",
      "No se pudo guardar el cupón.",
    );
  };
  const edit = (coupon: Coupon) => {
    setProblem(null);
    setDraft({
      id: coupon.id,
      code: coupon.code,
      description: coupon.description,
      type: coupon.discountType === "fixed" ? "fixed" : "percentage",
      value: String(coupon.discountValue),
      min: coupon.minPurchase ? String(coupon.minPurchase) : "",
      max: coupon.maxUses === null ? "" : String(coupon.maxUses),
      ends: !!coupon.endDate,
      end: coupon.endDate ? coupon.endDate.slice(0, 10) : shiftKey(todayKey(), 30),
      active: coupon.active,
    });
  };

  return (
    <Sub place="Administración" kicker="Descuentos" title="Cupones" accent="de la barbería." refreshing={refreshing} onRefresh={refresh}>
      {draft ? (
        <Panel gap={14}>
          <Label icon={<Tag size={16} color={c.primary} />}>{draft.id ? "Editar cupón" : "Nuevo cupón"}</Label>
          <Field label="Código" placeholder="VERANO10" autoCapitalize="characters" autoCorrect={false} maxLength={24} value={draft.code} onChangeText={(code) => setDraft({ ...draft, code: code.toUpperCase() })} />
          <Field label="Descripción (opcional)" maxLength={200} value={draft.description} onChangeText={(description) => setDraft({ ...draft, description })} />
          <Choices label="Descuento en" options={TYPES} value={draft.type} onChange={(type) => setDraft({ ...draft, type })} />
          <Field label={draft.type === "fixed" ? "Euros que descuenta" : "Porcentaje que descuenta"} keyboardType="decimal-pad" value={draft.value} onChangeText={(value) => setDraft({ ...draft, value })} />
          <Field label="Compra mínima en euros (opcional)" keyboardType="decimal-pad" value={draft.min} onChangeText={(min) => setDraft({ ...draft, min })} />
          <Field label="Usos máximos (vacío: sin límite)" keyboardType="number-pad" value={draft.max} onChangeText={(max) => setDraft({ ...draft, max })} />
          <Toggle label="Tiene fecha de fin" value={draft.ends} onChange={(ends) => setDraft({ ...draft, ends })} />
          {draft.ends ? <DateStepper label="Último día válido" value={draft.end} min={todayKey()} onChange={(end) => setDraft({ ...draft, end })} /> : null}
          <Toggle label="Activo" detail="Un cupón inactivo no se puede usar." value={draft.active} onChange={(active) => setDraft({ ...draft, active })} />
          <Problem>{problem}</Problem>
          <Pill label="Guardar" busy={busy} onPress={save} />
          <Pill tone="soft" label="Cancelar" disabled={busy} onPress={() => setDraft(null)} />
          {draft.id ? <Remove label="Borrar cupón" busy={busy} onConfirm={() => void finish(() => deleteAdminCoupon({ id: draft.id ?? "" }), "Cupón borrado.", "No se pudo borrar el cupón.")} /> : null}
        </Panel>
      ) : !data ? (
        <Pending failed={failed} what="los cupones" onRetry={() => void reload()} />
      ) : (
        <>
          <Pill
            label="Nuevo cupón"
            icon={<Plus size={16} color={c.primaryForeground} />}
            onPress={() => {
              setProblem(null);
              setDraft({ code: "", description: "", type: "percentage", value: "", min: "", max: "", ends: false, end: shiftKey(todayKey(), 30), active: true });
            }}
          />
          {data.coupons.length ? (
            data.coupons.map((coupon) => (
              <Row
                key={coupon.id}
                title={coupon.code}
                detail={[`${coupon.uses}${coupon.maxUses === null ? "" : `/${coupon.maxUses}`} usos`, coupon.endDate ? `hasta el ${sayDay(coupon.endDate.slice(0, 10)).split(", ")[1] ?? ""}` : "sin fecha de fin"].join(" · ")}
                side={worth(coupon)}
                muted={!coupon.active}
                tag={coupon.active ? undefined : "Inactivo"}
                onPress={() => edit(coupon)}
              />
            ))
          ) : (
            <Empty>Todavía no hay cupones. Crea el primero para ofrecer un descuento.</Empty>
          )}
        </>
      )}
    </Sub>
  );
}
