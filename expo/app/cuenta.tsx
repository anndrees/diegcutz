import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { Choices } from "@/components/dc/admin";
import { Field } from "@/components/dc/Field";
import { Pill } from "@/components/dc/Pill";
import { Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useToast } from "@/components/ui/Toast";
import { changePassword, cleanUsername, refreshMe, signOut, useAccount, usernameProblem } from "@/lib/account";
import { apiMessage, apiStatus } from "@/lib/api-errors";
import { checkUsername, finishPasswordChange, getProfile, updateProfile } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";

type Mode = "perfil" | "usuario" | "clave" | "temporal";
const copy = {
  perfil: { place: "Tu perfil", kicker: "Editar perfil", title: "Tu nombre", accent: "como quieras verlo." },
  usuario: { place: "Tu perfil", kicker: "Cambiar usuario", title: "Tu nombre", accent: "de usuario." },
  clave: { place: "Tu perfil", kicker: "Seguridad", title: "Cambiar", accent: "contraseña." },
  temporal: { place: "Seguridad", kicker: "Contraseña temporal", title: "Elige tu", accent: "nueva contraseña." },
} as const;

export default function AccountScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const toast = useToast();
  const { modo } = useLocalSearchParams<{ modo?: Mode }>();
  const { ready, signedIn, me } = useAccount();
  // The temporary password comes first: no other change is offered until it is replaced.
  const mode: Mode = me?.mustChangePassword ? "temporal" : modo && modo in copy && modo !== "temporal" ? modo : "perfil";
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [nameState, setNameState] = useState<"free" | "taken" | null>(null);
  const [method, setMethod] = useState<"phone" | "email">("phone");
  const [contact, setContact] = useState("");
  const [saved, setSaved] = useState<{ method: string; value: string } | null>(null);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!me) return;
    setFullName(me.fullName);
    setUsername(me.username);
  }, [me]);

  // The phone or email the shop reaches the customer on is edited with the name, as on the website.
  useEffect(() => {
    if (mode !== "perfil" || !signedIn) return;
    getProfile().then(
      (profile) => {
        setSaved({ method: profile.contactMethod, value: profile.contactValue });
        setMethod(profile.contactMethod === "email" ? "email" : "phone");
        setContact(profile.contactValue);
      },
      () => {},
    );
  }, [mode, signedIn]);

  if (ready && !signedIn) return <Redirect href="/acceso" />;

  const done = (message: string) => {
    success();
    toast.show({ message });
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const contactChanged = !!saved && (contact.trim() !== saved.value || method !== (saved.method === "email" ? "email" : "phone"));
  const save = async () => {
    setProblem(null);
    const invalid =
      mode === "perfil"
        ? (!fullName.trim() && "Escribe tu nombre.") ||
          (contactChanged && method === "phone" && !/^\+?[\d\s]{9,17}$/.test(contact.trim()) && "Escribe un teléfono válido.") ||
          (contactChanged && method === "email" && !/^\S+@\S+\.\S+$/.test(contact.trim()) && "Escribe un correo válido.")
        : mode === "usuario"
          ? usernameProblem(username) || (nameState === "taken" && "Ese nombre de usuario ya está en uso.")
          : (mode === "clave" && !current && "Escribe tu contraseña actual.") ||
            (next.length < 6 && "La contraseña debe tener al menos 6 caracteres.") ||
            (next !== repeat && "Las contraseñas no coinciden.");
    if (invalid) return setProblem(invalid);
    setBusy(true);
    try {
      if (mode === "perfil") {
        await updateProfile({ fullName: fullName.trim(), ...(contactChanged ? { contact: { method, value: contact.trim() } } : {}) });
        await refreshMe();
        done("Perfil actualizado correctamente.");
      } else if (mode === "usuario") {
        if (username !== me?.username) await updateProfile({ username });
        await refreshMe();
        done("Nombre de usuario actualizado.");
      } else {
        await changePassword(next, mode === "clave" ? current : undefined);
        if (mode === "temporal") {
          await finishPasswordChange();
          await refreshMe();
        }
        done("Tu contraseña se ha actualizado correctamente.");
      }
    } catch (error) {
      const status = apiStatus(error);
      if (mode === "clave" && (status === 401 || status === 403)) setProblem("La contraseña actual es incorrecta.");
      else if ((status === 409 || status === 400) && apiMessage(error)) setProblem(apiMessage(error));
      else setProblem(mode === "perfil" ? "No se pudo actualizar el perfil." : mode === "usuario" ? "No se pudo cambiar el nombre de usuario." : "No se pudo cambiar la contraseña.");
    } finally {
      setBusy(false);
    }
  };

  const text = copy[mode];
  return (
    <Sub place={text.place} kicker={text.kicker} title={text.title} accent={text.accent}>
      <Panel gap={14}>
        {mode === "temporal" ? (
          <Tx size={15} color={c.mutedForeground}>
            Has entrado con una contraseña temporal de la barbería. Antes de seguir, elige una contraseña solo tuya.
          </Tx>
        ) : null}
        {mode === "perfil" ? (
          <>
            <Field label="Nombre completo" autoComplete="name" textContentType="name" autoCapitalize="words" value={fullName} onChangeText={setFullName} />
            {saved ? (
              <>
                <Choices
                  label="Método de contacto"
                  options={[
                    { value: "phone", label: "Teléfono" },
                    { value: "email", label: "Email" },
                  ]}
                  value={method}
                  onChange={(next) => {
                    setMethod(next);
                    setContact(next === (saved.method === "email" ? "email" : "phone") ? saved.value : "");
                  }}
                />
                <Field
                  label={method === "email" ? "Email" : "Teléfono"}
                  keyboardType={method === "email" ? "email-address" : "phone-pad"}
                  autoComplete={method === "email" ? "email" : "tel"}
                  textContentType={method === "email" ? "emailAddress" : "telephoneNumber"}
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={contact}
                  onChangeText={setContact}
                  hint={contactChanged ? "Con este dato entrarás también en tu cuenta." : null}
                />
              </>
            ) : null}
          </>
        ) : mode === "usuario" ? (
          <Field
            label="Nuevo nombre de usuario"
            placeholder="nuevo_usuario"
            autoCapitalize="none"
            autoCorrect={false}
            value={username}
            onChangeText={(value) => {
              setUsername(cleanUsername(value));
              setNameState(null);
            }}
            onBlur={() => {
              if (usernameProblem(username) || username === me?.username) return;
              checkUsername({ username }).then(({ available }) => setNameState(available ? "free" : "taken"), () => {});
            }}
            hint={usernameProblem(username) ?? (nameState === "taken" ? "No disponible" : nameState === "free" ? "Disponible" : "Minúsculas, números, punto y guion bajo.")}
            hintTone={usernameProblem(username) || nameState === "taken" ? "bad" : nameState === "free" ? "good" : "muted"}
          />
        ) : (
          <>
            {mode === "clave" ? (
              <Field label="Contraseña actual" secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password" value={current} onChangeText={setCurrent} />
            ) : null}
            <Field label="Nueva contraseña" secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" value={next} onChangeText={setNext} />
            <Field label="Confirmar nueva contraseña" secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" value={repeat} onChangeText={setRepeat} />
          </>
        )}
        {problem ? (
          <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
            {problem}
          </Tx>
        ) : null}
        <Pill label={mode === "perfil" || mode === "usuario" ? "Guardar" : "Cambiar contraseña"} busy={busy} onPress={() => void save()} />
        {mode === "temporal" ? <Pill tone="soft" label="Cerrar sesión" disabled={busy} onPress={() => void signOut().then(() => router.replace("/"))} /> : null}
      </Panel>
    </Sub>
  );
}
