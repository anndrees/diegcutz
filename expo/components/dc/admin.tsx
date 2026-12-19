// The pieces the shop's management screens share: loading a list, its states, rows, switches and a guarded delete.
import { useCallback, useEffect, useState } from "react";
import { Pressable, Switch, View } from "react-native";

import { apiMessage, apiStatus } from "@/lib/api-errors";
import { tick } from "@/lib/haptics";
import { alpha, useThemeColors } from "@/lib/theme";

import { ChevronRight } from "./icons";
import { Pill } from "./Pill";
import { Panel, Skeleton } from "./Sub";
import { Tx } from "./Tx";

/** Reads a screen's data, again on pull or after a change. */
export function useLoad<T>(read: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const reload = useCallback(async () => {
    setFailed(false);
    try {
      setData(await read());
    } catch {
      setFailed(true);
    }
  }, [read]);
  useEffect(() => {
    void reload();
  }, [reload]);
  const refresh = useCallback(() => {
    setRefreshing(true);
    void reload().finally(() => setRefreshing(false));
  }, [reload]);
  return { data, setData, failed, reload, refreshing, refresh };
}

/** What a list shows before it has anything: its shape while loading, or the failure with a way to retry. */
export function Pending({ failed, what, onRetry }: { failed: boolean; what: string; onRetry: () => void }) {
  return (
    <Panel>
      {failed ? (
        <>
          <Tx size={15}>No se pudieron cargar {what}.</Tx>
          <Pill tone="soft" label="Reintentar" onPress={onRetry} />
        </>
      ) : (
        <Skeleton lines={4} />
      )}
    </Panel>
  );
}

export function Empty({ children }: { children: string }) {
  const c = useThemeColors();
  return (
    <Panel>
      <Tx size={15} color={c.mutedForeground}>
        {children}
      </Tx>
    </Panel>
  );
}

type RowProps = { title: string; detail?: string | undefined; side?: string | undefined; muted?: boolean; tag?: string | undefined; onPress: () => void };

/** One item of a management list; pressing it opens its editor. */
export function Row({ title, detail, side, muted, tag, onPress }: RowProps) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, detail, side, tag].filter(Boolean).join(", ")}
      className="active:opacity-70"
      style={{ minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, opacity: muted ? 0.6 : 1 }}
      onPress={() => {
        tick();
        onPress();
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Tx font="bodyStrong" size={15} numberOfLines={2}>
          {title}
        </Tx>
        {detail ? (
          <Tx size={12.5} color={c.mutedForeground} numberOfLines={2}>
            {detail}
          </Tx>
        ) : null}
      </View>
      {tag ? (
        <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: alpha(c.foreground, 0.08) }}>
          <Tx font="bodyStrong" size={11}>
            {tag}
          </Tx>
        </View>
      ) : null}
      {side ? (
        <Tx font="bodyBold" size={15} color={c.primary}>
          {side}
        </Tx>
      ) : null}
      <ChevronRight size={16} color={c.mutedForeground} />
    </Pressable>
  );
}

/** A labelled on/off choice; the whole row is the target. */
export function Toggle({ label, detail, value, onChange, disabled }: { label: string; detail?: string; value: boolean; onChange: (next: boolean) => void; disabled?: boolean }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      aria-checked={value}
      disabled={disabled}
      className="active:opacity-70"
      style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12, opacity: disabled ? 0.5 : 1 }}
      onPress={() => {
        tick();
        onChange(!value);
      }}
    >
      <View style={{ flex: 1 }}>
        <Tx font="bodyMedium" size={15}>
          {label}
        </Tx>
        {detail ? (
          <Tx size={13} color={c.mutedForeground}>
            {detail}
          </Tx>
        ) : null}
      </View>
      <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Switch value={value} disabled={disabled} trackColor={{ false: alpha(c.foreground, 0.2), true: c.primary }} thumbColor={c.card} ios_backgroundColor={alpha(c.foreground, 0.2)} />
      </View>
    </Pressable>
  );
}

/** A short set of exclusive choices as pills. */
export function Choices<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (next: T) => void }) {
  const c = useThemeColors();
  return (
    <View style={{ gap: 6 }}>
      <Tx font="bodyMedium" size={14}>
        {label}
      </Tx>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map((option) => {
          const on = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: on }}
              aria-checked={on}
              className="active:opacity-70"
              style={{ minHeight: 44, minWidth: 44, paddingHorizontal: 16, borderRadius: 22, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: on ? c.foreground : alpha(c.foreground, 0.2), backgroundColor: on ? c.foreground : c.card }}
              onPress={() => {
                tick();
                onChange(option.value);
              }}
            >
              <Tx font="bodyStrong" size={13} color={on ? c.background : c.foreground}>
                {option.label}
              </Tx>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Deleting cannot be undone, so it asks once more in place before it happens. */
export function Remove({ label, busy, onConfirm }: { label: string; busy?: boolean; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <Pill tone="outline" label={label} onPress={() => setAsking(true)} />;
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      <Pill tone="soft" label="No, conservar" onPress={() => setAsking(false)} style={{ flex: 1 }} />
      <Pill tone="ink" label="Sí, borrar" busy={!!busy} onPress={onConfirm} style={{ flex: 1 }} />
    </View>
  );
}

/** The message under a form when saving failed. */
export function Problem({ children }: { children: string | null }) {
  const c = useThemeColors();
  if (!children) return null;
  return (
    <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
      {children}
    </Tx>
  );
}

/** The server's own words when it refused a change for a reason the person can fix; otherwise the fallback. */
export function refusal(error: unknown, fallback: string): string {
  const status = apiStatus(error);
  return (status === 400 || status === 409) && apiMessage(error) ? apiMessage(error) : fallback;
}

const moveDay = (key: string, days: number) => {
  const [y = 1970, m = 1, d = 1] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};
const spokenDay = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Picks a date by stepping a day or a week either way; never earlier than `min`. */
export function DateStepper({ label, value, min, onChange }: { label: string; value: string; min?: string; onChange: (next: string) => void }) {
  const c = useThemeColors();
  const step = (days: number, name: string, text: string) => {
    const next = moveDay(value, days);
    const off = !!min && next < min;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityState={{ disabled: off }}
        disabled={off}
        className="active:opacity-60"
        style={{ minWidth: 44, minHeight: 44, paddingHorizontal: 10, borderRadius: 22, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: alpha(c.foreground, 0.2), backgroundColor: c.card, opacity: off ? 0.4 : 1 }}
        onPress={() => {
          tick();
          onChange(next);
        }}
      >
        <Tx font="bodyStrong" size={13}>
          {text}
        </Tx>
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 6 }}>
      <Tx font="bodyMedium" size={14}>
        {label}
      </Tx>
      <Tx accessibilityLiveRegion="polite" font="bodyStrong" size={16} style={{ textTransform: "capitalize" }}>
        {spokenDay(value)}
      </Tx>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {step(-7, "Una semana antes", "−7 días")}
        {step(-1, "Un día antes", "−1 día")}
        {step(1, "Un día después", "+1 día")}
        {step(7, "Una semana después", "+7 días")}
        {step(30, "Un mes después", "+30 días")}
      </View>
    </View>
  );
}

export const todayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
export const shiftKey = moveDay;
export const sayDay = spokenDay;
/** A price or amount as typed, with a comma or a point. */
export const amount = (text: string) => Number(text.replace(",", ".").trim());
