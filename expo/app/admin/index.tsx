import { useFocusEffect, useRouter } from "expo-router";
import { type ReactNode, useCallback, useState } from "react";
import { Linking, Pressable, View } from "react-native";

import { DayPicker, TimePicker } from "@/components/dc/booking/pickers";
import { Field } from "@/components/dc/Field";
import { Ban, Calendar, ChartColumn, ChevronLeft, ChevronRight, Clock, Crown, Gift, Images, Megaphone, MessageCircle, Scissors, Tag, Music, QrCode, RotateCcw, Store, Users, WhatsApp, X } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Label, Panel, Skeleton, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useToast } from "@/components/ui/Toast";
import { apiMessage } from "@/lib/api-errors";
import { adminCancelBooking, adminRescheduleBooking, getAdminDay, getAvailability, setAdminClosure, type GetAdminDayOutput, type GetAvailabilityOutput } from "@/lib/api.gen";
import { capitalize, dateKey, euro, longDate, parseKey } from "@/lib/format";
import { success, tick } from "@/lib/haptics";
import { alpha, useThemeColors } from "@/lib/theme";

type Booking = GetAdminDayOutput["bookings"][number];
const shift = (key: string, days: number) => {
  const { year, month, day } = parseKey(key);
  const d = new Date(year, month, day + days);
  return dateKey(d.getFullYear(), d.getMonth(), d.getDate());
};
const whatsapp = (contact: string) => `https://wa.me/${contact.replace(/[^\d]/g, "").replace(/^(\d{9})$/, "34$1")}`;

