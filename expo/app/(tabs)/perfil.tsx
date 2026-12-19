import { useFocusEffect, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { type ReactNode, useCallback, useState } from "react";
import { Image } from "expo-image";
import { FlatList, Pressable, View } from "react-native";

import {
  AchievementIcon,
  ArrowUpRight,
  AtSign,
  Bell,
  Calendar,
  ChevronRight,
  Clock,
  Crown,
  Gift,
  Inbox,
  Lock,
  LogIn,
  LogOut,
  MessageCircle,
  Pencil,
  Settings,
  Shield,
  Star,
  Trash2,
  Trophy,
  User,
} from "@/components/dc/icons";
import { PageHead } from "@/components/dc/PageHead";
import { Pill } from "@/components/dc/Pill";
import { Screen } from "@/components/dc/Screen";
import { Label, Skeleton } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { signOut, useAccount } from "@/lib/account";
import { deleteMyAccount, getAppLinks, getChat, getLoyalty, getProfile, listNotifications, setAvatar, type GetAppLinksOutput, type GetProfileOutput } from "@/lib/api.gen";
import { type MyBooking, clearMyBookings, refreshMyBookings, useMyBookings } from "@/lib/bookings";
import { capitalize, euro, shortDay, dayMonth } from "@/lib/format";
import { MemberCard } from "@/components/dc/MemberCard";
import { useToast } from "@/components/ui/Toast";
import { success, tick } from "@/lib/haptics";
import { inboxSeenAt, unreadNotices } from "@/lib/inbox";
import { photos } from "@/lib/photos";
import { readable } from "@/lib/layout";
import { useNotificationPermission } from "@/lib/os/notifications";
import { useRemindersEnabled } from "@/lib/reminders";
import { alpha, useThemeColors } from "@/lib/theme";

export default function ProfileScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const { ready, signedIn, me } = useAccount();
  const bookings = useMyBookings();
  const notifications = useNotificationPermission();
  const [remindersOn, setRemindersOn] = useRemindersEnabled();
  const [links, setLinks] = useState<GetAppLinksOutput | null>(null);
  const [profile, setProfile] = useState<GetProfileOutput | null>(null);
  const [loyaltyOn, setLoyaltyOn] = useState(true);
  const [unread, setUnread] = useState(0);
  const [notices, setNotices] = useState(0);
  const [photoBusy, setPhotoBusy] = useState(false);
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Everything here can change elsewhere (a booking, a stamp, a message), so it is read again on every return.
  useFocusEffect(
    useCallback(() => {
      getAppLinks().then(setLinks, () => {});
      if (!signedIn) return;
      void refreshMyBookings();
      getProfile().then(setProfile, () => {});
      getLoyalty().then((l) => setLoyaltyOn(l.enabled), () => {});
      getChat({ peek: true }).then((chat) => setUnread(chat.unread), () => {});
      Promise.all([listNotifications(), inboxSeenAt()]).then(([inbox, seen]) => setNotices(unreadNotices(inbox.items, seen)), () => {});
    }, [signedIn]),
  );

  const card = { borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, padding: 20 } as const;

  if (ready && !signedIn) {
    return (
      <Screen>
        <FlatList
          data={[]}
          renderItem={() => null}
          contentContainerStyle={[readable, { paddingBottom: 32 }]}
          ListHeaderComponent={
            <>
              <PageHead kicker="Área cliente" title="Entra o crea" accent="tu cuenta." lede="Tus citas, tu club y tus sorteos, con la misma cuenta que en diegcutz.es." />
              <View style={{ padding: 16, paddingTop: 32, gap: 14 }}>
                <Pill label="Iniciar sesión / Registrarse" height={52} icon={<LogIn size={18} color={c.primaryForeground} />} onPress={() => router.push("/acceso")} />
                <Pill tone="soft" label="Política de privacidad" onPress={() => router.push("/privacidad")} />
              </View>
            </>
          }
        />
      </Screen>
    );
  }

  const remove = async () => {
    setDeleting(true);
    setProblem(null);
    try {
      await deleteMyAccount();
      clearMyBookings();
      await signOut();
      router.navigate("/");
    } catch {
      setProblem("No se pudo eliminar la cuenta. Inténtalo de nuevo.");
    } finally {
      setDeleting(false);
    }
  };

  const changePhoto = async () => {
    if (!photos) return toast.show({ message: "Actualiza la app para poder cambiar tu foto." });
    try {
      const picked = await photos.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.4, base64: true });
      const asset = picked.canceled ? null : picked.assets[0];
      if (!asset?.base64) return;
      const mime = asset.mimeType === "image/png" || asset.mimeType === "image/webp" ? asset.mimeType : "image/jpeg";
      setPhotoBusy(true);
      const { avatarUrl } = await setAvatar({ mime, imageBase64: asset.base64 });
      setProfile((current) => (current ? { ...current, avatarUrl } : current));
      success();
      toast.show({ message: "Foto de perfil actualizada." });
    } catch {
      toast.show({ message: "No se pudo cambiar la foto. Prueba con otra más pequeña." });
    } finally {
      setPhotoBusy(false);
    }
  };

  const fullName = profile?.fullName ?? me?.fullName ?? "";
  const username = profile?.username ?? me?.username ?? "";
  const initials = (fullName || "U").split(/\s+/).map((n) => n[0] ?? "").join("").slice(0, 2).toUpperCase();
  const go = (href: Parameters<typeof router.push>[0]) => () => {
    tick();
    router.push(href);
  };

  const action = (label: string, icon: ReactNode, onPress: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="active:opacity-70"
      style={{ flexBasis: "47%", flexGrow: 1, minHeight: 64, alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 16, borderWidth: 1, borderColor: alpha(c.foreground, 0.2), backgroundColor: c.card }}
      onPress={onPress}
    >
      {icon}
      <Tx size={12}>{label}</Tx>
    </Pressable>
  );

  const info = (label: string, value: string, icon: ReactNode, first = false) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderTopColor: c.border }}>
      {icon}
      <View style={{ flex: 1 }}>
        <Tx size={12} color={c.mutedForeground}>
          {label}
        </Tx>
        <Tx font="bodyMedium" size={14}>
          {value || "—"}
        </Tx>
      </View>
    </View>
  );

  const row = (title: string, icon: ReactNode, onPress: () => void, first: boolean, badge?: number) => (
    <Pressable
      key={title}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${title}, ${badge} sin leer` : title}
      className="active:opacity-60"
      style={{ minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: c.border }}
      onPress={onPress}
    >
      {icon}
      <Tx font="bodyMedium" size={15} style={{ flex: 1 }}>
        {title}
      </Tx>
      {badge ? (
        <View style={{ minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: c.primary }}>
          <Tx font="bodyBold" size={12} color={c.primaryForeground}>
            {badge > 9 ? "9+" : badge}
          </Tx>
        </View>
      ) : null}
      <ChevronRight size={16} color={c.mutedForeground} />
    </Pressable>
  );

  const bookingRow = (b: MyBooking, past: boolean) => (
    <Pressable
      key={b.id}
      accessibilityRole="button"
      accessibilityLabel={`Cita del ${shortDay(b.date)} ${dayMonth(b.date)} a las ${b.time.slice(0, 5)}, ${euro(b.total)}`}
      className="active:opacity-70"
      style={{ minHeight: 60, flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.border }}
      onPress={go({ pathname: "/cita", params: { id: b.id } })}
    >
      <View style={{ flex: 1 }}>
        <Tx font="bodyStrong" size={14}>
          {capitalize(shortDay(b.date))}, {dayMonth(b.date).toLowerCase()}
        </Tx>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
          <Clock size={12} color={c.mutedForeground} />
          <Tx size={12} color={c.mutedForeground}>
            {b.time.slice(0, 5)}
          </Tx>
        </View>
      </View>
      {past ? (
        b.rating ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Star size={14} color={c.primary} fill={c.primary} />
            <Tx size={12}>{b.rating}/5</Tx>
          </View>
        ) : (
          <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: alpha(c.foreground, 0.2) }}>
            <Tx size={12}>Valorar</Tx>
          </View>
        )
      ) : (
        <Tx font="bodyBold" size={14} color={c.primary}>
          {euro(b.total)}
        </Tx>
      )}
      <ChevronRight size={16} color={c.mutedForeground} />
    </Pressable>
  );

  const earned = profile?.achievements.filter((a) => a.awardedAt).length ?? 0;

  return (
    <Screen>
      <FlatList
        data={bookings.past}
        keyExtractor={(b) => b.id}
        refreshing={false}
        onRefresh={() => void refreshMyBookings()}
        contentContainerStyle={[readable, { paddingBottom: 32 }]}
        renderItem={({ item }) => (
          <View style={{ marginHorizontal: 16, paddingHorizontal: 20, paddingBottom: 8, backgroundColor: c.card, borderLeftWidth: 1, borderRightWidth: 1, borderColor: c.border }}>
            {bookingRow(item, true)}
          </View>
        )}
        ListHeaderComponent={
          <>
            <PageHead kicker="Tu DIEGCUTZ" title="Todo lo tuyo," accent="en orden." lede="Próximas visitas, historial, beneficios y preferencias en una vista clara." />
            <View style={{ paddingHorizontal: 16, paddingTop: 24, gap: 16 }}>
              <View style={[card, { flexDirection: "row", alignItems: "center", gap: 16 }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={photos ? "Cambiar foto de perfil" : "Foto de perfil"}
                  accessibilityState={{ busy: photoBusy }}
                  disabled={photoBusy}
                  className="active:opacity-70"
                  style={{ width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", backgroundColor: alpha(c.primary, 0.14), opacity: photoBusy ? 0.5 : 1 }}
                  onPress={() => void changePhoto()}
                >
                  {profile?.avatarUrl ? (
                    <Image source={{ uri: profile.avatarUrl }} contentFit="cover" style={{ width: 72, height: 72, borderRadius: 36 }} accessibilityIgnoresInvertColors />
                  ) : (
                    <Tx font="display" size={24} color={c.primary}>
                      {initials}
                    </Tx>
                  )}
                  <View style={{ position: "absolute", right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: c.card, backgroundColor: c.foreground }}>
                    <Pencil size={12} color={c.background} />
                  </View>
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Tx font="displayMedium" size={11.2} ls={0.14} upper color={c.primary}>
                    Cliente DIEGCUTZ
                  </Tx>
                  <Tx font="displayBold" size={24} lh={1.2} style={{ marginTop: 4 }}>
                    {fullName}
                  </Tx>
                  <Tx size={14} color={c.mutedForeground}>
                    @{username}
                  </Tx>
                </View>
              </View>

              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
                {action("Editar perfil", <Pencil size={16} color={c.foreground} />, go({ pathname: "/cuenta", params: { modo: "perfil" } }))}
                {action("Cambiar usuario", <AtSign size={16} color={c.foreground} />, go({ pathname: "/cuenta", params: { modo: "usuario" } }))}
                {action("Cambiar contraseña", <Lock size={16} color={c.foreground} />, go({ pathname: "/cuenta", params: { modo: "clave" } }))}
                {action(loyaltyOn ? "Fidelización" : "Cortes gratis", <Gift size={16} color={c.primary} />, go("/fidelidad"))}
              </View>

              <View style={[card, { paddingVertical: 8 }]}>
                {info("Nombre", fullName, <User size={16} color={c.mutedForeground} />, true)}
                {info("Usuario", `@${username}`, <AtSign size={16} color={c.mutedForeground} />)}
                {info(profile?.contactMethod === "email" ? "Email" : "Teléfono", profile?.contactValue ?? "", <Shield size={16} color={c.mutedForeground} />)}
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={me?.membership ? `Club ${me.membership.name}` : "Club DIEGCUTZ: ver membresías"}
                className="active:opacity-80"
                style={[card, { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: c.foreground, borderColor: c.foreground }]}
                onPress={() => {
                  tick();
                  router.navigate("/club");
                }}
              >
                <Crown size={22} color={c.background} />
                <View style={{ flex: 1 }}>
                  <Tx font="displayBold" size={16} color={c.background}>
                    {me?.membership ? `Club ${me.membership.name}` : "Club DIEGCUTZ"}
                  </Tx>
                  <Tx size={11.8} color={alpha(c.background, 0.6)}>
                    {me?.membership ? "Tu membresía activa" : "Ventajas mensuales"}
                  </Tx>
                </View>
                <ArrowUpRight size={18} color={c.background} />
              </Pressable>

              {profile?.membership ? <MemberCard membership={profile.membership} onAnswered={() => getProfile().then(setProfile, () => {})} /> : null}

              <View style={[card, { gap: 12 }]}>
                <Label icon={<Bell size={16} color={c.primary} />}>Avisos</Label>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Tx font="bodyMedium" size={15}>
                      Recordatorios de cita
                    </Tx>
                    <Tx size={13} color={c.mutedForeground}>
                      {notifications.state === "denied"
                        ? "Los avisos están desactivados para DIEGCUTZ en los ajustes del teléfono."
                        : remindersOn && notifications.allowed
                          ? "Te avisamos el día antes y dos horas antes."
                          : "Un aviso el día antes y otro dos horas antes de cada cita."}
                    </Tx>
                  </View>
                  {notifications.state === "denied" ? (
                    <Pill tone="soft" height={44} label="Ajustes" onPress={() => void notifications.openSettings()} />
                  ) : remindersOn && notifications.allowed ? (
                    <Pill tone="soft" height={44} label="Desactivar" onPress={() => setRemindersOn(false)} />
                  ) : (
                    <Pill
                      height={44}
                      label="Activar"
                      onPress={() => {
                        setRemindersOn(true);
                        if (!notifications.allowed) void notifications.ask();
                      }}
                    />
                  )}
                </View>
              </View>

              <View style={[card, { gap: 14 }]}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Label icon={<Trophy size={16} color={c.primary} />}>Logros</Label>
                  {profile ? (
                    <Tx size={12} color={c.mutedForeground}>
                      {earned}/{profile.achievements.length}
                    </Tx>
                  ) : null}
                </View>
                {!profile ? (
                  <Skeleton lines={2} />
                ) : profile.achievements.length === 0 ? (
                  <Tx size={14} color={c.mutedForeground}>
                    Cuando la barbería active logros, los verás aquí.
                  </Tx>
                ) : (
                  <View style={{ gap: 10 }}>
                    {profile.achievements.map((a) => (
                      <View key={a.id} accessibilityLabel={`${a.name}: ${a.description}. ${a.awardedAt ? "Conseguido" : "Por conseguir"}`} style={{ flexDirection: "row", alignItems: "center", gap: 12, opacity: a.awardedAt ? 1 : 0.45 }}>
                        <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: a.awardedAt ? c.primary : c.muted }}>
                          <AchievementIcon icon={a.icon} color={a.awardedAt ? c.primaryForeground : c.mutedForeground} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Tx font="bodyStrong" size={14}>
                            {a.name}
                          </Tx>
                          <Tx size={12.5} color={c.mutedForeground}>
                            {a.description}
                          </Tx>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              <View style={[card, { gap: 14, borderBottomLeftRadius: bookings.past.length ? 0 : 22, borderBottomRightRadius: bookings.past.length ? 0 : 22, borderBottomWidth: bookings.past.length ? 0 : 1, paddingBottom: bookings.past.length ? 8 : 20 }]}>
                <Label icon={<Calendar size={16} color={c.primary} />}>Historial de reservas</Label>
                {!bookings.loaded ? (
                  bookings.failed ? (
                    <>
                      <Tx size={14} color={c.mutedForeground}>
                        No se pudieron cargar tus reservas.
                      </Tx>
                      <Pill tone="soft" label="Reintentar" onPress={() => void refreshMyBookings()} />
                    </>
                  ) : (
                    <Skeleton />
                  )
                ) : bookings.upcoming.length + bookings.past.length === 0 ? (
                  <>
                    <Tx size={14} color={c.mutedForeground}>
                      Cuando reserves, tus citas aparecerán aquí.
                    </Tx>
                    <Pill label="Reservar cita" onPress={() => router.navigate("/reservar")} />
                  </>
                ) : (
                  <>
                    {bookings.upcoming.length > 0 ? (
                      <View style={{ gap: 8 }}>
                        <Tx font="bodyStrong" size={14}>
                          Próximas reservas
                        </Tx>
                        {bookings.upcoming.map((b) => bookingRow(b, false))}
                      </View>
                    ) : null}
                    {bookings.past.length > 0 ? (
                      <Tx font="bodyStrong" size={14}>
                        Reservas pasadas
                      </Tx>
                    ) : null}
                  </>
                )}
              </View>
            </View>
          </>
        }
        ListFooterComponent={
          <View style={{ paddingHorizontal: 16, gap: 16 }}>
            {bookings.past.length ? (
              <View style={{ height: 14, marginBottom: 0, borderWidth: 1, borderTopWidth: 0, borderColor: c.border, backgroundColor: c.card, borderBottomLeftRadius: 22, borderBottomRightRadius: 22 }} />
            ) : null}
            <View style={[card, { paddingVertical: 6 }]}>
              {row("Mensajes con la barbería", <MessageCircle size={18} color={c.foreground} />, go("/chat"), true, unread)}
              {row("Avisos de la barbería", <Inbox size={18} color={c.foreground} />, go("/avisos"), false, notices)}
              {me?.isAdmin ? row("Administración", <Settings size={18} color={c.primary} />, go("/admin"), false) : null}
              {row("Privacidad", <Shield size={18} color={c.foreground} />, go("/privacidad"), false)}
              {row("Condiciones", <ArrowUpRight size={18} color={c.foreground} />, () => (links?.termsUrl ? void WebBrowser.openBrowserAsync(links.termsUrl) : undefined), false)}
            </View>

            <Pill
              tone="soft"
              label="Cerrar sesión"
              icon={<LogOut size={16} color={c.foreground} />}
              onPress={() => {
                clearMyBookings();
                void signOut().then(() => router.navigate("/"));
              }}
            />

            {confirming ? (
              <View style={[card, { gap: 12, borderColor: alpha(c.destructive, 0.4) }]}>
                <Tx font="displayBold" size={16}>
                  ¿Eliminar tu cuenta?
                </Tx>
                <Tx size={14} color={c.mutedForeground}>
                  Se borran tus citas, tus puntos y tus valoraciones. No se puede deshacer.
                </Tx>
                <Pressable
                  accessibilityRole="button"
                  aria-disabled={deleting}
                  disabled={deleting}
                  className="active:opacity-70"
                  style={{ minHeight: 46, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: c.destructive, opacity: deleting ? 0.5 : 1 }}
                  onPress={() => void remove()}
                >
                  <Tx font="bodyStrong" size={12} ls={0.08} upper color={c.destructiveForeground}>
                    {deleting ? "Eliminando…" : "Sí, eliminar mi cuenta"}
                  </Tx>
                </Pressable>
                <Pill tone="soft" label="Cancelar" disabled={deleting} onPress={() => setConfirming(false)} />
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                className="active:opacity-60"
                style={{ minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
                onPress={() => setConfirming(true)}
              >
                <Trash2 size={15} color={c.destructive} />
                <Tx font="bodyStrong" size={12} ls={0.08} upper color={c.destructive}>
                  Eliminar cuenta
                </Tx>
              </Pressable>
            )}
            {problem ? (
              <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
                {problem}
              </Tx>
            ) : null}
          </View>
        }
      />
    </Screen>
  );
}
