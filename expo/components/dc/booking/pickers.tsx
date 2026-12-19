import { useMemo, useRef, useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import type { GetAvailabilityOutput } from "@/lib/api.gen";
import { capitalize, dateKey, longDate, MONTHS, parseKey, shortDay, shortMonth } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { alpha, useThemeColors } from "@/lib/theme";

import { CalendarDays, ChevronLeft, ChevronRight, Moon, Sun, Sunset } from "../icons";
import { Tx } from "../Tx";

export type Day = GetAvailabilityOutput["days"][number];
const DAY_W = 70;
const GAP = 8;
const LEGEND = [
  { state: "open", label: "Libre" },
  { state: "few", label: "Pocas" },
  { state: "full", label: "Lleno" },
  { state: "closed", label: "Cerrado" },
] as const;

export function Dashed({ color }: { color: string }) {
  return (
    <View style={{ height: 1, overflow: "hidden" }}>
      <View style={{ height: 2, borderWidth: 1, borderStyle: "dashed", borderColor: color }} />
    </View>
  );
}

/** The bordered sheet both pickers sit on. */
export function Sheet({ kicker, title, accent, side, children }: { kicker: string; title: string; accent: string; side?: React.ReactNode; children: React.ReactNode }) {
  const c = useThemeColors();
  return (
    <View style={{ borderWidth: 1, borderColor: c.foreground, borderRadius: 20, padding: 16, gap: 17.6, backgroundColor: c.background }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16 }}>
        <View>
          <Tx font="displayBold" size={11.2} lh={1.3} ls={0.18} upper color={c.primary}>
            {kicker}
          </Tx>
          <Tx accessibilityRole="header" accessibilityLabel={`${title} ${accent}`} font="black" size={25.6} lh={1.1} ls={-0.03} style={{ marginTop: 4 }}>
            {title}{" "}
            <Tx font="serifItalic" size={25.6} lh={1.1} color={c.primary}>
              {accent}
            </Tx>
          </Tx>
        </View>
        {side}
      </View>
      {children}
    </View>
  );
}

function useDots() {
  const c = useThemeColors();
  return (state: Day["state"]) => (state === "open" ? c.success : state === "few" ? c.few : state === "full" ? c.primary : alpha(c.foreground, 0.2));
}

