import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";

import { Pending, useLoad } from "@/components/dc/admin";
import { ChartColumn, ChevronLeft, ChevronRight } from "@/components/dc/icons";
import { Label, Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { getAdminStats } from "@/lib/api.gen";
import { capitalize, euro, MONTHS } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { alpha, useThemeColors } from "@/lib/theme";

const DAYS = ["L", "M", "X", "J", "V", "S", "D"];
const DAY_NAMES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const shiftMonth = (month: string, by: number) => {
  const [y = 1970, m = 1] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};
/** How this month compares with the one before, in words. */
const against = (now: number, before: number) => {
  if (!before) return now ? "Sin datos del mes anterior" : "Igual que el mes anterior";
  const change = Math.round(((now - before) / before) * 100);
  return change === 0 ? "Igual que el mes anterior" : `${change > 0 ? "+" : "−"}${Math.abs(change)}% frente al mes anterior`;
};

export default function AdminStatsScreen() {
  const c = useThemeColors();
  const [month, setMonth] = useState<string | undefined>(undefined);
  const read = useCallback(() => getAdminStats(month ? { month } : {}), [month]);
  const { data, failed, reload, refreshing, refresh } = useLoad(read);
  const shown = data?.month ?? month;
  const [year = 0, monthNumber = 1] = (shown ?? "").split("-").map(Number);
  const peak = Math.max(1, ...(data?.byWeekday ?? []));
  const top = Math.max(1, ...(data?.topServices.map((s) => s.count) ?? []));
  const arrow = (by: number, label: string, icon: React.ReactNode) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      className="active:opacity-60"
      style={{ width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: alpha(c.foreground, 0.2), backgroundColor: c.card }}
      onPress={() => {
        if (!shown) return;
        tick();
        setMonth(shiftMonth(shown, by));
      }}
    >
      {icon}
    </Pressable>
  );
  const figure = (label: string, value: string, note?: string) => (
    <View style={{ flex: 1, minWidth: 140 }}>
      <Panel gap={2} padding={16}>
        <Tx size={11} ls={0.14} upper color={c.mutedForeground}>
          {label}
        </Tx>
        <Tx font="black" size={28} lh={1.15}>
          {value}
        </Tx>
        {note ? (
          <Tx size={12} color={c.mutedForeground}>
            {note}
          </Tx>
        ) : null}
      </Panel>
    </View>
  );

  return (
    <Sub place="Administración" kicker="Cómo va la barbería" title="Estadísticas" accent={shown ? `${capitalize(MONTHS[monthNumber - 1] ?? "")} ${year}` : undefined} refreshing={refreshing} onRefresh={refresh}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {arrow(-1, "Mes anterior", <ChevronLeft size={20} color={c.foreground} />)}
        <View style={{ flex: 1, alignItems: "center" }}>
          <Tx accessibilityLiveRegion="polite" font="bodyStrong" size={15}>
            {shown ? `${capitalize(MONTHS[monthNumber - 1] ?? "")} de ${year}` : " "}
          </Tx>
        </View>
        {arrow(1, "Mes siguiente", <ChevronRight size={20} color={c.foreground} />)}
      </View>
      {!data ? (
        <Pending failed={failed} what="las estadísticas" onRetry={() => void reload()} />
      ) : (
        <>
          <Panel tone="ink" gap={2}>
            <Tx size={11} ls={0.14} upper color={alpha(c.background, 0.6)}>
              Ingresos del mes
            </Tx>
            <Tx font="black" size={44} lh={1.1} color={c.background}>
              {euro(data.current.revenue)}
            </Tx>
            <Tx size={13} color={alpha(c.background, 0.75)}>
              {against(data.current.revenue, data.previous.revenue)}
            </Tx>
          </Panel>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {figure("Citas", String(data.current.bookings), against(data.current.bookings, data.previous.bookings))}
            {figure("Ticket medio", euro(data.current.averageTicket))}
            {figure("Canceladas", String(data.current.cancelled))}
            {figure("Clientes nuevos", String(data.newClients), `${data.totalClients} en total`)}
            {figure("Miembros del club", String(data.activeMembers))}
            {figure("Valoración media", data.averageRating === null ? "—" : `${data.averageRating}/5`)}
          </View>

          <Panel gap={12}>
            <Label icon={<ChartColumn size={16} color={c.primary} />}>Citas por día de la semana</Label>
            {data.current.bookings ? (
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, height: 130 }}>
                {data.byWeekday.map((count, i) => (
                  <View key={i} accessible accessibilityLabel={`${DAY_NAMES[i] ?? ""}: ${count} citas`} style={{ flex: 1, alignItems: "center", gap: 4, height: "100%", justifyContent: "flex-end" }}>
                    <Tx size={11} color={c.mutedForeground}>
                      {count}
                    </Tx>
                    <View style={{ width: "100%", height: Math.max(4, Math.round((count / peak) * 84)), borderRadius: 6, backgroundColor: count === peak ? c.primary : alpha(c.foreground, 0.18) }} />
                    <Tx font="bodyStrong" size={12}>
                      {DAYS[i]}
                    </Tx>
                  </View>
                ))}
              </View>
            ) : (
              <Tx size={14} color={c.mutedForeground}>
                No hubo citas este mes.
              </Tx>
            )}
          </Panel>

          <Panel gap={12}>
            <Label>Servicios más pedidos</Label>
            {data.topServices.length ? (
              data.topServices.map((service) => (
                <View key={service.name} accessible accessibilityLabel={`${service.name}: ${service.count}`} style={{ gap: 4 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                    <Tx font="bodyMedium" size={14} numberOfLines={1} style={{ flex: 1 }}>
                      {service.name}
                    </Tx>
                    <Tx font="bodyBold" size={14}>
                      {service.count}
                    </Tx>
                  </View>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: alpha(c.foreground, 0.08) }}>
                    <View style={{ height: 6, borderRadius: 3, width: `${Math.round((service.count / top) * 100)}%`, backgroundColor: c.primary }} />
                  </View>
                </View>
              ))
            ) : (
              <Tx size={14} color={c.mutedForeground}>
                Todavía no hay servicios que contar este mes.
              </Tx>
            )}
          </Panel>
        </>
      )}
    </Sub>
  );
}
