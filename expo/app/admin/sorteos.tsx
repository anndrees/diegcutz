import { useState } from "react";

import { DateStepper, Empty, Pending, Problem, Remove, Row, refusal, sayDay, shiftKey, todayKey, useLoad } from "@/components/dc/admin";
import { Field } from "@/components/dc/Field";
import { Gift, Plus, Trophy } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Label, Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useToast } from "@/components/ui/Toast";
import { deleteAdminGiveaway, drawAdminGiveawayWinner, listAdminGiveaways, saveAdminGiveaway, type ListAdminGiveawaysOutput } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";

type Giveaway = ListAdminGiveawaysOutput["giveaways"][number];
type Draft = { id?: string; title: string; prize: string; description: string; requirements: string; end: string; instagram: string; source?: Giveaway };

export default function AdminGiveawaysScreen() {
  const c = useThemeColors();
  const toast = useToast();
  const { data, failed, reload, refreshing, refresh } = useLoad(listAdminGiveaways);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const finish = async (work: () => Promise<unknown>, message: string, fallback: string, close = true) => {
    setBusy(true);
    setProblem(null);
    try {
      const result = await work();
      await reload();
      success();
      toast.show({ message });
      if (close) setDraft(null);
      return result;
    } catch (error) {
      setProblem(refusal(error, fallback));
      return null;
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    if (!draft) return;
    if (!draft.title.trim() || !draft.prize.trim()) return setProblem("Escribe el título y el premio.");
    const instagram = draft.instagram.trim();
    if (instagram && !/^https:\/\/\S+$/.test(instagram)) return setProblem("El enlace de Instagram debe empezar por https://");
    void finish(
      () =>
        saveAdminGiveaway({
          ...(draft.id ? { id: draft.id } : {}),
          title: draft.title.trim(),
          prize: draft.prize.trim(),
          description: draft.description.trim(),
          requirements: draft.requirements.trim(),
          endDate: new Date(`${draft.end}T23:59:59`).toISOString(),
          instagramUrl: instagram || null,
        }),
      draft.id ? "Sorteo guardado." : "Sorteo abierto. Se ha avisado a los clientes.",
      "No se pudo guardar el sorteo.",
    );
  };
  const draw = async () => {
    if (!draft?.id) return;
    setDrawing(false);
    const result = (await finish(() => drawAdminGiveawayWinner({ id: draft.id ?? "" }), "Ya hay ganador.", "No se pudo elegir ganador.", false)) as Giveaway | null;
    if (result) setDraft({ ...draft, source: result });
  };
  const state = (g: Giveaway) => (g.winnerName ? `Ganó ${g.winnerName}` : g.finished ? "Terminado" : `Hasta el ${sayDay(g.endDate.slice(0, 10)).split(", ")[1] ?? ""}`);
  const source = draft?.source;

  return (
    <Sub place="Administración" kicker="Premios para clientes" title="Sorteos" accent="de la barbería." refreshing={refreshing} onRefresh={refresh}>
      {draft ? (
        <>
          {source ? (
            <Panel tone={source.winnerName ? "ink" : "card"} gap={10}>
              <Label icon={<Trophy size={16} color={c.primary} />}>{source.winnerName ? "Ganador" : "Participantes"}</Label>
              {source.winnerName ? (
                <>
                  <Tx font="displayBold" size={22} color={c.background}>
                    {source.winnerName}
                  </Tx>
                  {source.winnerUsername ? (
                    <Tx size={14} color={c.background}>
                      @{source.winnerUsername}
                    </Tx>
                  ) : null}
                </>
              ) : (
                <>
                  <Tx font="black" size={30} lh={1.15}>
                    {source.participants}
                  </Tx>
                  {drawing ? (
                    <>
                      <Tx size={14}>Se elegirá una persona al azar y el sorteo quedará cerrado. No se puede repetir.</Tx>
                      <Pill tone="ink" label="Sí, elegir ganador" busy={busy} onPress={() => void draw()} />
                      <Pill tone="soft" label="Todavía no" disabled={busy} onPress={() => setDrawing(false)} />
                    </>
                  ) : (
                    <Pill label="Elegir ganador al azar" disabled={!source.participants} onPress={() => setDrawing(true)} />
                  )}
                </>
              )}
            </Panel>
          ) : null}
          <Panel gap={14}>
            <Label icon={<Gift size={16} color={c.primary} />}>{draft.id ? "Editar sorteo" : "Nuevo sorteo"}</Label>
            <Field label="Título" maxLength={120} value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} />
            <Field label="Premio" maxLength={200} value={draft.prize} onChangeText={(prize) => setDraft({ ...draft, prize })} />
            <Field label="Descripción (opcional)" multiline maxLength={600} value={draft.description} onChangeText={(description) => setDraft({ ...draft, description })} />
            <Field label="Requisitos (opcional)" multiline maxLength={600} value={draft.requirements} onChangeText={(requirements) => setDraft({ ...draft, requirements })} />
            <DateStepper label="Último día para participar" value={draft.end} {...(draft.id ? {} : { min: todayKey() })} onChange={(end) => setDraft({ ...draft, end })} />
            <Field label="Publicación de Instagram (opcional)" placeholder="https://instagram.com/p/…" autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={400} value={draft.instagram} onChangeText={(instagram) => setDraft({ ...draft, instagram })} />
            <Problem>{problem}</Problem>
            <Pill label={draft.id ? "Guardar" : "Abrir sorteo y avisar"} busy={busy && !drawing} onPress={save} />
            <Pill tone="soft" label="Volver" disabled={busy} onPress={() => setDraft(null)} />
            {draft.id ? <Remove label="Borrar sorteo" busy={busy} onConfirm={() => void finish(() => deleteAdminGiveaway({ id: draft.id ?? "" }), "Sorteo borrado.", "No se pudo borrar el sorteo.")} /> : null}
          </Panel>
        </>
      ) : !data ? (
        <Pending failed={failed} what="los sorteos" onRetry={() => void reload()} />
      ) : (
        <>
          <Pill
            label="Nuevo sorteo"
            icon={<Plus size={16} color={c.primaryForeground} />}
            onPress={() => {
              setProblem(null);
              setDrawing(false);
              setDraft({ title: "", prize: "", description: "", requirements: "", end: shiftKey(todayKey(), 7), instagram: "" });
            }}
          />
          {data.giveaways.length ? (
            data.giveaways.map((g) => (
              <Row
                key={g.id}
                title={g.title}
                detail={`${g.prize} · ${state(g)}`}
                side={String(g.participants)}
                muted={g.finished}
                onPress={() => {
                  setProblem(null);
                  setDrawing(false);
                  setDraft({ id: g.id, title: g.title, prize: g.prize, description: g.description, requirements: g.requirements, end: g.endDate.slice(0, 10), instagram: g.instagramUrl ?? "", source: g });
                }}
              />
            ))
          ) : (
            <Empty>Todavía no hay sorteos. Abre el primero y se avisará a los clientes.</Empty>
          )}
        </>
      )}
    </Sub>
  );
}
