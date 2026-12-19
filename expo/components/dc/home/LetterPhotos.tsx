import { Image as ExpoImage } from "expo-image";
import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import Svg, { ClipPath, Defs, Image as SvgImage, Text as SvgText } from "react-native-svg";

import { fonts } from "@/lib/theme";

// The brand face's own advances for these letters, in thousandths of the size, so the photo sits exactly on its letter.
const LETTERS = [
  ["D", 871],
  ["I", 385],
  ["E", 805],
  ["G", 940],
  ["C", 875],
  ["U", 927],
  ["T", 815],
  ["Z", 815],
] as const;
const TRACKING = -0.02;
const ASCENT = 0.878;
const DESCENT = 0.21;
const INTERVAL = 3200;

type Props = { width: number; color: string; images: string[] };

/** The website's wordmark: DIEGCUTZ with a photo of the shop inside one letter at a time. */
export function LetterPhotos({ width, color, images }: Props) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const size = width / 6.7;
  const height = Math.round(size * 1.2);
  const baseline = (height - (ASCENT + DESCENT) * size) / 2 + ASCENT * size;

  useEffect(() => {
    if (images.length) void ExpoImage.prefetch(images);
  }, [images]);
  // As on the website, the photo moves on by itself only for people who have not asked for less motion.
  useEffect(() => {
    if (reduce || !images.length) return;
    const timer = setInterval(() => setStep((value) => value + 1), INTERVAL);
    return () => clearInterval(timer);
  }, [reduce, images.length]);

  const total = LETTERS.reduce((sum, [, advance]) => sum + (advance / 1000 + TRACKING) * size, 0) - TRACKING * size;
  let x = (width - total) / 2;
  const placed = LETTERS.map(([letter, advance]) => {
    const at = x;
    x += (advance / 1000 + TRACKING) * size;
    return { letter, at, wide: (advance / 1000) * size };
  });
  const active = placed[step % placed.length];
  const photo = images.length ? images[step % images.length] : undefined;
  const glyph = { fontFamily: fonts.brand, fontSize: size, y: baseline } as const;

  return (
    <View accessible accessibilityRole="header" accessibilityLabel="DIEGCUTZ" style={{ width, height }}>
      <Svg width={width} height={height}>
        {placed.map(({ letter, at }) => (
          <SvgText key={letter} x={at} fill={color} {...glyph}>
            {letter}
          </SvgText>
        ))}
      </Svg>
      {active && photo ? (
        <Animated.View key={step} entering={reduce ? undefined : FadeIn.duration(700)} style={{ position: "absolute", left: 0, top: 0 }}>
          <Svg width={width} height={height}>
            <Defs>
              <ClipPath id="dc-letter-photo">
                <SvgText x={active.at} {...glyph}>
                  {active.letter}
                </SvgText>
              </ClipPath>
            </Defs>
            <SvgImage href={{ uri: photo }} x={active.at} y={0} width={active.wide} height={height} preserveAspectRatio="xMidYMid slice" clipPath="url(#dc-letter-photo)" />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}
