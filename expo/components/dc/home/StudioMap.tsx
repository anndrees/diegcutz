import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { tick } from "@/lib/haptics";
import { alpha, useThemeColors } from "@/lib/theme";

import { ArrowUpRight, MapPin } from "../icons";
import { Tx } from "../Tx";

// The studio, as the website's map places it.
const LAT = 38.438321;
const LNG = -0.838865;
const ZOOM = 16;
const TILE = 256;
const HEIGHT = 190;

// Where the studio falls on the world grid of map tiles at this zoom, in tiles.
const worldX = ((LNG + 180) / 360) * 2 ** ZOOM;
const worldY = ((1 - Math.log(Math.tan((LAT * Math.PI) / 180) + 1 / Math.cos((LAT * Math.PI) / 180)) / Math.PI) / 2) * 2 ** ZOOM;

/** The studio on the map, as on the website: a still map centred on the red pin; a tap opens directions. */
export function StudioMap({ onOpen }: { onOpen: () => void }) {
  const c = useThemeColors();
  const [width, setWidth] = useState(0);
  const left = width / 2 - worldX * TILE;
  const top = HEIGHT / 2 - worldY * TILE;
  const tiles: { x: number; y: number }[] = [];
  if (width > 0) {
    for (let x = Math.floor(worldX - width / 2 / TILE); x <= Math.floor(worldX + width / 2 / TILE); x++) {
      for (let y = Math.floor(worldY - HEIGHT / 2 / TILE); y <= Math.floor(worldY + HEIGHT / 2 / TILE); y++) tiles.push({ x, y });
    }
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Cómo llegar: Carrer Sant Antoni, 03640 Monóvar, Alicante"
      className="active:opacity-80"
      style={{ borderRadius: 20, overflow: "hidden", borderWidth: 1, borderColor: c.foreground, backgroundColor: c.card }}
      onPress={() => {
        tick();
        onOpen();
      }}
    >
      <View style={{ height: HEIGHT, overflow: "hidden", backgroundColor: c.muted }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {tiles.map(({ x, y }) => (
          <Image
            key={`${x}-${y}`}
            source={`https://tile.openstreetmap.org/${ZOOM}/${x}/${y}.png`}
            style={{ position: "absolute", left: left + x * TILE, top: top + y * TILE, width: TILE, height: TILE }}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        ))}
        <View pointerEvents="none" style={{ position: "absolute", left: width / 2 - 17, top: HEIGHT / 2 - 34, width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: c.primary, borderWidth: 2, borderColor: c.card }}>
          <MapPin size={18} color={c.primaryForeground} />
        </View>
        <View pointerEvents="none" style={{ position: "absolute", right: 0, bottom: 0, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: alpha(c.card, 0.85) }}>
          <Tx size={9} color={c.mutedForeground}>
            © OpenStreetMap
          </Tx>
        </View>
      </View>
      <View style={{ minHeight: 52, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 10 }}>
        <MapPin size={14} color={c.mutedForeground} />
        <Tx size={12.8} color={c.mutedForeground} style={{ flex: 1 }}>
          Carrer Sant Antoni · 03640 Monóvar, Alicante
        </Tx>
        <Tx font="bodyStrong" size={11} ls={0.08} upper color={c.primary}>
          Cómo llegar
        </Tx>
        <ArrowUpRight size={16} color={c.primary} />
      </View>
    </Pressable>
  );
}
