import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking } from "react-native";

import { Field } from "@/components/dc/Field";
import { CircleCheck, WhatsApp } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { requestPasswordReset } from "@/lib/api.gen";
import { useThemeColors } from "@/lib/theme";

export default function ForgotPasswordScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const send = async () => {
    if (identifier.trim().length < 2) return setProblem("Escribe tu usuario o tu teléfono.");
    setBusy(true);
    setProblem(null);
    try {
      await requestPasswordReset({ identifier: identifier.trim() });
      setSent(true);
    } catch {
      setProblem("No se pudo enviar la solicitud. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sub place="Área cliente" kicker="Recuperar acceso" title="¿Has olvidado" accent="tu contraseña?">
      {sent ? (
        <Panel gap={14}>
          <CircleCheck size={36} color={c.success} />
          <Tx font="displayBold" size={18}>
            Solicitud enviada
          </Tx>
          <Tx size={15} color={c.mutedForeground}>
            Si la cuenta existe, la barbería te dará una contraseña temporal. Entra con ella y la app te pedirá elegir una nueva.
          </Tx>
          <Pill label="Volver a iniciar sesión" onPress={() => router.back()} />
        </Panel>
      ) : (
        <Panel gap={14}>
          <Tx size={15} color={c.mutedForeground}>
            Escribe tu nombre de usuario o tu teléfono. La barbería recibirá tu solicitud y te dará una contraseña temporal.
          </Tx>
          <Field label="Usuario o teléfono" autoCapitalize="none" autoCorrect={false} value={identifier} onChangeText={setIdentifier} returnKeyType="send" onSubmitEditing={() => void send()} />
          {problem ? (
            <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
              {problem}
            </Tx>
          ) : null}
          <Pill label="Solicitar nueva contraseña" busy={busy} onPress={() => void send()} />
          <Pill tone="soft" label="Escribir por WhatsApp" icon={<WhatsApp size={16} color={c.foreground} />} onPress={() => void Linking.openURL("https://wa.me/34641637576")} />
        </Panel>
      )}
    </Sub>
  );
}
