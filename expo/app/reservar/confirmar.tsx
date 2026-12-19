import { Redirect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action, BOTTOM_BAR, BottomBar, ListSkeleton, LoadFailed } from "@/components/dc/Action";
import { T } from "@/components/dc/T";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { apiMessage, apiStatus } from "@/lib/api-errors";
import { createBooking, quoteBooking, type QuoteBookingOutput } from "@/lib/api.gen";
import { finishDraft, setDraft, useDraft } from "@/lib/booking-draft";
import { capitalize, longDate, price } from "@/lib/format";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { fonts, space, useThemeColors } from "@/lib/theme";

export default function ConfirmScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const toast = useToast();
  const draft = useDraft();
  const { ready, signedIn, me } = useAccount();
  const [quote, setQuote] = useState<QuoteBookingOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [code, setCode] = useState(draft.couponCode);
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const selection = { packId: draft.packId, serviceIds: draft.serviceIds, addonIds: draft.addonIds };

  const loadQuote = useCallback(
    (couponCode: string) => {
      setFailed(false);
      setChecking(true);
      return quoteBooking({ ...selection, ...(couponCode ? { couponCode } : {}) })
        .then((next) => {
          setQuote(next);
          setDraft({ couponCode: next.coupon?.valid ? next.coupon.code : "" });
        })
        .catch(() => setFailed(true))
        .finally(() => setChecking(false));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft.packId, draft.serviceIds, draft.addonIds],
  );

  useEffect(() => {
    if (signedIn && !draft.confirmed) void loadQuote(draft.couponCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, loadQuote]);

  if (ready && !signedIn) return <Redirect href={{ pathname: "/acceso", params: { next: "reserva" } }} />;
  if (!draft.date || !draft.time) return draft.confirmed ? null : <Redirect href="/reservar" />;
  const { date, time } = draft;
  const restricted = me?.restrictedUntil ? new Date(me.restrictedUntil) > new Date() : false;
  const playlist = draft.playlistUrl.trim();
  const playlistValid = !playlist || /^https?:\/\/\S+$/i.test(playlist);

  const confirm = async () => {
    setSending(true);
    setProblem(null);
    try {
      const booking = await createBooking({
        date,
        time,
        ...selection,
        ...(draft.couponCode ? { couponCode: draft.couponCode } : {}),
        ...(playlist ? { playlistUrl: playlist } : {}),
      });
      success();
      finishDraft(booking);
      router.replace("/reservar/listo");
    } catch (error) {
      const status = apiStatus(error);
      const message = apiMessage(error);
      if (status === 409) {
        // Someone confirmed that hour first: back to the hours, with nothing else lost.
        setDraft({ time: null });
        toast.show({ message: "Esa hora acaba de ocuparse. Elige otra." });
        router.back();
      } else if (status === 423) {
        setProblem(`Ahora mismo no se aceptan reservas.${message ? ` ${message}` : ""}`);
      } else if ((status === 403 || status === 400) && message) {
        setProblem(message);
      } else {
        setProblem("No se pudo completar la reserva. Inténtalo de nuevo.");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <ScrollView
          {...keyboardScrollProps}
          contentContainerStyle={[
            readable,
            { paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + BOTTOM_BAR + space.group },
          ]}
        >
          <T kind="small">{capitalize(longDate(date))}</T>
          <View className="flex-row items-baseline gap-stack">
            <T kind="display" style={{ fontSize: 64, lineHeight: 76, letterSpacing: -2, fontVariant: ["tabular-nums"] }}>
              {time}
            </T>
            <T style={{ fontFamily: fonts.serifItalic }} className="text-[22px] text-primary">
              en DIEGCUTZ
            </T>
          </View>

          <View className="mt-group">
            {!quote ? (
              failed ? (
                <LoadFailed what="No hemos podido calcular el precio." onRetry={() => void loadQuote(draft.couponCode)} />
              ) : (
                <ListSkeleton rows={3} />
              )
            ) : (
              <>
                {quote.items.map((item, i) => (
                  <View key={`${item.label}${i}`}>
                    {i > 0 ? <View className="h-hairline bg-border" /> : null}
                    <View className="min-h-[48px] flex-row items-center gap-inset">
                      <T className="flex-1">{item.label}</T>
                      <T style={{ fontVariant: ["tabular-nums"] }}>{price(item.price)}</T>
                    </View>
                  </View>
                ))}
                {quote.discount > 0 ? (
                  <View className="min-h-[48px] flex-row items-center gap-inset">
                    <T className="flex-1 text-primary">Cupón {quote.coupon?.code}</T>
                    <T className="text-primary" style={{ fontVariant: ["tabular-nums"] }}>
                      −{price(quote.discount)}
                    </T>
                  </View>
                ) : null}
                <View className="mt-stack flex-row items-baseline gap-inset">
                  <T kind="title" className="flex-1">
                    Total
                  </T>
                  <T kind="display" style={{ fontVariant: ["tabular-nums"] }}>
                    {price(quote.total)}
                  </T>
                </View>
                <T kind="small" className="mt-inline">
                  Se paga en la barbería, el día de la cita.
                </T>

                <T kind="strong" className="mt-group">
                  Cupón
                </T>
                <View className="mt-stack flex-row items-center gap-stack">
                  <Input
                    accessibilityLabel="Código de cupón"
                    className="flex-1 bg-card"
                    style={{ fontFamily: fonts.body }}
                    placeholder="Si tienes uno"
                    placeholderTextColor={colors.mutedForeground}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    value={code}
                    onChangeText={setCode}
                    returnKeyType="done"
                    onSubmitEditing={() => void loadQuote(code.trim())}
                  />
                  <Action
                    label={quote.coupon?.valid ? "Quitar" : "Aplicar"}
                    tone="quiet"
                    busy={checking}
                    disabled={!quote.coupon?.valid && !code.trim()}
                    onPress={() => {
                      if (quote.coupon?.valid) {
                        setCode("");
                        void loadQuote("");
                      } else void loadQuote(code.trim());
                    }}
                  />
                </View>
                {quote.coupon ? (
                  <T kind="small" className={quote.coupon.valid ? "mt-stack text-foreground" : "mt-stack text-destructive"}>
                    {quote.coupon.message}
                  </T>
                ) : null}

                <T kind="strong" className="mt-group">
                  Tu música
                </T>
                <Input
                  accessibilityLabel="Enlace a tu playlist"
                  className="mt-stack bg-card"
                  style={{ fontFamily: fonts.body }}
                  placeholder="Enlace de Spotify o YouTube (opcional)"
                  placeholderTextColor={colors.mutedForeground}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  textContentType="URL"
                  value={draft.playlistUrl}
                  onChangeText={(playlistUrl) => setDraft({ playlistUrl })}
                />
                {!playlistValid ? (
                  <T kind="small" className="mt-stack text-destructive">
                    El enlace debe empezar por https://
                  </T>
                ) : null}

                {restricted ? (
                  <T className="mt-group text-destructive">Tu cuenta está temporalmente restringida y no puede reservar todavía.</T>
                ) : null}
                {problem ? (
                  <T accessibilityLiveRegion="polite" className="mt-group text-destructive">
                    {problem}
                  </T>
                ) : null}
              </>
            )}
          </View>
        </ScrollView>
        {quote ? (
          <BottomBar>
            <Action
              label="Confirmar reserva"
              className="flex-1"
              busy={sending}
              disabled={restricted || !playlistValid || checking}
              onPress={() => void confirm()}
            />
          </BottomBar>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}
