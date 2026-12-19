import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, type TextInputInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action } from "@/components/dc/Action";
import { T } from "@/components/dc/T";
import { SegmentedControl } from "@/components/native/SegmentedControl";
import { Input } from "@/components/ui/Input";
import { cleanUsername, register, signInWithCredentials, useAccount, usernameProblem } from "@/lib/account";
import { apiMessage, apiStatus } from "@/lib/api-errors";
import { checkUsername } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { fonts, space, useThemeColors } from "@/lib/theme";

type Mode = "entrar" | "crear";

export default function AccessScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { signedIn } = useAccount();
  const [mode, setMode] = useState<Mode>("entrar");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [contactType, setContactType] = useState<"phone" | "email">("phone");
  const [contact, setContact] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [nameState, setNameState] = useState<"free" | "taken" | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  // Once signed in, the person goes on with what they were doing.
  useEffect(() => {
    if (!signedIn) return;
    if (next === "reserva") router.replace("/reservar/confirmar");
    else if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [signedIn, next, router]);

  const field = { style: { fontFamily: fonts.body }, placeholderTextColor: colors.mutedForeground, className: "bg-card" } as const;

  const checkName = async () => {
    setNameState(null);
    if (mode !== "crear" || usernameProblem(username)) return;
    try {
      setNameState((await checkUsername({ username })).available ? "free" : "taken");
    } catch {
      // The sign-up itself still refuses a taken name.
    }
  };

  const submit = async () => {
    setProblem(null);
    setNotice(null);
    if (mode === "entrar") {
      if (!username || !password) return setProblem("Escribe tu usuario y tu contraseña.");
    } else {
      const invalid =
        (!fullName.trim() && "Escribe tu nombre.") ||
        usernameProblem(username) ||
        (nameState === "taken" && "Ese nombre de usuario ya está en uso.") ||
        (contactType === "email"
          ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.trim()) && "Ese correo no parece válido."
          : !/^\+?\d{9,15}$/.test(contact.replace(/[\s().-]+/g, "")) && "Ese teléfono no parece válido.") ||
        (password.length < 6 && "La contraseña necesita al menos 6 caracteres.") ||
        (password !== repeat && "Las contraseñas no coinciden.");
      if (invalid) return setProblem(invalid);
    }
    setBusy(true);
    try {
      if (mode === "entrar") {
        await signInWithCredentials(username, password);
      } else {
        const result = await register({ fullName, username, contactType, contact, password });
        if (result === "confirm-email") {
          setMode("entrar");
          setNotice("Cuenta creada. Confirma tu correo desde el mensaje que te hemos enviado y entra después.");
        }
      }
    } catch (error) {
      if ((apiStatus(error) === 401 || apiStatus(error) === 403) && apiMessage(error)) setProblem(apiMessage(error));
      else if (mode === "crear") setProblem("No se pudo crear la cuenta. Si ya tienes una con ese teléfono o correo, entra con ella.");
      else setProblem("No se pudo entrar. Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        {...keyboardScrollProps}
        contentContainerStyle={[
          readable,
          { paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group, gap: space.item },
        ]}
      >
        <T kind="display" accessibilityRole="header">
          {mode === "entrar" ? "Hola de nuevo." : "Crea tu cuenta."}
        </T>
        <T kind="small" className="mb-stack">
          {next === "reserva" ? "Tu reserva te espera: solo falta saber quién eres." : "La misma cuenta que en diegcutz.es."}
        </T>
        <SegmentedControl<Mode>
          options={[
            { label: "Entrar", value: "entrar" },
            { label: "Crear cuenta", value: "crear" },
          ]}
          value={mode}
          onChange={(value) => {
            setMode(value);
            setProblem(null);
          }}
        />

        {mode === "crear" ? (
          <Input
            {...field}
            accessibilityLabel="Nombre y apellidos"
            placeholder="Nombre y apellidos"
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            value={fullName}
            onChangeText={setFullName}
          />
        ) : null}
        <Input
          {...field}
          accessibilityLabel="Nombre de usuario"
          placeholder="Nombre de usuario"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={mode === "entrar" ? "username" : "username-new"}
          textContentType="username"
          value={username}
          onChangeText={(value) => {
            setUsername(cleanUsername(value));
            setNameState(null);
          }}
          onBlur={() => void checkName()}
          returnKeyType="next"
          onSubmitEditing={() => (mode === "entrar" ? passwordRef.current?.focus() : undefined)}
        />
        {mode === "crear" && username ? (
          <T kind="small" className={nameState === "taken" || usernameProblem(username) ? "text-destructive" : ""}>
            {usernameProblem(username) ?? (nameState === "taken" ? "Ya está en uso. Prueba con otro." : nameState === "free" ? "Disponible." : "Minúsculas, números, punto y guion bajo.")}
          </T>
        ) : null}
        {mode === "crear" ? (
          <>
            <SegmentedControl<"phone" | "email">
              options={[
                { label: "Teléfono", value: "phone" },
                { label: "Correo", value: "email" },
              ]}
              value={contactType}
              onChange={(value) => {
                setContactType(value);
                setContact("");
              }}
            />
            <Input
              {...field}
              accessibilityLabel={contactType === "phone" ? "Teléfono" : "Correo electrónico"}
              placeholder={contactType === "phone" ? "Teléfono" : "Correo electrónico"}
              keyboardType={contactType === "phone" ? "phone-pad" : "email-address"}
              autoComplete={contactType === "phone" ? "tel" : "email"}
              textContentType={contactType === "phone" ? "telephoneNumber" : "emailAddress"}
              autoCapitalize="none"
              autoCorrect={false}
              value={contact}
              onChangeText={setContact}
            />
          </>
        ) : null}
        <Input
          {...field}
          ref={passwordRef}
          accessibilityLabel="Contraseña"
          placeholder="Contraseña"
          secureTextEntry
          autoCapitalize="none"
          autoComplete={mode === "entrar" ? "current-password" : "new-password"}
          textContentType={mode === "entrar" ? "password" : "newPassword"}
          value={password}
          onChangeText={setPassword}
          returnKeyType={mode === "entrar" ? "go" : "next"}
          onSubmitEditing={() => (mode === "entrar" ? void submit() : undefined)}
        />
        {mode === "crear" ? (
          <Input
            {...field}
            accessibilityLabel="Repite la contraseña"
            placeholder="Repite la contraseña"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            value={repeat}
            onChangeText={setRepeat}
          />
        ) : null}

        {notice ? <T accessibilityLiveRegion="polite">{notice}</T> : null}
        {problem ? (
          <T accessibilityLiveRegion="polite" className="text-destructive">
            {problem}
          </T>
        ) : null}
        <View className="mt-stack">
          <Action label={mode === "entrar" ? "Entrar" : "Crear cuenta"} busy={busy} onPress={() => void submit()} />
        </View>
        {mode === "entrar" ? (
          <T kind="small" className="mt-stack">
            ¿Has olvidado la contraseña? De momento se recupera desde diegcutz.es.
          </T>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
