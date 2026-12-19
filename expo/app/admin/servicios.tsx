import { useState } from "react";
import { View } from "react-native";

import { Choices, Empty, Pending, Problem, Remove, Row, Toggle, amount, refusal, useLoad } from "@/components/dc/admin";
import { Field } from "@/components/dc/Field";
import { Plus, Scissors } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Label, Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useToast } from "@/components/ui/Toast";
import { deleteAdminCatalogItem, listAdminCatalog, saveAdminCatalogItem, type ListAdminCatalogOutput } from "@/lib/api.gen";
import { euro } from "@/lib/format";
import { success } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";

type Item = ListAdminCatalogOutput["items"][number];
type Kind = "service" | "pack" | "addon";
type Draft = { id?: string; kind: Kind; name: string; price: string; description: string; comingSoon: boolean; included: string[] };
const KINDS = [
  { value: "service", label: "Servicio" },
  { value: "pack", label: "Pack" },
  { value: "addon", label: "Extra" },
] as const;
const titles: Record<Kind, string> = { service: "Servicios", pack: "Packs", addon: "Extras opcionales" };

export default function AdminCatalogScreen() {
  const c = useThemeColors();
  const toast = useToast();
  const { data, failed, reload, refreshing, refresh } = useLoad(listAdminCatalog);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const kindOf = (item: Item): Kind => (item.kind === "pack" || item.kind === "addon" ? item.kind : "service");
  const edit = (item: Item) => {
    setProblem(null);
    setDraft({ id: item.id, kind: kindOf(item), name: item.name, price: String(item.price), description: item.description, comingSoon: item.comingSoon, included: item.includedServiceIds });
  };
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
    const price = amount(draft.price);
    if (!draft.name.trim()) return setProblem("Escribe el nombre.");
    if (!Number.isFinite(price) || price < 0) return setProblem("Escribe un precio válido.");
    void finish(
      () =>
        saveAdminCatalogItem({
          ...(draft.id ? { id: draft.id } : {}),
          kind: draft.kind,
          name: draft.name.trim(),
          price,
          description: draft.description.trim(),
          comingSoon: draft.comingSoon,
          includedServiceIds: draft.kind === "pack" ? draft.included : [],
        }),
      "Guardado.",
      "No se pudo guardar.",
    );
  };
  const services = data?.items.filter((i) => kindOf(i) === "service") ?? [];

  return (
    <Sub place="Administración" kicker="Carta de la barbería" title="Servicios," accent="packs y extras." refreshing={refreshing} onRefresh={refresh}>
      {draft ? (
        <Panel gap={14}>
          <Label icon={<Scissors size={16} color={c.primary} />}>{draft.id ? "Editar" : "Nuevo"}</Label>
          {draft.id ? null : <Choices label="Tipo" options={KINDS} value={draft.kind} onChange={(kind) => setDraft({ ...draft, kind })} />}
          <Field label="Nombre" maxLength={80} autoCapitalize="characters" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} />
          <Field label="Precio en euros" keyboardType="decimal-pad" value={draft.price} onChangeText={(price) => setDraft({ ...draft, price })} />
          {draft.kind === "addon" ? null : (
            <Field label="Descripción" multiline maxLength={400} value={draft.description} onChangeText={(description) => setDraft({ ...draft, description })} />
          )}
          {draft.kind === "pack" ? (
            <View style={{ gap: 4 }}>
              <Tx font="bodyMedium" size={14}>
                Servicios que incluye
              </Tx>
              {services.map((s) => (
                <Toggle
                  key={s.id}
                  label={s.name}
                  detail={euro(s.price)}
                  value={draft.included.includes(s.id)}
                  onChange={(on) => setDraft({ ...draft, included: on ? [...draft.included, s.id] : draft.included.filter((id) => id !== s.id) })}
                />
              ))}
            </View>
          ) : null}
          <Toggle label="Próximamente" detail="Se ve en la carta, pero todavía no se puede reservar." value={draft.comingSoon} onChange={(comingSoon) => setDraft({ ...draft, comingSoon })} />
          <Problem>{problem}</Problem>
          <Pill label="Guardar" busy={busy} onPress={save} />
          <Pill tone="soft" label="Cancelar" disabled={busy} onPress={() => setDraft(null)} />
          {draft.id ? (
            <Remove label="Borrar" busy={busy} onConfirm={() => void finish(() => deleteAdminCatalogItem({ id: draft.id ?? "", kind: draft.kind }), "Borrado.", "No se pudo borrar.")} />
          ) : null}
        </Panel>
      ) : !data ? (
        <Pending failed={failed} what="los servicios" onRetry={() => void reload()} />
      ) : (
        <>
          <Pill
            label="Añadir a la carta"
            icon={<Plus size={16} color={c.primaryForeground} />}
            onPress={() => {
              setProblem(null);
              setDraft({ kind: "service", name: "", price: "", description: "", comingSoon: false, included: [] });
            }}
          />
          {(["service", "pack", "addon"] as const).map((kind) => {
            const items = data.items.filter((i) => kindOf(i) === kind);
            return (
              <View key={kind} style={{ gap: 8 }}>
                <Label>{titles[kind]}</Label>
                {items.length ? (
                  items.map((item) => (
                    <Row
                      key={item.id}
                      title={item.name}
                      detail={kind === "pack" ? `${item.includedServiceIds.length} servicios` : item.description || undefined}
                      side={euro(item.price)}
                      tag={item.comingSoon ? "Próximamente" : undefined}
                      onPress={() => edit(item)}
                    />
                  ))
                ) : (
                  <Empty>{kind === "service" ? "Todavía no hay servicios. Añade el primero." : kind === "pack" ? "Todavía no hay packs." : "Todavía no hay extras."}</Empty>
                )}
              </View>
            );
          })}
        </>
      )}
    </Sub>
  );
}
