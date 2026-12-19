import type { ReactNode } from "react";
import { View } from "react-native";

import { Ground } from "./Ground";

/** A customer screen: the paper with its dots, opaque so the section behind never shows through. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <View className="flex-1 bg-background">
      <Ground />
      {children}
    </View>
  );
}
