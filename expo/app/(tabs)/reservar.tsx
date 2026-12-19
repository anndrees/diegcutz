import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, type ScrollViewInstance, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { DayPicker, TimePicker } from "@/components/dc/booking/pickers";
import { ConfirmStep, selectionLines, ServicesStep } from "@/components/dc/booking/steps";
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Screen } from "@/components/dc/Screen";
import { Tx } from "@/components/dc/Tx";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { apiMessage, apiStatus } from "@/lib/api-errors";
import { refreshMyBookings } from "@/lib/bookings";
import {
  createBooking,
  getAvailability,
  getBookingCatalog,
  quoteBooking,
  type GetAvailabilityOutput,
  type GetBookingCatalogOutput,
  type QuoteBookingOutput,
} from "@/lib/api.gen";
import { finishDraft, reconcileDraftAvailability, setDraft, useDraft } from "@/lib/booking-draft";
import { capitalize, dayMonth, euro, longDate } from "@/lib/format";
import { success, tick } from "@/lib/haptics";
import { READABLE_WIDTH } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { alpha, useThemeColors } from "@/lib/theme";

const STEPS = ["Fecha", "Hora", "Servicios", "Confirmar"] as const;

/** The website's mobile booking: four steps under one sticky bar of progress and summary, Atrás and Siguiente above the tabs. */
export default function BookingScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const toast = useToast();
  const draft = useDraft();
  const { signedIn, me } = useAccount();
  const scroll = useRef<ScrollViewInstance>(null);
  const [step, setStep] = useState(0);
  const [days, setDays] = useState<GetAvailabilityOutput["days"] | null>(null);
  const [catalog, setCatalog] = useState<GetBookingCatalogOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [quote, setQuote] = useState<QuoteBookingOutput | null>(null);
  const [code, setCode] = useState(draft.couponCode);
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    Promise.all([getAvailability(), getBookingCatalog()]).then(
      ([availability, nextCatalog]) => {
        setDays(availability.days);
        setCatalog(nextCatalog);
        // An hour taken while the person was away is dropped, so they never confirm a busy one.
        reconcileDraftAvailability(availability.days);
      },
      () => setFailed(true),
    );
  }, []);
  // Other people book too: days and hours are read again each time the screen comes back.
  useFocusEffect(load);

  const hasServices = draft.freeCut || !!draft.packId || draft.serviceIds.length > 0;
  const reached = !draft.date ? 0 : !draft.time ? 1 : !hasServices ? 2 : 3;
  const at = Math.min(step, reached);
  const goTo = (next: number) => {
    setOpen(false);
    setProblem(null);
    setStep(Math.max(0, Math.min(next, reached)));
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const selection = { packId: draft.freeCut ? null : draft.packId, serviceIds: draft.serviceIds, addonIds: draft.addonIds };
  const selectionKey = JSON.stringify([selection, draft.freeCut]);
  const loadQuote = useCallback(
    (couponCode: string) => {
      setChecking(true);
      return quoteBooking({ ...selection, ...(draft.freeCut ? { freeCut: true } : couponCode ? { couponCode } : {}) })
        .then((next) => {
          setQuote(next);
          setDraft({ couponCode: next.coupon?.valid ? next.coupon.code : "" });
        })
        .catch(() => setQuote(null))
        .finally(() => setChecking(false));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectionKey],
  );
  // The server prices the selection once the person is known; until then the catalog's prices are shown.
  useEffect(() => {
    if (at === 3 && signedIn) void loadQuote(draft.couponCode);
    else setQuote(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, signedIn, loadQuote]);

  const lines = selectionLines(catalog, draft);
  const total = quote && at === 3 ? quote.total : lines.reduce((sum, l) => sum + l.price, 0);
  const count = (draft.packId ? 1 : 0) + draft.serviceIds.length + draft.addonIds.length;
  const selectedDay = days?.find((d) => d.date === draft.date);
  const restricted = me?.restrictedUntil ? new Date(me.restrictedUntil) > new Date() : false;
  const playlist = draft.playlistUrl.trim();
  const playlistValid = !playlist || /^https?:\/\/\S+$/i.test(playlist);
  const signIn = () => router.push({ pathname: "/acceso", params: { next: "reserva" } });

  const confirm = async () => {
    if (!draft.date || !draft.time) return;
    setSending(true);
    setProblem(null);
    try {
      const booking = await createBooking({
        date: draft.date,
        time: draft.time,
        ...selection,
        ...(draft.freeCut ? { freeCut: true } : draft.couponCode ? { couponCode: draft.couponCode } : {}),
        ...(playlist ? { playlistUrl: playlist } : {}),
      });
      success();
      void refreshMyBookings();
      finishDraft(booking);
      setStep(0);
      setCode("");
      router.push("/listo");
    } catch (error) {
      const status = apiStatus(error);
      const message = apiMessage(error);
      if (status === 409) {
        // Someone confirmed that hour first: back to the hours, with nothing else lost.
        setDraft({ time: null });
        load();
        setStep(1);
        toast.show({ message: "Esa hora acaba de ocuparse. Elige otra." });
      } else if (status === 423) setProblem(`Ahora mismo no se aceptan reservas.${message ? ` ${message}` : ""}`);
      else if ((status === 403 || status === 400) && message) setProblem(message);
      else setProblem("No se pudo completar la reserva. Inténtalo de nuevo.");
    } finally {
      setSending(false);
    }
  };

  const closed = catalog?.closure.active ?? false;
  const column = { width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" } as const;
  const canNext = at === 0 ? !!draft.date : at === 1 ? !!draft.time : at === 2 ? hasServices && playlistValid : false;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Screen>
      <ScrollView
        ref={scroll}
        {...keyboardScrollProps}
        stickyHeaderIndices={[1]}
        onScrollBeginDrag={() => setOpen(false)}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <View style={[column, { paddingHorizontal: 16, paddingTop: 12 }]}>
          <Tx accessibilityRole="header" font="displayMedium" size={10.4} lh={1.3} ls={0.14} upper color={c.primary}>
            Reserva online- Configura tu cita
          </Tx>
        </View>

        <View style={{ backgroundColor: c.background, borderTopWidth: 1, borderTopColor: c.foreground, borderBottomWidth: 1, borderBottomColor: c.border, boxShadow: `0 12px 28px -20px ${alpha(c.foreground, 0.3)}` }}>
          <View style={[column, { paddingHorizontal: 16 }]}>
            <View style={{ flexDirection: "row" }}>
              {STEPS.map((label, i) => {
                const active = i === at;
                const done = i < at || (i < reached && !active);
                const can = i <= reached;
                return (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    accessibilityLabel={`Paso ${i + 1}: ${label}`}
                    aria-selected={active}
                    aria-disabled={!can}
                    disabled={!can}
                    style={{ flex: 1, minHeight: 53, alignItems: "center", justifyContent: "center", gap: 4, borderBottomWidth: 2, borderBottomColor: active ? c.primary : c.border }}
                    onPress={() => {
                      tick();
                      goTo(i);
                    }}
                  >
                    <View style={{ width: 21.6, height: 21.6, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: active ? c.primary : alpha(c.foreground, 0.05) }}>
                      {done ? (
                        <Check size={11} color={c.primary} strokeWidth={2.5} />
                      ) : (
                        <Tx font="displayBold" size={9.6} lh={1.2} color={active ? c.background : c.mutedForeground}>
                          0{i + 1}
                        </Tx>
                      )}
                    </View>
                    <Tx font="bodyStrong" size={10.5} lh={1.3} ls={0.04} upper color={active || done ? c.primary : c.mutedForeground}>
                      {label}
                    </Tx>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              accessibilityRole="button"
              aria-expanded={open}
              accessibilityLabel={`Tu cita: ${draft.date ? longDate(draft.date) : "sin día"}${draft.time ? `, ${draft.time}` : ""}. ${count} servicios. Total ${euro(total)}`}
              style={{ minHeight: 54, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 }}
              onPress={() => setOpen((o) => !o)}
            >
              <View style={{ flex: 1 }}>
                <Tx font="bodyBold" size={12.5} lh={1.3} ls={0.03}>
                  {draft.date ? `${dayMonth(draft.date)}${draft.time ? ` · ${draft.time.slice(0, 5)}` : ""}` : "Tu Cita"}
                </Tx>
                <Tx size={10} lh={1.3} ls={0.04} color={c.mutedForeground}>
                  {count ? `${count} ${count === 1 ? "servicio" : "servicios"}` : "Sin servicios elegidos"}
                </Tx>
              </View>
              <Tx font="black" size={20} lh={1.2} color={c.primary}>
                {euro(total)}
              </Tx>
              <View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}>
                <ChevronDown size={16} color={c.foreground} />
              </View>
            </Pressable>
            {open ? (
              <View style={{ paddingBottom: 16, gap: 12 }}>
                {[
                  { label: "Fecha", value: draft.date ? capitalize(longDate(draft.date)) : "Sin elegir", step: 0 },
                  { label: "Hora", value: draft.time ? draft.time.slice(0, 5) : "Sin elegir", step: 1 },
                  { label: "Servicios", value: lines.length ? lines.map((l) => `${l.label} (${euro(l.price)})`).join("\n") : "Sin elegir", step: 2 },
                ].map((row) => (
                  <View key={row.label} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: c.border }}>
                    <View style={{ flex: 1 }}>
                      <Tx font="bodyStrong" size={10.4} ls={0.08} upper color={c.mutedForeground}>
                        {row.label}
                      </Tx>
                      <Tx font="bodyMedium" size={14}>
                        {row.value}
                      </Tx>
                    </View>
                    {row.step <= reached && row.step !== at ? (
                      <Pressable accessibilityRole="button" accessibilityLabel={`Cambiar ${row.label.toLowerCase()}`} hitSlop={12} className="active:opacity-60" style={{ minHeight: 44, justifyContent: "center" }} onPress={() => goTo(row.step)}>
                        <Tx font="bodyStrong" size={10.4} ls={0.08} upper color={c.primary}>
                          Cambiar
                        </Tx>
                      </Pressable>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </View>

        <View style={[column, { paddingHorizontal: 16, paddingTop: 16 }]}>
          {closed ? (
            <View style={{ borderWidth: 1, borderColor: c.foreground, borderRadius: 20, padding: 20, gap: 10 }}>
              <Tx font="black" size={25.6} lh={1.1}>
                Cerrado{" "}
                <Tx font="serifItalic" size={25.6} lh={1.1} color={c.primary}>
                  por ahora.
                </Tx>
              </Tx>
              <Tx size={15} color={c.mutedForeground}>
                {catalog?.closure.reason || "Ahora mismo no se pueden hacer reservas. Vuelve a mirar pronto."}
              </Tx>
            </View>
          ) : !days || !catalog ? (
            failed ? (
              <View style={{ borderWidth: 1, borderColor: c.foreground, borderRadius: 20, padding: 20, gap: 12, alignItems: "flex-start" }}>
                <Tx font="black" size={22}>
                  No se pudo cargar
                </Tx>
                <Tx size={15} color={c.mutedForeground}>
                  No hemos podido traer los días y servicios.
                </Tx>
                <Pill label="Reintentar" tone="soft" onPress={load} />
              </View>
            ) : (
              <View accessibilityLabel="Cargando" style={{ borderWidth: 1, borderColor: alpha(c.foreground, 0.2), borderRadius: 20, padding: 16, gap: 16 }}>
                <View className="bg-muted" style={{ height: 14, width: "30%", borderRadius: 6 }} />
                <View className="bg-muted" style={{ height: 28, width: "75%", borderRadius: 8 }} />
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {[0, 1, 2, 3].map((i) => (
                    <View key={i} className="bg-muted" style={{ width: 70, height: 99, borderRadius: 16 }} />
                  ))}
                </View>
              </View>
            )
          ) : (
            <Animated.View key={at} entering={FadeIn.duration(280)}>
              {at === 0 ? (
                <DayPicker
                  days={days}
                  today={days[0]?.date ?? ""}
                  selected={draft.date}
                  onSelect={(date) => {
                    setDraft({ date, time: draft.date === date ? draft.time : null });
                    setStep(1);
                    scroll.current?.scrollTo({ y: 0, animated: false });
                  }}
                />
              ) : at === 1 && selectedDay ? (
                <TimePicker
                  day={selectedDay}
                  selected={draft.time}
                  onSelect={(time) => {
                    setDraft({ time });
                    setStep(2);
                    scroll.current?.scrollTo({ y: 0, animated: false });
                  }}
                />
              ) : at === 2 ? (
                <ServicesStep catalog={catalog} draft={draft} />
              ) : (
                <ConfirmStep
                  draft={draft}
                  lines={lines}
                  quote={quote}
                  signedIn={signedIn}
                  code={code}
                  onCode={setCode}
                  checking={checking}
                  onApply={(value) => {
                    if (!signedIn) return toast.show({ message: "Inicia sesión para aplicar tu código." });
                    void loadQuote(value);
                  }}
                  onSignIn={signIn}
                  problem={restricted ? "Tu cuenta está temporalmente restringida y no puede reservar todavía." : problem}
                />
              )}
            </Animated.View>
          )}
        </View>
      </ScrollView>

      {days && catalog && !closed ? (
        <View style={{ borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.background }}>
          <View style={[column, { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingVertical: 11 }]}>
            <Pill
              tone="outline"
              label="Atrás"
              disabled={at === 0}
              icon={<ChevronLeft size={16} color={c.foreground} />}
              style={{ flex: 1 }}
              onPress={() => goTo(at - 1)}
            />
            {at < 3 ? (
              <Pill label="Siguiente" disabled={!canNext} iconAfter={<ChevronRight size={16} color={c.primaryForeground} />} style={{ flex: 1 }} onPress={() => goTo(at + 1)} />
            ) : signedIn ? (
              <Pill label="Confirmar" busy={sending} disabled={restricted || checking} style={{ flex: 1 }} onPress={() => void confirm()} />
            ) : (
              <Pill tone="ink" label="Iniciar sesión" style={{ flex: 1 }} onPress={signIn} />
            )}
          </View>
        </View>
      ) : null}
  </Screen>
    </KeyboardAvoidingView>
  );
}
