import { useState } from "react";
import { View } from "react-native";

import { DateStepper, Empty, Pending, Problem, Remove, Row, Toggle, refusal, sayDay, shiftKey, todayKey, useLoad } from "@/components/dc/admin";
import { Field } from "@/components/dc/Field";
import { Clock, Plus } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Label, Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useToast } from "@/components/ui/Toast";
import { deleteAdminSpecialDay, getAdminHours, saveAdminSpecialDay, setAdminWeekday } from "@/lib/api.gen";
import { capitalize } from "@/lib/format";
import { success } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";

type Range = { start: string; end: string };
type Draft = { kind: "week"; day: number; closed: boolean; ranges: Range[] } | { kind: "special"; id?: string; date: string; closed: boolean; ranges: Range[]; note: string };
// The database numbers days as JavaScript does (0 is Sunday); the shop reads its week from Monday.
const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;
const NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const hours = (closed: boolean, ranges: Range[]) => (closed || !ranges.length ? "Cerrado" : ranges.map((r) => `${r.start} – ${r.end}`).join(" · "));

export default function AdminHoursScreen() {
  const c = useThemeColors();
  const toast = useToast();
  const { data, failed, reload, refreshing, refresh } = useLoad(getAdminHours);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const open = (next: Draft) => {
    setProblem(null);
    setDraft(next);
  };
  const finish = async (work: () => Promise<unknown>, message: string, fallback: string) => {
    setBusy(true);
    setProblem(null);
    try {
      await work();
      await reload();
      success();
      toast.show({ message });
      setDraft(null);
    } catch (error) {
      setProblem(refusal(error, fallback));
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    if (!draft) return;
    if (!draft.closed && draft.ranges.some((r) => !CLOCK.test(r.start) || !CLOCK.test(r.end))) return setProblem("Escribe las horas como 09:00.");
    if (draft.kind === "week") void finish(() => setAdminWeekday({ day: draft.day, closed: draft.closed, ranges: draft.ranges }), "Horario guardado.", "No se pudo guardar el horario.");
    else void finish(() => saveAdminSpecialDay({ date: draft.date, closed: draft.closed, ranges: draft.ranges, note: draft.note.trim() }), "Día especial guardado.", "No se pudo guardar el día.");
  };
  const setRange = (index: number, part: keyof Range, value: string) =>
    draft && setDraft({ ...draft, ranges: draft.ranges.map((r, i) => (i === index ? { ...r, [part]: value } : r)) });

  return (
    <Sub place="Administración" kicker="Cuándo abre la barbería" title="Horarios" accent="y días especiales." refreshing={refreshing} onRefresh={refresh}>
      {draft ? (
        <Panel gap={14}>
          <Label icon={<Clock size={16} color={c.primary} />}>{draft.kind === "week" ? (NAMES[draft.day] ?? "Día") : "Día especial"}</Label>
          {draft.kind === "special" ? (
            draft.id ? (
              <Tx font="bodyStrong" size={16}>
                {capitalize(sayDay(draft.date))}
              </Tx>
            ) : (
              <DateStepper label="Fecha" value={draft.date} min={todayKey()} onChange={(date) => setDraft({ ...draft, date })} />
            )
          ) : null}
          <Toggle label="Cerrado" detail="Nadie puede reservar este día." value={draft.closed} onChange={(closed) => setDraft({ ...draft, closed })} />
          {draft.closed
            ? null
            : draft.ranges.map((range, index) => (
                <View key={index} style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Field label={`Abre (tramo ${index + 1})`} placeholder="09:00" keyboardType="numbers-and-punctuation" maxLength={5} value={range.start} onChangeText={(v) => setRange(index, "start", v)} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field label="Cierra" placeholder="14:00" keyboardType="numbers-and-punctuation" maxLength={5} value={range.end} onChangeText={(v) => setRange(index, "end", v)} />
                  </View>
                  <Pill tone="soft" label="Quitar" accessibilityLabel={`Quitar tramo ${index + 1}`} onPress={() => setDraft({ ...draft, ranges: draft.ranges.filter((_, i) => i !== index) })} />
                </View>
              ))}
          {!draft.closed && draft.ranges.length < 4 ? (
            <Pill tone="soft" label="Añadir tramo" icon={<Plus size={15} color={c.foreground} />} onPress={() => setDraft({ ...draft, ranges: [...draft.ranges, { start: "", end: "" }] })} />
          ) : null}
          {draft.kind === "special" ? <Field label="Nota (opcional)" placeholder="Festivo local, vacaciones…" maxLength={200} value={draft.note} onChangeText={(note) => setDraft({ ...draft, note })} /> : null}
          <Problem>{problem}</Problem>
          <Pill label="Guardar" busy={busy} onPress={save} />
          <Pill tone="soft" label="Cancelar" disabled={busy} onPress={() => setDraft(null)} />
          {draft.kind === "special" && draft.id ? (
            <Remove label="Quitar este día especial" busy={busy} onConfirm={() => void finish(() => deleteAdminSpecialDay({ id: draft.id ?? "" }), "Ese día vuelve al horario habitual.", "No se pudo quitar.")} />
          ) : null}
        </Panel>
      ) : !data ? (
        <Pending failed={failed} what="los horarios" onRetry={() => void reload()} />
      ) : (
        <>
          <Label>Horario semanal</Label>
          <View style={{ gap: 8 }}>
            {WEEK.map((day) => {
              const set = data.week.find((d) => d.day === day);
              return (
                <Row
                  key={day}
                  title={NAMES[day] ?? ""}
                  detail={hours(set?.closed ?? true, set?.ranges ?? [])}
                  muted={set?.closed ?? true}
                  onPress={() => open({ kind: "week", day, closed: set?.closed ?? true, ranges: set?.ranges.length ? set.ranges : [{ start: "", end: "" }] })}
                />
              );
            })}
          </View>
          <Label>Días especiales</Label>
          <Pill
            tone="soft"
            label="Añadir día especial"
            icon={<Plus size={15} color={c.foreground} />}
            onPress={() => open({ kind: "special", date: shiftKey(todayKey(), 1), closed: true, ranges: [{ start: "", end: "" }], note: "" })}
          />
          {data.special.length ? (
            <View style={{ gap: 8 }}>
              {data.special.map((s) => (
                <Row
                  key={s.id}
                  title={capitalize(sayDay(s.date))}
                  detail={[hours(s.closed, s.ranges), s.note].filter(Boolean).join(" · ")}
                  onPress={() => open({ kind: "special", id: s.id, date: s.date, closed: s.closed, ranges: s.ranges.length ? s.ranges : [{ start: "", end: "" }], note: s.note })}
                />
              ))}
            </View>
          ) : (
            <Empty>No hay días especiales. Añade un festivo o un día con otro horario.</Empty>
          )}
        </>
      )}
    </Sub>
  );
}
