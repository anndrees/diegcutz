import { useState } from "react";
import { View } from "react-native";

import { Empty, Pending, Problem, refusal, useLoad } from "@/components/dc/admin";
import { Field } from "@/components/dc/Field";
import { Megaphone } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Label, Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useToast } from "@/components/ui/Toast";
import { listAdminBroadcasts, sendAdminBroadcast } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";

const when = (iso: string) => new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function AdminBroadcastScreen() {
  const c = useThemeColors();
  const toast = useToast();
  const { data, failed, reload, refreshing, refresh } = useLoad(listAdminBroadcasts);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await sendAdminBroadcast({ title: title.trim(), body: body.trim() });
      success();
      toast.show({ message: "Aviso enviado a todos los clientes." });
      setTitle("");
      setBody("");
      setAsking(false);
      await reload();
    } catch (error) {
      setProblem(refusal(error, "No se pudo enviar el aviso."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sub place="Administración" kicker="Para todos los clientes" title="Enviar" accent="un aviso." refreshing={refreshing} onRefresh={refresh}>
      <Panel gap={14}>
        <Label icon={<Megaphone size={16} color={c.primary} />}>Aviso nuevo</Label>
        <Field label="Título" placeholder="Horario de Navidad" maxLength={60} value={title} editable={!asking} onChangeText={setTitle} />
        <Field label="Mensaje" placeholder="Qué quieres contar a tus clientes" multiline maxLength={240} value={body} editable={!asking} onChangeText={setBody} />
        <Tx size={13} color={c.mutedForeground}>
          Lo verá cada cliente en sus avisos de la app, y llegará como notificación a quien las tenga activadas en la web.
        </Tx>
        <Problem>{problem}</Problem>
        {asking ? (
          <>
            <Tx size={14}>Se enviará a todos los clientes y no se puede retirar. ¿Lo envías?</Tx>
            <Pill tone="ink" label="Sí, enviar a todos" busy={busy} onPress={() => void send()} />
            <Pill tone="soft" label="Revisar antes" disabled={busy} onPress={() => setAsking(false)} />
          </>
        ) : (
          <Pill label="Enviar aviso" disabled={!title.trim() || !body.trim()} onPress={() => setAsking(true)} />
        )}
      </Panel>

      <Label>Últimos avisos enviados</Label>
      {!data ? (
        <Pending failed={failed} what="los avisos" onRetry={() => void reload()} />
      ) : data.sent.length ? (
        data.sent.map((notice) => (
          <Panel key={notice.id} padding={14} gap={4}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
              <Tx font="bodyStrong" size={15} style={{ flex: 1 }}>
                {notice.title}
              </Tx>
              <Tx size={12} color={c.mutedForeground}>
                {when(notice.createdAt)}
              </Tx>
            </View>
            <Tx size={14} color={c.mutedForeground}>
              {notice.body}
            </Tx>
            <Tx size={12} color={c.mutedForeground}>
              {notice.toEveryone ? "A todos los clientes" : `A ${notice.recipient ?? "un cliente"}`}
            </Tx>
          </Panel>
        ))
      ) : (
        <Empty>Todavía no se ha enviado ningún aviso.</Empty>
      )}
    </Sub>
  );
}
