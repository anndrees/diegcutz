import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { useRouter } from "expo-router";

import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { reportReview, type GetHomeOutput } from "@/lib/api.gen";
import { hideAuthor, showAuthor, useHiddenAuthors } from "@/lib/hidden-authors";
import { MONTHS, parseKey } from "@/lib/format";
import { alpha, useThemeColors } from "@/lib/theme";

import { Star } from "../icons";
import { Tx } from "../Tx";

type Reviews = GetHomeOutput["reviews"];
const SECONDS = 10;

function Stars({ value, size, off }: { value: number; size: number; off: string }) {
  const c = useThemeColors();
  return (
    <View accessibilityLabel={`${value} de 5`} style={{ flexDirection: "row", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Star key={s} size={size} color={s <= value ? c.primary : off} fill={s <= value ? c.primary : "transparent"} />
      ))}
    </View>
  );
}

/** Reviews as the website's mobile home shows them: the score, one review on ink that changes every ten seconds, and the rest as chips. */
export function ReviewsShowcase({ reviews: all }: { reviews: Reviews }) {
  const c = useThemeColors();
  const router = useRouter();
  const toast = useToast();
  const { signedIn } = useAccount();
  const hiddenAuthors = useHiddenAuthors();
  // Reviews by authors this person hid are gone at once, here and in the row of chips.
  const reviews = { ...all, items: all.items.filter((r) => !r.username || !hiddenAuthors.includes(r.username)) };
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const total = reviews.items.length;
  useEffect(() => {
    if (total < 2 || held) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % total), SECONDS * 1000);
    return () => clearInterval(timer);
  }, [total, held]);
  const current = reviews.items[index % Math.max(total, 1)];
  if (!current) return null;
  const { year, month, day } = parseKey(current.date);
  const segments = Math.min(total, 12);
  const long = (current.comment?.length ?? 0) > 120;
  const user = current.username || "cliente";
  return (
    <View accessibilityLabel="Reseñas de clientes" style={{ paddingTop: 44 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, marginBottom: 19 }}>
        <Tx font="displayMedium" size={11.5} ls={0.18} upper color={c.mutedForeground}>
          Reseñas
        </Tx>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <Tx font="display" size={44.8} lh={0.95} ls={-0.04}>
            {reviews.average.toFixed(1)}
          </Tx>
          <View style={{ gap: 6 }}>
            <Stars value={Math.round(reviews.average)} size={16} off={alpha(c.foreground, 0.2)} />
            <Tx size={13.6} lh={1.2} color={c.mutedForeground}>
              {reviews.count} valoraciones reales
            </Tx>
          </View>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Reseña de @${user}: ${current.comment ?? "sin comentario"}. Toca para ver la siguiente`}
        onPressIn={() => setHeld(true)}
        onPressOut={() => setHeld(false)}
        onPress={() => setIndex((i) => (i + 1) % total)}
        style={{
          marginHorizontal: 16,
          minHeight: 304,
          borderRadius: 28,
          padding: 22,
          backgroundColor: c.foreground,
          experimental_backgroundImage: `linear-gradient(135deg, ${c.foreground} 55%, ${alpha(c.primary, 0.42)})`,
          overflow: "hidden",
        }}
      >
        <View style={{ flexDirection: "row", gap: 4 }}>
          {Array.from({ length: segments }, (_, s) => (
            <View key={s} style={{ flex: 1, height: 2, borderRadius: 2, backgroundColor: alpha(c.background, s === index % segments ? 1 : 0.25) }} />
          ))}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 26, opacity: 0.85 }}>
          <Stars value={current.rating} size={13} off={alpha(c.background, 0.25)} />
          <Tx size={12} ls={0.1} upper color={alpha(c.background, 0.75)}>
            {day} {(MONTHS[month] ?? "").slice(0, 3)} {year}
          </Tx>
        </View>
        <Tx
          font={current.comment ? "serif" : "serifItalic"}
          size={long ? 20 : 30.4}
          lh={long ? 1.25 : 1.12}
          ls={-0.01}
          color={alpha(c.background, current.comment ? 1 : 0.7)}
          style={{ flex: 1, marginVertical: 26 }}
        >
          {current.comment || "Cinco estrellas sin necesidad de palabras."}
        </Tx>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.primary }}>
            <Tx font="display" size={12} color={c.background}>
              {user.slice(0, 2).toUpperCase()}
            </Tx>
          </View>
          <Tx font="displayBold" size={16} color={c.background} numberOfLines={1} style={{ flex: 1 }}>
            @{user}
          </Tx>
          <Tx font="display" size={25} lh={1.1} color={c.background}>
            {String((index % total) + 1).padStart(2, "0")}
            <Tx font="displayBold" size={12} color={alpha(c.background, 0.6)}>
              /{total}
            </Tx>
          </Tx>
        </View>
      </Pressable>

      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 18, paddingHorizontal: 22 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Denunciar la reseña de @${user}`}
          className="active:opacity-60"
          style={{ minHeight: 44, justifyContent: "center" }}
          onPress={() => {
            if (!signedIn) return router.push("/acceso");
            reportReview({ reviewId: current.id }).then(
              () => toast.show({ message: "Denuncia enviada. La barbería la revisará." }),
              () => toast.show({ message: "No se pudo enviar la denuncia. Inténtalo de nuevo." }),
            );
          }}
        >
          <Tx size={12.5} color={c.mutedForeground} style={{ textDecorationLine: "underline" }}>
            Denunciar reseña
          </Tx>
        </Pressable>
        {current.username ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ocultar las reseñas de @${user}`}
            className="active:opacity-60"
            style={{ minHeight: 44, justifyContent: "center" }}
            onPress={() => {
              const name = current.username ?? "";
              hideAuthor(name);
              setIndex(0);
              toast.show({ message: `Ya no verás las reseñas de @${name}.`, action: { label: "Deshacer", onPress: () => showAuthor(name) } });
            }}
          >
            <Tx size={12.5} color={c.mutedForeground} style={{ textDecorationLine: "underline" }}>
              Ocultar a @{user}
            </Tx>
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16, paddingTop: 12 }}>
        {reviews.items.slice(0, 12).map((r) => (
          <View
            key={r.id}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1, borderColor: c.border }}
          >
            <Stars value={r.rating} size={11} off={alpha(c.foreground, 0.2)} />
            <Tx size={13.6} lh={1.3}>
              {r.comment ? `“${r.comment.length > 70 ? `${r.comment.slice(0, 70)}…` : r.comment}”` : "Sin comentario"}
            </Tx>
            <Tx size={13.6} lh={1.3} color={c.mutedForeground}>
              @{r.username || "cliente"}
            </Tx>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
