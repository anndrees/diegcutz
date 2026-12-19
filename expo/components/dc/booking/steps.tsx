import type { ReactNode } from "react";
import { Linking, Pressable, TextInput, View } from "react-native";

import type { GetBookingCatalogOutput, QuoteBookingOutput } from "@/lib/api.gen";
import { setDraft, toggle, type Draft } from "@/lib/booking-draft";
import { capitalize, euro, longDate, MONTHS, parseKey } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { alpha, fonts, useThemeColors } from "@/lib/theme";

import { ArrowUpRight, CalendarDays, Check, Music, Scissors, Sparkles, Ticket, TriangleAlert } from "../icons";
import { Pill } from "../Pill";
import { Tx } from "../Tx";
import { Dashed } from "./pickers";
import { StyleAdvisor } from "./StyleAdvisor";

type Catalog = GetBookingCatalogOutput;

/** What the selection costs before any coupon, from the catalog's own prices. The server prices the booking itself. */
export function selectionLines(catalog: Catalog | null, draft: Draft) {
  if (!catalog) return [];
  const pack = draft.freeCut ? undefined : catalog.packs.find((p) => p.id === draft.packId);
  const free = draft.freeCut ? freeCutIds(catalog) : [];
  return [
    ...(pack ? [{ label: pack.name, price: pack.price }] : []),
    ...catalog.services
      .filter((s) => free.includes(s.id) || draft.serviceIds.includes(s.id))
      .map((s) => ({ label: s.name, price: free.includes(s.id) ? 0 : s.price })),
    ...catalog.addons.filter((a) => draft.addonIds.includes(a.id)).map((a) => ({ label: a.name, price: a.price })),
  ];
}

/** The services a loyalty free cut covers, as the server decides them: the fade and the thinning or texturising. */
export const freeCutIds = (catalog: Catalog) =>
  catalog.services.filter((s) => !s.comingSoon && /DEGRADADO|VACIAR|TEXTURIZADO/.test(s.name)).map((s) => s.id);

export function StepHeading({ kicker, title, accent, icon }: { kicker: string; title: string; accent: string; icon: ReactNode }) {
  const c = useThemeColors();
  return (
    <View style={{ paddingTop: 8, paddingBottom: 16, paddingRight: 48, borderBottomWidth: 1, borderBottomColor: c.foreground }}>
      <Tx font="displayMedium" size={10.4} lh={1.3} ls={0.14} upper color={c.primary}>
        {kicker}
      </Tx>
      <Tx accessibilityRole="header" accessibilityLabel={`${title} ${accent}`} font="black" size={30.4} lh={1.08} style={{ marginTop: 8 }}>
        {title}{" "}
        <Tx font="serifItalic" size={30.4} lh={1.08} color={c.primary}>
          {accent}
        </Tx>
      </Tx>
      <View style={{ position: "absolute", right: 0, top: 16 }}>{icon}</View>
    </View>
  );
}

