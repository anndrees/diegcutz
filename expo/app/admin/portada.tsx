import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";

import { Empty, Pending, Problem, Remove, Row, Toggle, refusal, useLoad } from "@/components/dc/admin";
import { Field } from "@/components/dc/Field";
import { Images, Plus } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Label, Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useToast } from "@/components/ui/Toast";
import { deleteAdminHomeItem, listAdminStories, saveAdminBandLine } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { loadHome } from "@/lib/home";
import { useThemeColors } from "@/lib/theme";

type Draft = { id?: string; text: string; active: boolean };
const when = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long" });

export default function AdminHomeScreen() {
  const c = useThemeColors();
  const toast = useToast();
  const { data, failed, reload, refreshing, refresh } = useLoad(listAdminStories);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const finish = async (work: () => Promise<unknown>, message: string, fallback: string) => {
    setBusy(true);
    setProblem(null);
    try {
      await work();
      await reload();
      // The home screen shows these, so it reads them again.
      void loadHome();
      success();
      toast.show({ message });
      setDraft(null);
      setRemoving(null);
    } catch (error) {
      setProblem(refusal(error, fallback));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sub place="Administración" kicker="Lo que se ve al abrir" title="Portada:" accent="historias y cinta." refreshing={refreshing} onRefresh={refresh}>
      {draft ? (
        <Panel gap={14}>
          <Label>{draft.id ? "Editar frase" : "Nueva frase"}</Label>
          <Field label="Frase de la cinta" maxLength={80} autoCapitalize="characters" value={draft.text} onChangeText={(text) => setDraft({ ...draft, text })} />
          <Toggle label="Visible" value={draft.active} onChange={(active) => setDraft({ ...draft, active })} />
          <Problem>{problem}</Problem>
          <Pill
            label="Guardar"
            busy={busy}
            onPress={() =>
              draft.text.trim()
                ? void finish(() => saveAdminBandLine({ ...(draft.id ? { id: draft.id } : {}), text: draft.text.trim(), active: draft.active }), "Frase guardada.", "No se pudo guardar la frase.")
                : setProblem("Escribe la frase.")
            }
          />
          <Pill tone="soft" label="Cancelar" disabled={busy} onPress={() => setDraft(null)} />
          {draft.id ? <Remove label="Borrar frase" busy={busy} onConfirm={() => void finish(() => deleteAdminHomeItem({ id: draft.id ?? "", kind: "line" }), "Frase borrada.", "No se pudo borrar la frase.")} /> : null}
        </Panel>
      ) : !data ? (
        <Pending failed={failed} what="las historias" onRetry={() => void reload()} />
      ) : (
        <>
          <Label icon={<Images size={16} color={c.primary} />}>Historias publicadas</Label>
          <Tx size={14} color={c.mutedForeground}>
            Las historias nuevas se componen en la web, con su editor de recorte, texto y filtros. Aquí puedes retirarlas.
          </Tx>
          {data.stories.length ? (
            data.stories.map((story) => (
              <Panel key={story.id} padding={12} gap={10}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  {story.video ? (
                    <View style={{ width: 54, height: 96, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: c.foreground }}>
                      <Tx font="bodyStrong" size={11} color={c.background}>
                        Vídeo
                      </Tx>
                    </View>
                  ) : (
                    <Image source={{ uri: story.url }} contentFit="cover" style={{ width: 54, height: 96, borderRadius: 10, backgroundColor: c.muted }} accessibilityLabel="Historia" />
                  )}
                  <View style={{ flex: 1, gap: 2 }}>
                    <Tx font="bodyStrong" size={15}>
                      Publicada el {when(story.createdAt)}
                    </Tx>
                    <Tx size={12.5} color={c.mutedForeground}>
                      {story.expiresAt ? `Caduca el ${when(story.expiresAt)}` : "Sin caducidad"}
                      {story.linkLabel ? ` · ${story.linkLabel}` : ""}
                    </Tx>
                  </View>
                </View>
                {removing === story.id ? (
                  <>
                    <Problem>{problem}</Problem>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <Pill tone="soft" label="Conservar" disabled={busy} style={{ flex: 1 }} onPress={() => setRemoving(null)} />
                      <Pill tone="ink" label="Sí, retirar" busy={busy} style={{ flex: 1 }} onPress={() => void finish(() => deleteAdminHomeItem({ id: story.id, kind: "story" }), "Historia retirada.", "No se pudo retirar la historia.")} />
                    </View>
                  </>
                ) : (
                  <Pill tone="outline" height={44} label="Retirar historia" onPress={() => { setProblem(null); setRemoving(story.id); }} />
                )}
              </Panel>
            ))
          ) : (
            <Empty>No hay historias publicadas. Se ven las fotos del estudio por defecto.</Empty>
          )}

          <Label>Cinta de frases</Label>
          <Pill tone="soft" label="Añadir frase" icon={<Plus size={15} color={c.foreground} />} onPress={() => { setProblem(null); setDraft({ text: "", active: true }); }} />
          {data.lines.length ? (
            data.lines.map((line) => (
              <Row key={line.id} title={line.text} muted={!line.active} tag={line.active ? undefined : "Oculta"} onPress={() => { setProblem(null); setDraft({ id: line.id, text: line.text, active: line.active }); }} />
            ))
          ) : (
            <Empty>La cinta no tiene frases. Añade la primera.</Empty>
          )}
        </>
      )}
    </Sub>
  );
}
