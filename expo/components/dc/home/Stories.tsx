import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Linking, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { GetHomeOutput } from "@/lib/api.gen";
import { useEventListener } from "expo";

import { tick } from "@/lib/haptics";
import { video } from "@/lib/video";
import { alpha, useThemeColors } from "@/lib/theme";

import { ArrowUpRight, CalendarPlus, X } from "../icons";
import { Tx } from "../Tx";

type Group = GetHomeOutput["stories"][number];
const RING = 70;
const SECONDS = 5;
// A video story runs to its end, and no longer than this.
const VIDEO_SECONDS = 20;

type VideoPackage = NonNullable<typeof video>;

function StoryVideo({ pkg, url, onEnd }: { pkg: VideoPackage; url: string; onEnd: () => void }) {
  const player = pkg.useVideoPlayer(url, (p) => {
    p.muted = true;
    p.loop = false;
    p.play();
  });
  useEventListener(player, "playToEnd", onEnd);
  return <pkg.VideoView player={player} style={{ flex: 1 }} contentFit="cover" nativeControls={false} />;
}

/** The row of circles under the greeting and the full-screen viewer they open, as on the website's mobile home. */
export function Stories({ groups, onBook }: { groups: Group[]; onBook: () => void }) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  // An installed build from before the video player shows the pictures only.
  const shown = video ? groups : groups.map((g) => ({ ...g, items: g.items.filter((i) => !i.video) })).filter((g) => g.items.length);
  const [at, setAt] = useState<{ g: number; i: number } | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const progress = useRef(new Animated.Value(0)).current;
  const group = at ? shown[at.g] : undefined;
  const current = at ? group?.items[at.i] : undefined;

  const next = () =>
    setAt((st) => {
      if (!st) return null;
      if (st.i + 1 < (shown[st.g]?.items.length ?? 0)) return { g: st.g, i: st.i + 1 };
      return st.g + 1 < shown.length ? { g: st.g + 1, i: 0 } : null;
    });
  const prev = () => setAt((st) => (!st ? null : st.i > 0 ? { g: st.g, i: st.i - 1 } : st.g > 0 ? { g: st.g - 1, i: 0 } : st));

  useEffect(() => {
    if (!at || !group) return;
    setSeen((list) => (list.includes(group.key) ? list : [...list, group.key]));
    progress.setValue(0);
    const run = Animated.timing(progress, { toValue: 1, duration: (current?.video ? VIDEO_SECONDS : SECONDS) * 1000, easing: Easing.linear, useNativeDriver: false });
    run.start(({ finished }) => {
      if (finished) next();
    });
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at?.g, at?.i]);

  const ring = (key: string, content: React.ReactNode, isSeen: boolean) => (
    <View
      style={{
        width: RING,
        height: RING,
        borderRadius: RING / 2,
        padding: 2.5,
        backgroundColor: isSeen ? alpha(c.foreground, 0.2) : c.primary,
        experimental_backgroundImage: isSeen ? undefined : `linear-gradient(135deg, ${c.primary}, ${c.foreground}, ${c.primary})`,
      }}
    >
      <View
        key={key}
        style={{
          flex: 1,
          borderRadius: RING / 2,
          borderWidth: 2.5,
          borderColor: c.background,
          backgroundColor: c.foreground,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {content}
      </View>
    </View>
  );

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel="Historias del estudio"
        contentContainerStyle={{ gap: 14, paddingHorizontal: 16, paddingTop: 18, paddingBottom: 6 }}
      >
        <Pressable accessibilityRole="button" accessibilityLabel="Reservar" className="active:opacity-70" style={{ alignItems: "center", gap: 6 }} onPress={onBook}>
          {ring("book", <CalendarPlus size={22} color={c.background} />, false)}
          <Tx font="bodyStrong" size={10.5} lh={1.3}>
            Reservar
          </Tx>
        </Pressable>
        {shown.map((g, gi) => (
          <Pressable
            key={g.key}
            accessibilityRole="button"
            accessibilityLabel={`Ver historias: ${g.name}`}
            className="active:opacity-70"
            style={{ alignItems: "center", gap: 6 }}
            onPress={() => {
              tick();
              setAt({ g: gi, i: 0 });
            }}
          >
            {ring(
              g.key,
              g.items.find((i) => !i.video) ? (
                <Image source={g.items.find((i) => !i.video)?.url} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <Tx font="brand" size={16} color={c.background}>
                  DC
                </Tx>
              ),
              seen.includes(g.key),
            )}
            <Tx font="bodyStrong" size={10.5} lh={1.3} numberOfLines={1} style={{ maxWidth: 74 }}>
              {g.name}
            </Tx>
          </Pressable>
        ))}
      </ScrollView>

      <Modal visible={!!current} animationType="fade" onRequestClose={() => setAt(null)} statusBarTranslucent>
        {current && group && at ? (
          <View style={{ flex: 1, backgroundColor: c.foreground }}>
            {current.video && video ? (
              <StoryVideo key={current.id} pkg={video} url={current.url} onEnd={next} />
            ) : (
              <Image source={current.url} style={{ flex: 1 }} contentFit="cover" />
            )}
            <Pressable accessibilityLabel="Anterior" style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "40%" }} onPress={prev} />
            <Pressable accessibilityLabel="Siguiente" style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: "40%" }} onPress={next} />
            <View pointerEvents="none" style={{ position: "absolute", top: insets.top + 13, left: 11, right: 11, flexDirection: "row", gap: 4 }}>
              {group.items.map((item, i) => (
                <View key={item.id} style={{ flex: 1, height: 2.5, borderRadius: 2, overflow: "hidden", backgroundColor: alpha(c.background, i < at.i ? 1 : 0.3) }}>
                  {i === at.i ? (
                    <Animated.View
                      style={{ height: "100%", backgroundColor: c.background, width: progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }}
                    />
                  ) : null}
                </View>
              ))}
            </View>
            <View
              pointerEvents="box-none"
              style={{ position: "absolute", top: insets.top + 26, left: 16, right: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
            >
              <Tx font="displayBold" size={14.4} color={c.background}>
                DIEGCUTZ · {group.name}
              </Tx>
              <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" className="active:opacity-60" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }} onPress={() => setAt(null)}>
                <X size={24} color={c.background} />
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              className="active:opacity-80"
              style={{
                position: "absolute",
                left: 16,
                right: 16,
                bottom: insets.bottom + 19,
                minHeight: 46,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                borderRadius: 999,
                backgroundColor: c.primary,
              }}
              onPress={() => {
                tick();
                const link = current.linkUrl;
                setAt(null);
                if (link) void Linking.openURL(link);
                else onBook();
              }}
            >
              <Tx font="displayBold" size={14.4} color={c.background}>
                {current.linkUrl ? current.linkLabel || "Ver más" : "Reservar cita"}
              </Tx>
              <ArrowUpRight size={16} color={c.background} />
            </Pressable>
          </View>
        ) : null}
      </Modal>
    </>
  );
}
