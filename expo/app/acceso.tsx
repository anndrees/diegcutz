import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Image } from "expo-image";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, type TextInputInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Ground } from "@/components/dc/Ground";
import { ChevronLeft, LogIn } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Tx } from "@/components/dc/Tx";
import { cleanUsername, register, signInWithCredentials, useAccount, usernameProblem } from "@/lib/account";
import { apiMessage, apiStatus } from "@/lib/api-errors";
import { checkUsername } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { alpha, fonts, useThemeColors } from "@/lib/theme";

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
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [signedIn, next, router]);

  const c = colors;
  const field = {
    style: {
      minHeight: 46,
      paddingHorizontal: 18,
      borderRadius: 23,
      borderWidth: 1,
      borderColor: alpha(c.foreground, 0.25),
      backgroundColor: c.card,
      color: c.foreground,
      fontFamily: fonts.body,
      fontSize: 16,
    },
    placeholderTextColor: c.mutedForeground,
  } as const;
  const label = (text: string) => (
    <Tx font="bodyMedium" size={14} style={{ marginBottom: -4 }}>
      {text}
    </Tx>
  );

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

  const segment = <V extends string>(options: { label: string; value: V }[], value: V, onChange: (v: V) => void) => (
    <View accessibilityRole="tablist" style={{ flexDirection: "row", padding: 5, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: alpha(c.foreground, 0.04) }}>
      {options.map((o) => (
        <Pressable
          key={o.value}
          accessibilityRole="tab"
          aria-selected={value === o.value}
          className="active:opacity-70"
          style={{ flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 999, backgroundColor: value === o.value ? c.primary : "transparent" }}
          onPress={() => onChange(o.value)}
        >
          <Tx font="bodyMedium" size={13} color={value === o.value ? c.primaryForeground : c.mutedForeground}>
            {o.label}
          </Tx>
        </Pressable>
      ))}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <Ground />
        <ScrollView
          {...keyboardScrollProps}
          contentContainerStyle={[readable, { paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, gap: 14 }]}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 52, paddingHorizontal: 8, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Volver"
              className="active:opacity-60"
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
            >
              <ChevronLeft size={22} color={c.foreground} />
            </Pressable>
            <Image source={require("../assets/icon.png")} style={{ width: 34, height: 34, borderRadius: 8 }} accessibilityIgnoresInvertColors />
            <View>
              <Tx font="brand" size={13} lh={1.2} ls={0.04}>
                DIEGCUTZ
              </Tx>
              <Tx size={8.5} lh={1.3} ls={0.2} upper color={c.mutedForeground}>
                Monóvar
              </Tx>
            </View>
          </View>

          <Tx font="displayMedium" size={11.8} lh={1.2} ls={0.14} upper color={c.primary} style={{ marginTop: 12 }}>
            Área cliente
          </Tx>
          <Tx accessibilityRole="header" font="display" size={30} lh={1.1} ls={-0.025} style={{ marginBottom: 12 }}>
            Entra o crea tu cuenta.
          </Tx>

          {segment<Mode>(
            [
              { label: "Iniciar Sesión", value: "entrar" },
              { label: "Registrarse", value: "crear" },
            ],
            mode,
            (value) => {
              setMode(value);
              setProblem(null);
            },
          )}

          <View style={{ borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, padding: 24, gap: 14 }}>
            <View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <LogIn size={24} color={c.primary} />
                <Tx font="display" size={24} lh={1.2} ls={-0.025}>
                  {mode === "entrar" ? "Iniciar Sesión" : "Registrarse"}
                </Tx>
              </View>
              <Tx size={15} color={c.mutedForeground} style={{ marginTop: 6 }}>
                {mode === "entrar"
                  ? next === "reserva"
                    ? "Tu reserva te espera: solo falta saber quién eres."
                    : "Ingresa con tu usuario y contraseña"
                  : "Crea tu cuenta para reservar"}
              </Tx>
            </View>

            {mode === "crear" ? (
              <>
                {label("Nombre y apellidos")}
                <TextInput {...field} accessibilityLabel="Nombre y apellidos" placeholder="Tu nombre" autoComplete="name" textContentType="name" autoCapitalize="words" value={fullName} onChangeText={setFullName} />
              </>
            ) : null}
            {label("Nombre de usuario")}
            <TextInput
              {...field}
              accessibilityLabel="Nombre de usuario"
              placeholder="usuario"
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
              <Tx size={13} color={nameState === "taken" || usernameProblem(username) ? c.destructive : c.mutedForeground} style={{ marginTop: -6 }}>
                {usernameProblem(username) ?? (nameState === "taken" ? "Ya está en uso. Prueba con otro." : nameState === "free" ? "Disponible." : "Minúsculas, números, punto y guion bajo.")}
              </Tx>
            ) : null}
            {mode === "crear" ? (
              <>
                {segment<"phone" | "email">(
                  [
                    { label: "Teléfono", value: "phone" },
                    { label: "Correo", value: "email" },
                  ],
                  contactType,
                  (value) => {
                    setContactType(value);
                    setContact("");
                  },
                )}
                <TextInput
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
            {label("Contraseña")}
            <TextInput
              {...field}
              ref={passwordRef}
              accessibilityLabel="Contraseña"
              placeholder="••••••"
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
              <>
                {label("Repite la contraseña")}
                <TextInput {...field} accessibilityLabel="Repite la contraseña" placeholder="••••••" secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" value={repeat} onChangeText={setRepeat} />
              </>
            ) : null}

            {notice ? (
              <Tx accessibilityLiveRegion="polite" size={14}>
                {notice}
              </Tx>
            ) : null}
            {problem ? (
              <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
                {problem}
              </Tx>
            ) : null}
            <Pill label={mode === "entrar" ? "Iniciar sesión" : "Crear cuenta"} busy={busy} style={{ marginTop: 4 }} onPress={() => void submit()} />
            {mode === "entrar" ? (
              <Pressable accessibilityRole="link" className="active:opacity-60" style={{ minHeight: 44, alignItems: "center", justifyContent: "center" }} onPress={() => router.push("/recuperar")}>
                <Tx font="bodyMedium" size={14} color={c.primary}>
                  ¿Has olvidado tu contraseña?
                </Tx>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
