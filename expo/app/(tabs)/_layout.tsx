import { Tabs } from "expo-router/js-tabs";
import { View } from "react-native";

import { Ground } from "@/components/dc/Ground";
import { TabBar } from "@/components/dc/TabBar";
import { TopHeader } from "@/components/dc/TopHeader";
import { tabs } from "@/lib/tabs";

/** The app shell of the website's mobile version: the wordmark header on top, the five sections at the bottom. */
export default function TabsLayout() {
  return (
    <View className="flex-1 bg-background">
      <Ground />
      <TopHeader />
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: "transparent" } }}
      >
        {tabs.map((tab) => (
          <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.label }} />
        ))}
      </Tabs>
    </View>
  );
}
