import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, View } from "react-native";

import { DayPicker, TimePicker } from "@/components/dc/booking/pickers";
import { Field } from "@/components/dc/Field";
import { Calendar, Clock, Package, RotateCcw, Star, TriangleAlert, WhatsApp, X } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Label, Panel, Skeleton, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useToast } from "@/components/ui/Toast";
import { apiMessage, apiStatus } from "@/lib/api-errors";
import { cancelBooking, getAvailability, getBookingCatalog, rateBooking, rescheduleBooking, type GetAvailabilityOutput } from "@/lib/api.gen";
import { setDraft } from "@/lib/booking-draft";
import { refreshMyBookings, useMyBookings } from "@/lib/bookings";
import { capitalize, euro, longDate, parseKey } from "@/lib/format";
import { success, tick } from "@/lib/haptics";
import { alpha, useThemeColors } from "@/lib/theme";

export default function BookingScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loaded, upcoming, past } = useMyBookings();
  const booking = upcoming.find((b) => b.id === id) ?? past.find((b) => b.id === id) ?? null;
  const isUpcoming = upcoming.some((b) => b.id === id);
  const [mode, setMode] = useState<"view" | "move" | "cancel">("view");
  const [days, setDays] = useState<GetAvailabilityOutput["days"] | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (!loaded) void refreshMyBookings();
  }, [loaded]);

  const fail = (error: unknown, fallback: string) => setProblem(apiMessage(error) || fallback);

  const startMove = () => {
    setProblem(null);
    setMode("move");
    setDate(null);
    setDays(null);
    getAvailability().then(({ days: next }) => setDays(next), () => setProblem("No se pudieron cargar los días libres."));
  };

  const move = async (time: string) => {
    if (!booking || !date) return;
    setBusy(true);
    setProblem(null);
    try {
      await rescheduleBooking({ id: booking.id, date, time });
      await refreshMyBookings();
      success();
      toast.show({ message: `Cita cambiada al ${longDate(date)} a las ${time.slice(0, 5)}.` });
      setMode("view");
    } catch (error) {
      if (apiStatus(error) === 409) startMove();
      fail(error, "No se pudo cambiar la cita. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!booking) return;
    setBusy(true);
    setProblem(null);
    try {
      await cancelBooking({ id: booking.id });
      await refreshMyBookings();
      toast.show({ message: "Reserva cancelada." });
      router.back();
    } catch (error) {
      fail(error, "No se pudo cancelar la reserva. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  const rate = async () => {
    if (!booking || !stars) return;
    setBusy(true);
    setProblem(null);
    try {
      await rateBooking({ bookingId: booking.id, rating: stars, ...(comment.trim() ? { comment: comment.trim() } : {}) });
      await refreshMyBookings();
      success();
      toast.show({ message: "¡Gracias por tu valoración!" });
    } catch (error) {
      fail(error, "No se pudo enviar la valoración. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  // The same services again: the catalog says which of them is the pack, a service or an extra.
  const repeat = async () => {
    if (!booking) return;
    setBusy(true);
    try {
      const catalog = await getBookingCatalog();
      const has = (list: { id: string; comingSoon: boolean }[]) => list.filter((x) => booking.serviceIds.includes(x.id) && !x.comingSoon).map((x) => x.id);
      setDraft({ packId: has(catalog.packs)[0] ?? null, serviceIds: has(catalog.services), addonIds: has(catalog.addons), freeCut: false, date: null, time: null });
      router.dismissTo("/reservar");
    } catch {
      setProblem("No se pudo preparar la reserva. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  const day = date ? days?.find((d) => d.date === date) : null;

  return (
    <Sub place="Tus reservas" kicker="Detalle de reserva" title={booking ? capitalize(longDate(booking.date)) : "Tu cita"} accent={booking ? `a las ${booking.time.slice(0, 5)}` : undefined}>
      {!booking ? (
        <Panel>{loaded ? <Tx size={15}>Esta cita ya no está en tu lista.</Tx> : <Skeleton />}</Panel>
      ) : (
        <>
          <Panel gap={14}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Calendar size={16} color={c.primary} />
              <Tx font="bodyStrong" size={14}>
                {capitalize(longDate(booking.date))} de {parseKey(booking.date).year}
              </Tx>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Clock size={16} color={c.mutedForeground} />
              <Tx size={15}>{booking.time.slice(0, 5)}</Tx>
            </View>
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Package size={14} color={c.mutedForeground} />
                <Tx size={14} color={c.mutedForeground}>
                  Servicios
                </Tx>
              </View>
              {booking.services.map((service) => (
                <Tx key={service} size={14}>
                  {service}
                </Tx>
              ))}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border }}>
              <Tx size={15} color={c.mutedForeground}>
                Total
              </Tx>
              <Tx font="bodyBold" size={20} color={c.primary}>
                {euro(booking.total)}
              </Tx>
            </View>
            {booking.rating ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border }}>
                <Star size={16} color={c.primary} fill={c.primary} />
                <Tx font="bodyMedium" size={15}>
                  {booking.rating}/5
                </Tx>
                {booking.ratingComment ? (
                  <Tx size={14} color={c.mutedForeground} style={{ flex: 1 }}>
                    “{booking.ratingComment}”
                  </Tx>
                ) : null}
              </View>
            ) : null}
          </Panel>

          {isUpcoming && mode === "view" ? (
            booking.canChange ? (
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Pill tone="soft" label="Reubicar" icon={<RotateCcw size={15} color={c.foreground} />} style={{ flex: 1 }} onPress={startMove} />
                <Pill tone="ink" label="Cancelar" icon={<X size={15} color={c.background} />} style={{ flex: 1 }} onPress={() => setMode("cancel")} />
              </View>
            ) : (
              <View style={{ flexDirection: "row", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: alpha(c.warning, 0.35), backgroundColor: alpha(c.warning, 0.07) }}>
                <TriangleAlert size={20} color={c.warning} />
                <View style={{ flex: 1, gap: 8 }}>
                  <Tx size={14}>Solo puedes cambiar o cancelar una reserva con al menos 48 horas de antelación. Si no puedes venir, escríbenos.</Tx>
                  <Pill tone="soft" label="Escribir por WhatsApp" icon={<WhatsApp size={16} color={c.foreground} />} onPress={() => void Linking.openURL("https://wa.me/34641637576")} />
                </View>
              </View>
            )
          ) : null}

          {mode === "cancel" ? (
            <Panel>
              <Tx font="displayBold" size={16}>
                ¿Cancelar esta reserva?
              </Tx>
              <Tx size={14} color={c.mutedForeground}>
                La hora quedará libre para otra persona. No se puede deshacer.
              </Tx>
              <Pill tone="ink" label="Sí, cancelar la reserva" busy={busy} onPress={() => void cancel()} />
              <Pill tone="soft" label="Mantener la reserva" disabled={busy} onPress={() => setMode("view")} />
            </Panel>
          ) : null}

          {mode === "move" ? (
            <>
              <Label icon={<RotateCcw size={16} color={c.primary} />}>{date ? "Elige la nueva hora" : "Elige el nuevo día"}</Label>
              {!days ? (
                <Panel>
                  <Skeleton />
                </Panel>
              ) : day ? (
                <View style={{ opacity: busy ? 0.5 : 1 }} pointerEvents={busy ? "none" : "auto"}>
                  <TimePicker day={day} selected={null} onSelect={(time) => void move(time)} />
                </View>
              ) : (
                <DayPicker days={days} today={days[0]?.date ?? ""} selected={date} onSelect={setDate} />
              )}
              <View style={{ flexDirection: "row", gap: 10 }}>
                {date ? <Pill tone="soft" label="Otro día" style={{ flex: 1 }} disabled={busy} onPress={() => setDate(null)} /> : null}
                <Pill tone="soft" label="No cambiar" style={{ flex: 1 }} disabled={busy} onPress={() => setMode("view")} />
              </View>
            </>
          ) : null}

          {!isUpcoming && !booking.rating ? (
            <Panel gap={14}>
              <Label icon={<Star size={16} color={c.primary} />}>Valora tu visita</Label>
              <View accessibilityRole="radiogroup" accessibilityLabel="Valoración" style={{ flexDirection: "row", justifyContent: "center" }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable
                    key={n}
                    accessibilityRole="radio"
                    accessibilityLabel={`${n} de 5`}
                    aria-checked={stars === n}
                    className="active:opacity-60"
                    style={{ width: 52, height: 52, alignItems: "center", justifyContent: "center" }}
                    onPress={() => {
                      tick();
                      setStars(n);
                    }}
                  >
                    <Star size={34} color={n <= stars ? c.primary : c.border} fill={n <= stars ? c.primary : "transparent"} />
                  </Pressable>
                ))}
              </View>
              <Field label="Comentario (opcional)" placeholder="Cuéntanos qué tal" multiline maxLength={500} value={comment} onChangeText={setComment} />
              <Pill label="Enviar valoración" disabled={!stars} busy={busy} onPress={() => void rate()} />
            </Panel>
          ) : null}

          {!isUpcoming && booking.serviceIds.length > 0 ? (
            <Pill tone="soft" label="Repetir esta reserva" icon={<RotateCcw size={15} color={c.foreground} />} disabled={busy} onPress={() => void repeat()} />
          ) : null}

          {problem ? (
            <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
              {problem}
            </Tx>
          ) : null}
        </>
      )}
    </Sub>
  );
}
