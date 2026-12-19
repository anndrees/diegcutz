import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action, BOTTOM_BAR, BottomBar, ListSkeleton, LoadFailed } from "@/components/dc/Action";
import { T } from "@/components/dc/T";
import { useAccount } from "@/lib/account";
import { getAvailability, type GetAvailabilityOutput } from "@/lib/api.gen";
import { setDraft, useDraft } from "@/lib/booking-draft";
import { capitalize, dateKey, longDate, MONTHS, parseKey } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Day = GetAvailabilityOutput["days"][number];
const WEEK = ["L", "M", "X", "J", "V", "S", "D"];

export default function DateScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const draft = useDraft();
  const { signedIn } = useAccount();
  const [days, setDays] = useState<Day[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [month, setMonth] = useState<{ year: number; month: number } | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    getAvailability().then(
      ({ days: next }) => {
        setDays(next);
        // A slot taken while the person was away is dropped, so they never confirm a busy hour.
        const chosen = next.find((d) => d.date === draft.date)?.slots.find((s) => s.time === draft.time);
        if (draft.time && !chosen?.free) setDraft({ time: null });
      },
      () => setFailed(true),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Other people book too: the hours are read again each time the screen comes back.
  useFocusEffect(load);

  const byDate = useMemo(() => new Map((days ?? []).map((d) => [d.date, d])), [days]);
  const first = days?.[0] ? parseKey(days[0].date) : null;
  const last = days?.length ? parseKey(days[days.length - 1]!.date) : null;
  const shown = month ?? (draft.date ? parseKey(draft.date) : first);
  const selectedDay = draft.date ? byDate.get(draft.date) : undefined;

  const cells = useMemo(() => {
    if (!shown) return [];
    const lead = (new Date(shown.year, shown.month, 1).getDay() + 6) % 7; // Monday first
    const count = new Date(shown.year, shown.month + 1, 0).getDate();
    return [...Array.from({ length: lead }, () => null), ...Array.from({ length: count }, (_, i) => i + 1)];
  }, [shown]);

  const step = (delta: number) => {
    if (!shown) return;
    tick();
    const next = new Date(shown.year, shown.month + delta, 1);
    setMonth({ year: next.getFullYear(), month: next.getMonth() });
  };
  const index = (m: { year: number; month: number } | null) => (m ? m.year * 12 + m.month : 0);
  const canGoBack = index(shown) > index(first);
  const canGoOn = index(shown) < index(last);

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={[
          readable,
          { paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + BOTTOM_BAR + space.group },
        ]}
      >
        {!days || !shown ? (
          failed ? (
            <LoadFailed what="No hemos podido traer los días libres." onRetry={load} />
          ) : (
            <ListSkeleton />
          )
        ) : (
          <>
            <View className="flex-row items-center">
              <T kind="title" accessibilityRole="header" className="flex-1">
                {capitalize(MONTHS[shown.month] ?? "")} {shown.year}
              </T>
              {[-1, 1].map((delta) => {
                const enabled = delta < 0 ? canGoBack : canGoOn;
                return (
                  <Pressable
                    key={delta}
                    accessibilityRole="button"
                    accessibilityLabel={delta < 0 ? "Mes anterior" : "Mes siguiente"}
                    accessibilityState={{ disabled: !enabled }}
                    disabled={!enabled}
                    className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
                    style={{ opacity: enabled ? 1 : 0.3 }}
                    onPress={() => step(delta)}
                  >
                    <SymbolView {...symbolProps(delta < 0 ? "chevron.left" : "chevron.right")} size={20} tintColor={colors.foreground} />
                  </Pressable>
                );
              })}
            </View>

            <View className="mt-item flex-row">
              {WEEK.map((label, i) => (
                <View key={i} className="flex-1 items-center">
                  <T kind="small" className="text-[13px]">
                    {label}
                  </T>
                </View>
              ))}
            </View>
            <View className="mt-stack flex-row flex-wrap">
              {cells.map((day, i) => {
                if (day === null) return <View key={`e${i}`} style={{ width: `${100 / 7}%` }} />;
                const key = dateKey(shown.year, shown.month, day);
                const info = byDate.get(key);
                const bookable = !!info && (info.state === "open" || info.state === "few");
                const selected = draft.date === key;
                return (
                  <View key={key} className="items-center py-inline" style={{ width: `${100 / 7}%` }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${longDate(key)}${
                        !info || info.state === "closed" ? ", cerrado" : info.state === "full" ? ", completo" : info.state === "few" ? ", últimas horas" : ""
                      }`}
                      aria-selected={selected}
                      aria-disabled={!bookable}
                      disabled={!bookable}
                      className={cn(
                        "h-[44px] w-[44px] items-center justify-center rounded-control active:opacity-60",
                        selected ? "bg-foreground" : bookable ? "bg-card" : "",
                      )}
                      onPress={() => {
                        tick();
                        setDraft({ date: key, time: null });
                      }}
                    >
                      <T
                        kind="strong"
                        className={cn(selected ? "text-card" : bookable ? "text-foreground" : "text-muted-foreground")}
                        style={{ opacity: bookable || selected ? 1 : 0.45, fontVariant: ["tabular-nums"] }}
                      >
                        {day}
                      </T>
                      {info?.state === "few" && !selected ? (
                        <View className="absolute bottom-[5px] h-[4px] w-[4px] rounded-full bg-primary" />
                      ) : null}
                    </Pressable>
                  </View>
                );
              })}
            </View>
            <View className="mt-stack flex-row items-center gap-stack">
              <View className="h-[4px] w-[4px] rounded-full bg-primary" />
              <T kind="small" className="text-[13px]">
                Quedan pocas horas
              </T>
            </View>

            <T kind="title" accessibilityRole="header" className="mt-group">
              {selectedDay ? capitalize(longDate(selectedDay.date)) : "Elige un día"}
            </T>
            {selectedDay ? (
              <View className="mt-item flex-row flex-wrap gap-stack">
                {selectedDay.slots.map((slot) => {
                  const selected = draft.time === slot.time;
                  return (
                    <Pressable
                      key={slot.time}
                      accessibilityRole="button"
                      accessibilityLabel={`${slot.time}${slot.free ? "" : ", ocupada"}`}
                      aria-selected={selected}
                      aria-disabled={!slot.free}
                      disabled={!slot.free}
                      className={cn(
                        "min-h-[48px] min-w-[96px] items-center justify-center rounded-control px-inset active:opacity-60",
                        selected ? "bg-primary" : slot.free ? "bg-card" : "bg-muted",
                      )}
                      style={{ opacity: slot.free ? 1 : 0.5 }}
                      onPress={() => {
                        tick();
                        setDraft({ time: slot.time });
                      }}
                    >
                      <T
                        kind="strong"
                        className={selected ? "text-primary-foreground" : slot.free ? "text-foreground" : "text-muted-foreground"}
                        style={{ fontVariant: ["tabular-nums"], textDecorationLine: slot.free ? "none" : "line-through" }}
                      >
                        {slot.time}
                      </T>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <T kind="small" className="mt-stack">
                Los días en gris están cerrados o completos.
              </T>
            )}
          </>
        )}
      </ScrollView>
      {days ? (
        <BottomBar>
          <Action
            label={draft.date && draft.time ? `Continuar · ${draft.time}` : "Elige día y hora"}
            disabled={!draft.date || !draft.time}
            className="flex-1"
            onPress={() =>
              signedIn ? router.push("/reservar/confirmar") : router.push({ pathname: "/acceso", params: { next: "reserva" } })
            }
          />
        </BottomBar>
      ) : null}
    </View>
  );
}
