import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, View } from "react-native";

import { ClientMembership } from "@/components/dc/ClientMembership";
import { Calendar, Crown, Gift, Phone, WhatsApp } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Label, Panel, Skeleton, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { getAdminClient, type GetAdminClientOutput } from "@/lib/api.gen";
import { capitalize, euro, longDate, MONTHS, parseKey } from "@/lib/format";
import { useThemeColors } from "@/lib/theme";

export default function AdminClientScreen() {
  const c = useThemeColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [client, setClient] = useState<GetAdminClientOutput | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getAdminClient({ id }).then(setClient, () => setFailed(true));
  }, [id]);
  useEffect(load, [load]);

  const phone = client?.contactMethod === "email" ? null : (client?.contact.replace(/[^\d+]/g, "") ?? null);
  const since = client?.memberSince ? new Date(client.memberSince) : null;
  const visit = (b: GetAdminClientOutput["past"][number]) => (
    <View key={b.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: c.border }}>
      <View style={{ flex: 1 }}>
        <Tx font="bodyStrong" size={14}>
          {capitalize(longDate(b.date))} {parseKey(b.date).year} · {b.time.slice(0, 5)}
        </Tx>
        <Tx size={12.5} color={c.mutedForeground}>
          {b.services.join(" · ")}
        </Tx>
      </View>
      <Tx font="bodyBold" size={14} color={c.primary}>
        {euro(b.total)}
      </Tx>
    </View>
  );

  return (
    <Sub place="Clientes" kicker="Ficha de cliente" title={client?.fullName ?? "Cliente"} accent={client ? `@${client.username}` : undefined}>
      {!client ? (
        <Panel>
          {failed ? (
            <>
              <Tx size={15}>No se pudo cargar la ficha.</Tx>
              <Pill tone="soft" label="Reintentar" onPress={load} />
            </>
          ) : (
            <Skeleton lines={4} />
          )}
        </Panel>
      ) : (
        <>
          <Panel>
            <Tx size={12} color={c.mutedForeground}>
              {client.contactMethod === "email" ? "Email" : "Teléfono"}
            </Tx>
            <Tx font="bodyStrong" size={16}>
              {client.contact}
            </Tx>
            {since ? (
              <Tx size={13} color={c.mutedForeground}>
                Cliente desde {MONTHS[since.getMonth()]} de {since.getFullYear()}
                {client.banned ? " · Cuenta suspendida" : ""}
              </Tx>
            ) : null}
            {phone ? (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Pill tone="soft" height={44} label="WhatsApp" icon={<WhatsApp size={15} color={c.foreground} />} style={{ flex: 1 }} onPress={() => void Linking.openURL(`https://wa.me/${phone.replace("+", "")}`)} />
                <Pill tone="soft" height={44} label="Llamar" icon={<Phone size={15} color={c.foreground} />} style={{ flex: 1 }} onPress={() => void Linking.openURL(`tel:${phone}`)} />
              </View>
            ) : null}
          </Panel>

          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Panel gap={2} padding={16}>
                <Label icon={<Gift size={14} color={c.primary} />}>Sellos</Label>
                <Tx font="black" size={30} lh={1.15}>
                  {client.stamps}/10
                </Tx>
                <Tx size={12} color={c.mutedForeground}>
                  {client.totalVisits} visitas · {client.freeCuts} corte{client.freeCuts === 1 ? "" : "s"} gratis
                </Tx>
              </Panel>
            </View>
            <View style={{ flex: 1 }}>
              <Panel gap={2} padding={16}>
                <Label icon={<Crown size={14} color={c.primary} />}>Club</Label>
                <Tx font="black" size={22} lh={1.3}>
                  {client.membershipName ?? "Sin plan"}
                </Tx>
                <Tx size={12} color={c.mutedForeground}>
                  {client.membershipName ? "Membresía activa" : "No es miembro"}
                </Tx>
              </Panel>
            </View>
          </View>

          <ClientMembership clientId={client.id} onChange={load} />

          <Panel gap={4}>
            <Label icon={<Calendar size={16} color={c.primary} />}>Próximas citas</Label>
            {client.upcoming.length ? client.upcoming.map(visit) : <Tx size={14} color={c.mutedForeground}>No tiene citas pendientes.</Tx>}
          </Panel>
          <Panel gap={4}>
            <Label icon={<Calendar size={16} color={c.primary} />}>Últimas visitas</Label>
            {client.past.length ? client.past.map(visit) : <Tx size={14} color={c.mutedForeground}>Todavía no ha venido.</Tx>}
          </Panel>
        </>
      )}
    </Sub>
  );
}