export default function AdminTodayScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const toast = useToast();
  const [date, setDate] = useState<string | undefined>(undefined);
  const [day, setDay] = useState<GetAdminDayOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [mode, setMode] = useState<"actions" | "cancel" | "move">("actions");
  const [days, setDays] = useState<GetAvailabilityOutput["days"] | null>(null);
  const [moveDate, setMoveDate] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(
    (when = date) => {
      setFailed(false);
      return getAdminDay(when ? { date: when } : {}).then(
        (next) => {
          setDay(next);
          setReason((current) => current || next.closure.reason);
        },
        () => setFailed(true),
      );
    },
    [date],
  );
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const go = (next: string) => {
    tick();
    setOpen(null);
    setDay(null);
    setDate(next);
  };

  const act = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setProblem(null);
    try {
      await work();
      await load();
      success();
      toast.show({ message: done });
      setOpen(null);
    } catch (error) {
      setProblem(apiMessage(error) || "No se pudo completar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  const link = (title: string, icon: ReactNode, href: Parameters<typeof router.push>[0], badge?: number) => (
    <Pressable
      key={title}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${title}, ${badge} sin leer` : title}
      className="active:opacity-70"
      style={{ flex: 1, minHeight: 72, alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 16, borderWidth: 1, borderColor: alpha(c.foreground, 0.2), backgroundColor: c.card }}
      onPress={() => {
        tick();
        router.push(href);
      }}
    >
      {icon}
      <Tx size={12}>{title}</Tx>
      {badge ? (
        <View style={{ position: "absolute", top: 8, right: 10, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: c.primary }}>
          <Tx font="bodyBold" size={11} color={c.primaryForeground}>
            {badge > 9 ? "9+" : badge}
          </Tx>
        </View>
      ) : null}
    </Pressable>
  );

  const shown = day?.date ?? date;
  const moveDay = moveDate ? days?.find((d) => d.date === moveDate) : null;

  const bookingCard = (b: Booking) => {
    const expanded = open === b.id;
    return (
      <View key={b.id} style={{ borderRadius: 14, borderWidth: 1, borderColor: expanded ? c.foreground : c.border, backgroundColor: c.card, opacity: b.cancelled ? 0.55 : 1 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${b.time}, ${b.clientName}, ${euro(b.total)}${b.cancelled ? ", cancelada" : ""}`}
          aria-expanded={expanded}
          className="active:opacity-70"
          style={{ minHeight: 64, flexDirection: "row", alignItems: "center", gap: 14, padding: 14 }}
          onPress={() => {
            tick();
            setProblem(null);
            setMode("actions");
            setOpen(expanded ? null : b.id);
          }}
        >
          <Tx font="black" size={22} style={{ fontVariant: ["tabular-nums"], textDecorationLine: b.cancelled ? "line-through" : "none" }}>
            {b.time}
          </Tx>
          <View style={{ flex: 1 }}>
            <Tx font="bodyStrong" size={15} numberOfLines={1}>
              {b.clientName}
            </Tx>
            <Tx size={12.5} color={c.mutedForeground} numberOfLines={expanded ? undefined : 1}>
              {b.cancelled ? "Cancelada · " : ""}
              {b.services.join(" · ")}
            </Tx>
          </View>
          <Tx font="bodyBold" size={15} color={c.primary}>
            {euro(b.total)}
          </Tx>
        </Pressable>
        {expanded ? (
          <View style={{ padding: 14, paddingTop: 0, gap: 10 }}>
            <Tx size={13} color={c.mutedForeground}>
              {b.clientContact}
            </Tx>
            {mode === "actions" ? (
              <>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Pill tone="soft" height={44} label="WhatsApp" icon={<WhatsApp size={15} color={c.foreground} />} style={{ flex: 1 }} onPress={() => void Linking.openURL(whatsapp(b.clientContact))} />
                  {b.userId ? <Pill tone="soft" height={44} label="Ficha" icon={<Users size={15} color={c.foreground} />} style={{ flex: 1 }} onPress={() => router.push({ pathname: "/admin/cliente", params: { id: b.userId ?? "" } })} /> : null}
                </View>
                {b.playlistUrl ? <Pill tone="soft" height={44} label="Abrir su playlist" icon={<Music size={15} color={c.foreground} />} onPress={() => void Linking.openURL(b.playlistUrl ?? "")} /> : null}
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Pill
                    tone="soft"
                    height={44}
                    label="Reubicar"
                    icon={<RotateCcw size={15} color={c.foreground} />}
                    style={{ flex: 1 }}
                    onPress={() => {
                      setMode("move");
                      setMoveDate(null);
                      getAvailability().then(({ days: next }) => setDays(next), () => setProblem("No se pudieron cargar los días libres."));
                    }}
                  />
                  {!b.cancelled ? <Pill tone="ink" height={44} label="Cancelar" icon={<X size={15} color={c.background} />} style={{ flex: 1 }} onPress={() => setMode("cancel")} /> : null}
                </View>
              </>
            ) : mode === "cancel" ? (
              <>
                <Tx size={14}>¿Cancelar la cita de {b.clientName}? La hora quedará libre.</Tx>
                <Pill tone="ink" label="Sí, cancelar" busy={busy} onPress={() => void act(() => adminCancelBooking({ id: b.id }), "Reserva cancelada.")} />
                <Pill tone="soft" label="Volver" disabled={busy} onPress={() => setMode("actions")} />
              </>
            ) : (
              <>
                {!days ? (
                  <Skeleton />
                ) : moveDay ? (
                  <View style={{ opacity: busy ? 0.5 : 1 }} pointerEvents={busy ? "none" : "auto"}>
                    <TimePicker day={moveDay} selected={null} onSelect={(time) => void act(() => adminRescheduleBooking({ id: b.id, date: moveDay.date, time }), `Cita cambiada al ${longDate(moveDay.date)} a las ${time.slice(0, 5)}.`)} />
                  </View>
                ) : (
                  <DayPicker days={days} today={days[0]?.date ?? ""} selected={moveDate} onSelect={setMoveDate} />
                )}
                <Pill tone="soft" label="Volver" disabled={busy} onPress={() => (moveDate ? setMoveDate(null) : setMode("actions"))} />
              </>
            )}
            {problem ? (
              <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
                {problem}
              </Tx>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <Sub
      place="Administración"
      kicker="Panel de la barbería"
      title={day && day.date === day.today ? "Hoy" : shown ? capitalize(longDate(shown).split(" ")[0] ?? "") : "Hoy"}
      accent={shown ? `${parseKey(shown).day} de ${longDate(shown).split(" de ")[1] ?? ""}` : undefined}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void load().finally(() => setRefreshing(false));
      }}
    >
      <View style={{ flexDirection: "row", gap: 10 }}>
        {link("Clientes", <Users size={20} color={c.foreground} />, "/admin/clientes")}
        {link("Mensajes", <MessageCircle size={20} color={c.foreground} />, "/admin/mensajes", day?.unreadChats)}
        {link("Escanear QR", <QrCode size={20} color={c.primary} />, "/admin/escaner")}
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {link("Servicios", <Scissors size={20} color={c.foreground} />, "/admin/servicios")}
        {link("Horarios", <Clock size={20} color={c.foreground} />, "/admin/horarios")}
        {link("Cupones", <Tag size={20} color={c.foreground} />, "/admin/cupones")}
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {link("Sorteos", <Gift size={20} color={c.foreground} />, "/admin/sorteos")}
        {link("Planes", <Crown size={20} color={c.foreground} />, "/admin/planes")}
        {link("Portada", <Images size={20} color={c.foreground} />, "/admin/portada")}
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {link("Estadísticas", <ChartColumn size={20} color={c.foreground} />, "/admin/estadisticas")}
        {link("Enviar aviso", <Megaphone size={20} color={c.foreground} />, "/admin/avisos")}
      </View>

      {!day ? (
        <Panel>
          {failed ? (
            <>
              <Tx size={15}>No se pudo cargar el día.</Tx>
              <Pill tone="soft" label="Reintentar" onPress={() => void load()} />
            </>
          ) : (
            <Skeleton lines={4} />
          )}
        </Panel>
      ) : (
        <>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Panel tone="ink" gap={2} padding={16}>
              <Tx size={11} ls={0.14} upper color={alpha(c.background, 0.6)}>
                Citas
              </Tx>
              <Tx font="black" size={36} lh={1.1} color={c.background}>
                {day.count}
              </Tx>
            </Panel>
            <View style={{ flex: 1 }}>
              <Panel gap={2} padding={16}>
                <Tx size={11} ls={0.14} upper color={c.mutedForeground}>
                  Ingresos del día
                </Tx>
                <Tx font="black" size={36} lh={1.1} color={c.primary}>
                  {euro(day.revenue)}
                </Tx>
              </Panel>
            </View>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Día anterior" className="active:opacity-60" style={{ width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: alpha(c.foreground, 0.2), backgroundColor: c.card }} onPress={() => go(shift(day.date, -1))}>
              <ChevronLeft size={20} color={c.foreground} />
            </Pressable>
            <View style={{ flex: 1, alignItems: "center" }}>
              <Tx font="bodyStrong" size={15}>
                {capitalize(longDate(day.date))}
              </Tx>
              {day.date !== day.today ? (
                <Pressable accessibilityRole="button" className="active:opacity-60" style={{ minHeight: 44, justifyContent: "center" }} onPress={() => go(day.today)}>
                  <Tx font="bodyStrong" size={12} ls={0.08} upper color={c.primary}>
                    Volver a hoy
                  </Tx>
                </Pressable>
              ) : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Día siguiente" className="active:opacity-60" style={{ width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: alpha(c.foreground, 0.2), backgroundColor: c.card }} onPress={() => go(shift(day.date, 1))}>
              <ChevronRight size={20} color={c.foreground} />
            </Pressable>
          </View>

          <Label icon={<Calendar size={16} color={c.primary} />}>Citas del día</Label>
          {day.bookings.length === 0 ? (
            <Panel>
              <Tx size={15} color={c.mutedForeground}>
                No hay citas este día.
              </Tx>
            </Panel>
          ) : (
            <View style={{ gap: 8 }}>{day.bookings.map(bookingCard)}</View>
          )}

          <Panel gap={12}>
            <Label icon={day.closure.active ? <Ban size={16} color={c.primary} /> : <Store size={16} color={c.primary} />}>Cierre temporal</Label>
            <Tx size={14} color={c.mutedForeground}>
              {day.closure.active ? "Ahora mismo nadie puede reservar." : "Las reservas están abiertas. Al activarlo, nadie podrá reservar hasta que lo desactives."}
            </Tx>
            {day.closure.active ? (
              <>
                <Tx size={14}>Motivo: {day.closure.reason}</Tx>
                <Pill label="Volver a abrir las reservas" busy={busy && !open} onPress={() => void act(() => setAdminClosure({ active: false, reason: day.closure.reason }), "DIEGCUTZ vuelve a estar abierto.")} />
              </>
            ) : (
              <>
                <Field label="Motivo del cierre" placeholder="Vacaciones, formación…" maxLength={300} value={reason} onChangeText={setReason} />
                <Pill tone="ink" label="Activar cierre temporal" disabled={!reason.trim()} busy={busy && !open} onPress={() => void act(() => setAdminClosure({ active: true, reason: reason.trim() }), "Cierre temporal activado.")} />
              </>
            )}
            {problem && !open ? (
              <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
                {problem}
              </Tx>
            ) : null}
          </Panel>
        </>
      )}
    </Sub>
  );
}