function GroupHeading({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  const c = useThemeColors();
  return (
    <View style={{ paddingTop: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {icon}
        <Tx accessibilityRole="header" font="black" size={20.8} lh={1.2} ls={-0.03} style={{ flex: 1 }}>
          {title}
        </Tx>
      </View>
      <Tx size={14} color={c.mutedForeground} style={{ marginTop: 6, marginBottom: 16 }}>
        {detail}
      </Tx>
      <Dashed color={c.border} />
    </View>
  );
}

function Option({ name, detail, price, selected, disabled, onPress }: { name: string; detail: string | null; price: number; selected: boolean; disabled: boolean; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      aria-checked={selected}
      aria-disabled={disabled}
      accessibilityLabel={`${name}, ${euro(price)}${detail ? `, ${detail}` : ""}`}
      disabled={disabled}
      className="active:opacity-70"
      style={{
        minHeight: 80,
        flexDirection: "row",
        alignItems: "center",
        gap: 12.8,
        padding: 13.6,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: selected ? c.primary : alpha(c.foreground, 0.18),
        backgroundColor: selected ? alpha(c.primary, 0.07) : c.card,
        borderLeftWidth: selected ? 3 : 1,
        opacity: disabled ? 0.45 : 1,
      }}
      onPress={() => {
        tick();
        onPress();
      }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 1,
          borderColor: selected ? c.primary : alpha(c.foreground, 0.3),
          backgroundColor: selected ? c.primary : "transparent",
        }}
      >
        {selected ? <Check size={14} color={c.background} strokeWidth={3} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Tx font="display" size={12.8} lh={1.3}>
          {name}
        </Tx>
        {detail ? (
          <Tx size={12} lh={1.35} color={c.mutedForeground} style={{ marginTop: 4.8 }}>
            {detail}
          </Tx>
        ) : null}
      </View>
      <Tx font="black" size={17.6} lh={1.2} color={c.primary}>
        {euro(price)}
      </Tx>
    </Pressable>
  );
}

export function ServicesStep({ catalog, draft }: { catalog: Catalog; draft: Draft }) {
  const c = useThemeColors();
  const pack = draft.freeCut ? null : (catalog.packs.find((p) => p.id === draft.packId) ?? null);
  const free = draft.freeCut ? freeCutIds(catalog) : [];
  const nameOf = (id: string) => catalog.services.find((s) => s.id === id)?.name;
  const playlist = draft.playlistUrl.trim();
  return (
    <View style={{ gap: 14 }}>
      <StepHeading kicker="03 / Tu estilo" title="El corte." accent="A tu manera." icon={<Scissors size={29} color={c.primary} />} />
      <View style={{ borderLeftWidth: 3, borderLeftColor: c.primary, backgroundColor: c.card, paddingVertical: 11, paddingHorizontal: 16 }}>
        <Tx size={13.6}>¿Necesitas un servicio que no aparece en la lista?</Tx>
        <Pressable
          accessibilityRole="link"
          className="active:opacity-60"
          style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8 }}
          onPress={() => void Linking.openURL("https://wa.me/34641637576")}
        >
          <Tx font="bodyStrong" size={13.6} color={c.primary}>
            Escríbenos por WhatsApp
          </Tx>
          <ArrowUpRight size={16} color={c.primary} />
        </Pressable>
      </View>

      {draft.freeCut ? null : <StyleAdvisor catalog={catalog} />}

      {draft.freeCut ? (
        <View style={{ gap: 10, padding: 16, borderWidth: 1, borderColor: alpha(c.primary, 0.5), backgroundColor: alpha(c.primary, 0.08) }}>
          <Tx font="bodyBold" size={15} color={c.primary}>
            Corte gratis de fidelización
          </Tx>
          <Tx size={13.6}>El corte va incluido a 0 €. Puedes añadir otros servicios, que se cobran aparte.</Tx>
          <Pill tone="soft" height={44} label="Reservar sin corte gratis" onPress={() => setDraft({ freeCut: false })} />
        </View>
      ) : null}

      {!draft.freeCut && catalog.packs.length > 0 ? (
        <View style={{ gap: 12 }}>
          <GroupHeading icon={<Sparkles size={24} color={c.primary} />} title="Packs" detail="Un pack ya incluye sus servicios" />
          {catalog.packs.map((p) => (
            <Option
              key={p.id}
              name={p.name}
              detail={p.comingSoon ? "Próximamente" : [...p.includedServiceIds.map(nameOf).filter(Boolean), ...p.extras.map((e) => e.name)].join(" + ") || p.description}
              price={p.price}
              selected={draft.packId === p.id}
              disabled={p.comingSoon}
              onPress={() => {
                const next = draft.packId === p.id ? null : p.id;
                const included = catalog.packs.find((x) => x.id === next)?.includedServiceIds ?? [];
                setDraft({ packId: next, serviceIds: draft.serviceIds.filter((id) => !included.includes(id)) });
              }}
            />
          ))}
        </View>
      ) : null}

      <View style={{ gap: 12 }}>
        <GroupHeading
          icon={<Sparkles size={24} color={c.primary} />}
          title={draft.freeCut ? "Servicios" : "Servicios Adicionales"}
          detail={draft.freeCut ? "Tu corte gratis ya está incluido" : "Puedes seleccionar varios servicios"}
        />
        {catalog.services.map((s) => {
          const included = !!pack?.includedServiceIds.includes(s.id);
          return (
            <Option
              key={s.id}
              name={s.name}
              detail={free.includes(s.id) ? "GRATIS · Incluido" : s.comingSoon ? "Próximamente" : included ? "Incluido en el pack" : s.description}
              price={free.includes(s.id) ? 0 : s.price}
              selected={free.includes(s.id) || draft.serviceIds.includes(s.id)}
              disabled={s.comingSoon || included || free.includes(s.id)}
              onPress={() => setDraft({ serviceIds: toggle(draft.serviceIds, s.id) })}
            />
          );
        })}
      </View>

      {catalog.addons.length > 0 ? (
        <View style={{ gap: 12 }}>
          <GroupHeading icon={<Sparkles size={24} color={c.primary} />} title="Extras" detail="Añade lo que quieras a tu cita" />
          {catalog.addons.map((a) => (
            <Option
              key={a.id}
              name={a.name}
              detail={a.comingSoon ? "Próximamente" : null}
              price={a.price}
              selected={draft.addonIds.includes(a.id)}
              disabled={a.comingSoon}
              onPress={() => setDraft({ addonIds: toggle(draft.addonIds, a.id) })}
            />
          ))}
        </View>
      ) : null}

      <View>
        <GroupHeading icon={<Music size={24} color={c.primary} />} title="Elige tu música" detail="Añade un enlace a tu playlist favorita (Spotify, YouTube) para ponerla durante tu cita" />
        <Tx font="bodyMedium" size={14} style={{ marginTop: 16, marginBottom: 8 }}>
          Enlace de playlist (opcional)
        </Tx>
        <TextInput
          accessibilityLabel="Enlace de playlist"
          style={{ minHeight: 46, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: alpha(c.foreground, 0.25), backgroundColor: c.card, color: c.foreground, fontFamily: fonts.body, fontSize: 16 }}
          placeholder="https://open.spotify.com/playlist/..."
          placeholderTextColor={c.mutedForeground}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          textContentType="URL"
          value={draft.playlistUrl}
          onChangeText={(playlistUrl) => setDraft({ playlistUrl })}
        />
        <Tx size={12} color={playlist && !/^https?:\/\/\S+$/i.test(playlist) ? c.destructive : c.mutedForeground} style={{ marginTop: 8 }}>
          {playlist && !/^https?:\/\/\S+$/i.test(playlist)
            ? "El enlace debe empezar por https://"
            : "Añade tu playlist y la pondremos durante tu cita. ¡Disfruta de tu música favorita!"}
        </Tx>
      </View>
    </View>
  );
}

type ConfirmProps = {
  draft: Draft;
  lines: { label: string; price: number }[];
  quote: QuoteBookingOutput | null;
  signedIn: boolean;
  code: string;
  onCode: (code: string) => void;
  checking: boolean;
  onApply: (code: string) => void;
  onSignIn: () => void;
  problem: string | null;
};

export function ConfirmStep({ draft, lines, quote, signedIn, code, onCode, checking, onApply, onSignIn, problem }: ConfirmProps) {
  const c = useThemeColors();
  const items = quote?.items ?? lines;
  const total = quote?.total ?? lines.reduce((sum, l) => sum + l.price, 0);
  const date = draft.date ? parseKey(draft.date) : null;
  const applied = !!quote?.coupon?.valid;
  return (
    <View style={{ gap: 16 }}>
      <StepHeading kicker="04 / Todo listo" title="Tu próxima" accent="visita." icon={<Check size={29} color={c.primary} />} />
      <View style={{ backgroundColor: c.card, borderTopWidth: 3, borderTopColor: c.primary }}>
        <View style={{ padding: 24 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10.4 }}>
            <CalendarDays size={19} color={c.primary} />
            <Tx font="bodyBold" size={16} style={{ flex: 1 }}>
              {draft.date && date ? `${capitalize(longDate(draft.date).split(" ")[0] ?? "")}, ${date.day} ${capitalize(MONTHS[date.month] ?? "")}` : ""}
            </Tx>
          </View>
          <Tx font="black" size={48} lh={1.1} style={{ marginLeft: 29.6, marginTop: 4, fontVariant: ["tabular-nums"] }}>
            {draft.time?.slice(0, 5)}
          </Tx>
          <View style={{ marginTop: 16 }}>
            <Dashed color={c.border} />
          </View>
          <View style={{ paddingVertical: 16, gap: 8 }}>
            {items.map((item, i) => (
              <View key={`${item.label}${i}`} style={{ flexDirection: "row", gap: 11.2 }}>
                <Scissors size={16} color={c.mutedForeground} style={{ marginTop: 2 }} />
                <Tx size={13.6} style={{ flex: 1 }}>
                  {item.label} ({euro(item.price)})
                </Tx>
              </View>
            ))}
          </View>
          {quote && quote.discount > 0 ? (
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 16, paddingBottom: 16 }}>
              <Tx size={12.8} color={c.primary} style={{ flex: 1 }}>
                Cupón {quote.coupon?.code}
              </Tx>
              <Tx size={12.8} color={c.primary}>
                −{euro(quote.discount)}
              </Tx>
            </View>
          ) : null}
          <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: c.foreground }}>
            <Tx size={12.8} style={{ flex: 1 }}>
              Total en la barbería
            </Tx>
            <Tx font="black" size={48} lh={1.1} color={c.primary}>
              {euro(total)}
            </Tx>
          </View>
        </View>
        <Dashed color={alpha(c.foreground, 0.3)} />
      </View>

      {draft.freeCut ? null : (
      <View style={{ gap: 12.8, paddingVertical: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ticket size={16} color={c.primary} />
          <Tx accessibilityRole="header" font="bodyBold" size={12.8}>
            Código de descuento
          </Tx>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <TextInput
            accessibilityLabel="Código de descuento"
            style={{ flex: 1, minHeight: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, borderColor: alpha(c.foreground, 0.25), backgroundColor: c.card, color: c.foreground, fontFamily: fonts.body, fontSize: 16 }}
            placeholder="Introduce tu código"
            placeholderTextColor={c.mutedForeground}
            autoCapitalize="characters"
            autoCorrect={false}
            editable={!applied}
            value={code}
            onChangeText={onCode}
            returnKeyType="done"
            onSubmitEditing={() => onApply(code.trim())}
          />
          <Pill
            tone="soft"
            height={44}
            label={applied ? "Quitar" : "Aplicar"}
            busy={checking}
            disabled={!applied && !code.trim()}
            onPress={() => {
              if (applied) {
                onCode("");
                onApply("");
              } else onApply(code.trim());
            }}
          />
        </View>
        {quote?.coupon ? (
          <Tx accessibilityLiveRegion="polite" size={12.8} color={quote.coupon.valid ? c.primary : c.destructive}>
            {quote.coupon.message}
          </Tx>
        ) : null}
      </View>
      )}

      {!signedIn ? (
        <Pill label="Iniciar sesión / Registrarse" height={52} onPress={onSignIn} />
      ) : null}

      <View style={{ flexDirection: "row", gap: 10.4, padding: 13.6, borderRadius: 8, borderWidth: 1, borderColor: alpha(c.warning, 0.35), backgroundColor: alpha(c.warning, 0.07) }}>
        <TriangleAlert size={21} color={c.warning} />
        <View style={{ flex: 1 }}>
          <Tx font="bodyBold" size={12.8} lh={1.5}>
            No tienes que pagar ahora.
          </Tx>
          <Tx size={12.8} lh={1.5}>
            El pago se realizará en la barbería.
          </Tx>
        </View>
      </View>

      {problem ? (
        <Tx accessibilityLiveRegion="polite" size={14} color={c.destructive}>
          {problem}
        </Tx>
      ) : null}
    </View>
  );
}