export function DayPicker({ days, today, selected, onSelect }: { days: Day[]; today: string; selected: string | null; onSelect: (date: string) => void }) {
  const c = useThemeColors();
  const dot = useDots();
  const [mode, setMode] = useState<"strip" | "month">("strip");
  const first = days[0] ? parseKey(days[0].date) : null;
  const last = days.length ? parseKey(days[days.length - 1]!.date) : null;
  const [month, setMonth] = useState<{ year: number; month: number } | null>(null);
  const shown = month ?? (selected ? parseKey(selected) : first);
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const bookable = (d?: Day) => !!d && (d.state === "open" || d.state === "few");
  // The strip opens with the first bookable day second, the closed day before it still in view.
  const start = useRef(Math.max(0, days.findIndex((d) => bookable(d)) - 1)).current;

  const cells = useMemo(() => {
    if (!shown) return [];
    const lead = (new Date(shown.year, shown.month, 1).getDay() + 6) % 7;
    const count = new Date(shown.year, shown.month + 1, 0).getDate();
    return [...Array.from({ length: lead }, () => null), ...Array.from({ length: count }, (_, i) => i + 1)];
  }, [shown]);
  const index = (m: { year: number; month: number } | null) => (m ? m.year * 12 + m.month : 0);

  const dayButton = (key: string, info: Day | undefined, variant: "strip" | "cell") => {
    const state = info?.state ?? "closed";
    const ok = bookable(info);
    const on = selected === key;
    const free = info?.slots.filter((s) => s.free).length ?? 0;
    const { day } = parseKey(key);
    const small = (text: string) => (
      <Tx font="bodyBold" size={10} lh={1.3} ls={0.1} upper color={on ? alpha(c.background, 0.7) : alpha(c.foreground, 0.55)}>
        {text}
      </Tx>
    );
    return (
      <Pressable
        key={key}
        accessibilityRole="button"
        accessibilityLabel={`${longDate(key)}: ${ok ? `${free} horas libres` : state === "full" ? "completo" : "no disponible"}`}
        aria-selected={on}
        aria-disabled={!ok}
        disabled={!ok}
        style={[
          {
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
            borderWidth: 1,
            borderColor: on ? c.foreground : alpha(c.foreground, 0.15),
            backgroundColor: on ? c.foreground : c.background,
            opacity: ok ? 1 : 0.35,
            transform: [{ translateY: on ? -3 : 0 }],
            boxShadow: on ? `0 10px 24px -12px ${alpha(c.foreground, 0.7)}` : undefined,
          },
          variant === "strip" ? { width: DAY_W, height: 99, borderRadius: 16 } : { width: "100%", aspectRatio: 1, borderRadius: 12.8 },
        ]}
        onPress={() => {
          tick();
          onSelect(key);
        }}
      >
        {variant === "strip" ? small(shortDay(key)) : null}
        <Tx
          font="black"
          size={variant === "strip" ? 30.4 : 17}
          lh={1}
          ls={-0.04}
          color={on ? c.background : c.foreground}
          style={{ textDecorationLine: !ok && state === "full" ? "line-through" : "none", textDecorationColor: c.primary }}
        >
          {day}
        </Tx>
        {variant === "strip" ? small(shortMonth(key)) : null}
        <View style={{ width: 6.7, height: 6.7, borderRadius: 4, marginTop: 3, backgroundColor: dot(state) }} />
        {key === today ? (
          <View style={{ position: "absolute", top: variant === "strip" ? -9 : -7, alignSelf: "center", paddingHorizontal: 7, paddingVertical: 1.5, borderRadius: 999, backgroundColor: c.primary }}>
            <Tx font="bodyBold" size={variant === "strip" ? 8.8 : 8} lh={1.2} ls={0.1} upper color={c.background}>
              Hoy
            </Tx>
          </View>
        ) : null}
      </Pressable>
    );
  };

  return (
    <Sheet
      kicker="01 — Día"
      title={selected ? capitalize(longDate(selected).split(" ")[0] ?? "") : "¿Qué día"}
      accent={selected ? longDate(selected).split(" ").slice(1).join(" ") : "te viene bien?"}
      side={
        <View accessibilityRole="tablist" style={{ flexDirection: "row", padding: 4, borderRadius: 999, backgroundColor: alpha(c.foreground, 0.07) }}>
          {(["strip", "month"] as const).map((m) => (
            <Pressable
              key={m}
              accessibilityRole="tab"
              aria-selected={mode === m}
              className="active:opacity-70"
              style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14.4, borderRadius: 999, backgroundColor: mode === m ? c.foreground : "transparent" }}
              onPress={() => {
                tick();
                setMode(m);
              }}
            >
              {m === "month" ? <CalendarDays size={15} color={mode === m ? c.background : alpha(c.foreground, 0.65)} /> : null}
              <Tx font="bodyBold" size={12.5} color={mode === m ? c.background : alpha(c.foreground, 0.65)}>
                {m === "strip" ? "Próximos días" : "Mes"}
              </Tx>
            </Pressable>
          ))}
        </View>
      }
    >
      {mode === "strip" ? (
        <FlatList
          horizontal
          data={days}
          keyExtractor={(d) => d.date}
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={start}
          getItemLayout={(_, i) => ({ length: DAY_W + GAP, offset: (DAY_W + GAP) * i, index: i })}
          ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
          contentContainerStyle={{ paddingTop: 12, paddingBottom: 8, paddingHorizontal: 2 }}
          style={{ marginHorizontal: -2 }}
          extraData={selected}
          renderItem={({ item }) => dayButton(item.date, item, "strip")}
        />
      ) : shown ? (
        <View style={{ gap: 12.8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            {[-1, 1].map((delta) => {
              const enabled = delta < 0 ? index(shown) > index(first) : index(shown) < index(last);
              const Icon = delta < 0 ? ChevronLeft : ChevronRight;
              const button = (
                <Pressable
                  key={delta}
                  accessibilityRole="button"
                  accessibilityLabel={delta < 0 ? "Mes anterior" : "Mes siguiente"}
                  aria-disabled={!enabled}
                  disabled={!enabled}
                  className="active:opacity-60"
                  style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: alpha(c.foreground, 0.2), opacity: enabled ? 1 : 0.3 }}
                  onPress={() => {
                    tick();
                    const next = new Date(shown.year, shown.month + delta, 1);
                    setMonth({ year: next.getFullYear(), month: next.getMonth() });
                  }}
                >
                  <Icon size={20} color={c.foreground} />
                </Pressable>
              );
              return delta < 0
                ? [
                    button,
                    <Tx key="label" font="black" size={19.2}>
                      {capitalize(MONTHS[shown.month] ?? "")} {shown.year}
                    </Tx>,
                  ]
                : button;
            })}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {["L", "M", "X", "J", "V", "S", "D"].map((w) => (
              <View key={w} style={{ width: `${100 / 7}%`, alignItems: "center", paddingBottom: 6 }}>
                <Tx font="bodyBold" size={10.4} ls={0.15} color={alpha(c.foreground, 0.5)}>
                  {w}
                </Tx>
              </View>
            ))}
            {cells.map((day, i) => {
              if (day === null) return <View key={`e${i}`} style={{ width: `${100 / 7}%` }} />;
              const key = dateKey(shown.year, shown.month, day);
              return (
                <View key={key} style={{ width: `${100 / 7}%`, padding: 2.8 }}>
                  {dayButton(key, byDate.get(key), "cell")}
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      <View>
        <Dashed color={alpha(c.foreground, 0.2)} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16, rowGap: 6, paddingTop: 12.8 }}>
          {LEGEND.map((l) => (
            <View key={l.state} style={{ flexDirection: "row", alignItems: "center", gap: 5.6 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot(l.state) }} />
              <Tx font="bodyBold" size={11.2} ls={0.08} upper>
                {l.label}
              </Tx>
            </View>
          ))}
          <Tx font="bodyMedium" size={11.2} color={alpha(c.foreground, 0.5)} style={{ marginLeft: "auto" }}>
            Hasta dos meses por adelantado
          </Tx>
        </View>
      </View>
    </Sheet>
  );
}

export function TimePicker({ day, selected, onSelect }: { day: Day; selected: string | null; onSelect: (time: string) => void }) {
  const c = useThemeColors();
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const groups = [
    { id: "m", label: "Mañana", Icon: Sun, test: (m: number) => m < 14 * 60 },
    { id: "t", label: "Tarde", Icon: Sunset, test: (m: number) => m >= 14 * 60 && m < 20 * 60 },
    { id: "n", label: "Noche", Icon: Moon, test: (m: number) => m >= 20 * 60 },
  ];
  const free = day.slots.filter((s) => s.free).length;
  const tone = free === 0 ? c.primary : free <= 2 ? c.few : c.success;
  return (
    <Sheet
      kicker="02 — Hora"
      title={selected ? "A las" : "Elige"}
      accent={selected ? selected.slice(0, 5) : "tu hora"}
      side={
        <View style={{ paddingHorizontal: 13.6, paddingVertical: 6.4, borderRadius: 999, backgroundColor: alpha(tone, 0.14) }}>
          <Tx font="bodyBold" size={12} color={free === 0 ? c.primary : c.foreground}>
            {day.slots.length === 0 ? "Cerrado" : free === 0 ? "Día completo" : `${free} ${free === 1 ? "hueco libre" : "huecos libres"}`}
          </Tx>
        </View>
      }
    >
      <Tx size={13.6} color={alpha(c.foreground, 0.6)} style={{ marginTop: -9.6 }}>
        {capitalize(longDate(day.date))} · sesiones de 1 hora
      </Tx>
      {day.slots.length === 0 ? (
        <View style={{ padding: 16, borderRadius: 14.4, backgroundColor: alpha(c.foreground, 0.05) }}>
          <Tx size={14.4} style={{ textAlign: "center" }}>
            Este día no abrimos. Prueba con otro.
          </Tx>
        </View>
      ) : (
        groups.map(({ id, label, Icon, test }) => {
          const list = day.slots.filter((s) => test(minutes(s.time)));
          if (!list.length) return null;
          return (
            <View key={id} style={{ gap: 8.8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6.4 }}>
                <Icon size={15} color={c.primary} />
                <Tx font="bodyBold" size={11.5} ls={0.14} upper color={alpha(c.foreground, 0.6)}>
                  {label}
                </Tx>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {list.map((slot) => {
                  const on = selected === slot.time;
                  return (
                    <Pressable
                      key={slot.time}
                      accessibilityRole="button"
                      accessibilityLabel={`${slot.time}${slot.free ? "" : ", ocupada"}`}
                      aria-selected={on}
                      aria-disabled={!slot.free}
                      disabled={!slot.free}
                      style={{
                        flexBasis: "30%",
                        flexGrow: 1,
                        maxWidth: "32%",
                        gap: 2.4,
                        paddingVertical: 12,
                        paddingHorizontal: 13.6,
                        borderRadius: 14.4,
                        borderWidth: 1,
                        borderColor: on ? c.primary : alpha(c.foreground, 0.18),
                        backgroundColor: on ? c.primary : slot.free ? "transparent" : alpha(c.foreground, 0.05),
                        opacity: slot.free ? 1 : 0.4,
                        transform: [{ translateY: on ? -2 : 0 }],
                        boxShadow: on ? `0 10px 24px -12px ${alpha(c.primary, 0.8)}` : undefined,
                      }}
                      onPress={() => {
                        tick();
                        onSelect(slot.time);
                      }}
                    >
                      <Tx font="black" size={23.2} lh={1} ls={-0.03} color={on ? c.background : c.foreground} style={{ textDecorationLine: slot.free ? "none" : "line-through" }}>
                        {slot.time.slice(0, 2)}
                        <Tx font="black" size={23.2} lh={1} color={on ? alpha(c.background, 0.85) : alpha(c.foreground, 0.4)}>
                          :{slot.time.slice(3, 5)}
                        </Tx>
                      </Tx>
                      <Tx font="bodyBold" size={10} lh={1.3} ls={0.12} upper color={on ? alpha(c.background, 0.85) : slot.free ? c.success : alpha(c.foreground, 0.5)}>
                        {slot.free ? (on ? "Tuya" : "Libre") : "Ocupada"}
                      </Tx>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })
      )}
      {free === 0 && day.slots.length > 0 ? (
        <View style={{ padding: 16, borderRadius: 14.4, backgroundColor: alpha(c.foreground, 0.05) }}>
          <Tx size={14.4} style={{ textAlign: "center" }}>
            Este día está todo cogido. Elige otro día.
          </Tx>
        </View>
      ) : null}
    </Sheet>
  );
}
