import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, SectionList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action, BOTTOM_BAR, BottomBar, ListSkeleton, LoadFailed } from "@/components/dc/Action";
import { T } from "@/components/dc/T";
import { getBookingCatalog, type GetBookingCatalogOutput } from "@/lib/api.gen";
import { setDraft, toggle, useDraft } from "@/lib/booking-draft";
import { price } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Row = {
  id: string;
  kind: "pack" | "service" | "addon";
  name: string;
  detail: string | null;
  price: number;
  disabledReason: string | null;
};

export default function ServicesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const draft = useDraft();
  const [catalog, setCatalog] = useState<GetBookingCatalogOutput | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getBookingCatalog().then(setCatalog, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const pack = catalog?.packs.find((p) => p.id === draft.packId) ?? null;

  const sections = useMemo(() => {
    if (!catalog) return [];
    const nameOf = (id: string) => catalog.services.find((s) => s.id === id)?.name;
    const packs: Row[] = catalog.packs.map((p) => ({
      id: p.id,
      kind: "pack",
      name: p.name,
      detail:
        [...p.includedServiceIds.map(nameOf).filter(Boolean), ...p.extras.map((e) => e.name)].join(" + ") ||
        p.description ||
        null,
      price: p.price,
      disabledReason: p.comingSoon ? "Próximamente" : null,
    }));
    const services: Row[] = catalog.services.map((s) => ({
      id: s.id,
      kind: "service",
      name: s.name,
      detail: s.description || null,
      price: s.price,
      disabledReason: s.comingSoon ? "Próximamente" : pack?.includedServiceIds.includes(s.id) ? "Incluido en el pack" : null,
    }));
    const addons: Row[] = catalog.addons.map((a) => ({
      id: a.id,
      kind: "addon",
      name: a.name,
      detail: null,
      price: a.price,
      disabledReason: a.comingSoon ? "Próximamente" : null,
    }));
    return [
      { title: "Packs", data: packs },
      { title: "Servicios", data: services },
      { title: "Extras", data: addons },
    ].filter((section) => section.data.length > 0);
  }, [catalog, pack]);

  const isSelected = (row: Row) =>
    row.kind === "pack" ? draft.packId === row.id : (row.kind === "service" ? draft.serviceIds : draft.addonIds).includes(row.id);

  const onPressRow = (row: Row) => {
    tick();
    if (row.kind === "pack") {
      const next = draft.packId === row.id ? null : row.id;
      const included = catalog?.packs.find((p) => p.id === next)?.includedServiceIds ?? [];
      setDraft({ packId: next, serviceIds: draft.serviceIds.filter((id) => !included.includes(id)) });
    } else if (row.kind === "service") {
      setDraft({ serviceIds: toggle(draft.serviceIds, row.id) });
    } else {
      setDraft({ addonIds: toggle(draft.addonIds, row.id) });
    }
  };

  const total =
    (pack?.price ?? 0) +
    (catalog?.services.filter((s) => draft.serviceIds.includes(s.id)).reduce((sum, s) => sum + s.price, 0) ?? 0) +
    (catalog?.addons.filter((a) => draft.addonIds.includes(a.id)).reduce((sum, a) => sum + a.price, 0) ?? 0);
  const canContinue = !!draft.packId || draft.serviceIds.length > 0;
  const closed = catalog?.closure.active ?? false;

  return (
    <View className="flex-1 bg-background">
      <SectionList
        sections={closed ? [] : sections}
        keyExtractor={(row) => row.id}
        extraData={draft}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[
          readable,
          { paddingHorizontal: space.margin, paddingTop: space.stack, paddingBottom: insets.bottom + BOTTOM_BAR + space.group },
        ]}
        ListEmptyComponent={
          closed ? (
            <View className="gap-item py-group">
              <T kind="display">Cerrado por ahora</T>
              <T>{catalog?.closure.reason || "Ahora mismo no se pueden hacer reservas. Vuelve a mirar pronto."}</T>
            </View>
          ) : failed ? (
            <LoadFailed what="No hemos podido traer los servicios." onRetry={load} />
          ) : (
            <View className="pt-inset">
              <ListSkeleton />
            </View>
          )
        }
        renderSectionHeader={({ section }) => (
          <T kind="title" accessibilityRole="header" className="pb-stack pt-group">
            {section.title}
          </T>
        )}
        ItemSeparatorComponent={() => <View className="h-hairline bg-border" />}
        renderItem={({ item }) => {
          const selected = isSelected(item);
          const disabled = !!item.disabledReason;
          return (
            <Pressable
              accessibilityRole="checkbox"
              aria-checked={selected}
              aria-disabled={disabled}
              accessibilityLabel={`${item.name}, ${price(item.price)}${item.disabledReason ? `, ${item.disabledReason}` : ""}`}
              disabled={disabled}
              className="min-h-[64px] flex-row items-center gap-inset py-item active:opacity-60"
              style={{ opacity: disabled ? 0.45 : 1 }}
              onPress={() => onPressRow(item)}
            >
              <View
                className={selected ? "h-[26px] w-[26px] items-center justify-center rounded-full bg-primary" : "h-[26px] w-[26px] rounded-full bg-card"}
                style={selected ? undefined : { borderWidth: 2, borderColor: colors.border }}
              >
                {selected ? <SymbolView {...symbolProps("checkmark")} size={18} tintColor={colors.primaryForeground} /> : null}
              </View>
              <View className="flex-1">
                <T kind="strong">{item.name}</T>
                {item.disabledReason || item.detail ? <T kind="small">{item.disabledReason ?? item.detail}</T> : null}
              </View>
              <T kind="strong" style={{ fontVariant: ["tabular-nums"] }}>
                {price(item.price)}
              </T>
            </Pressable>
          );
        }}
      />
      {catalog && !closed ? (
        <BottomBar>
          <View className="flex-1">
            <T kind="small">Total</T>
            <T kind="title" style={{ fontVariant: ["tabular-nums"] }}>
              {price(Math.round(total * 100) / 100)}
            </T>
          </View>
          <Action label="Elegir día" disabled={!canContinue} className="flex-1" onPress={() => router.push("/reservar/fecha")} />
        </BottomBar>
      ) : null}
    </View>
  );
}
