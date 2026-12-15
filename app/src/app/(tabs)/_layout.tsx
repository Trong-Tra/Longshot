import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppHeader } from "@/AppHeader";
import { Intro } from "@/Intro";
import { IconAssets, IconHome, IconMarket, IconShoot } from "@/icons";
import { C } from "@/theme";
import { DataCredit, T } from "@/ui";

type BottomTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

const TABS = [
  { name: "index", label: "Home", Icon: IconHome },
  { name: "market", label: "Market", Icon: IconMarket },
  { name: "shoot", label: "Shoot", Icon: null },
  { name: "assets", label: "Assets", Icon: IconAssets },
] as const;

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: C.border,
        backgroundColor: C.bg,
        paddingTop: 5,
        paddingBottom: Math.max(insets.bottom, 12),
        gap: 5,
      }}
    >
      <DataCredit />
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: "row",
          justifyContent: "space-around",
          alignItems: "center",
        }}
      >
        {TABS.map((tab) => {
          const index = state.routes.findIndex((r) => r.name === tab.name);
          const focused = state.index === index;
          const color = focused ? C.text : C.muted;
          return (
            <Pressable
              key={tab.name}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.label}
              onPress={() =>
                index >= 0 && navigateToTab(state.routes[index].key)
              }
              style={{ width: 72, minHeight: 48, alignItems: "center", gap: 4 }}
            >
              {tab.Icon ? (
                <tab.Icon color={color} />
              ) : (
                <View
                  style={{
                    width: 40,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: C.accent,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <IconShoot />
                </View>
              )}
              <T size={12} bold={focused} color={color}>
                {tab.label}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <AppHeader />
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: C.bg },
        }}
      >
        {TABS.map((t) => (
          <Tabs.Screen
            key={t.name}
            name={t.name}
            options={{ title: t.label }}
          />
        ))}
      </Tabs>
      <Intro />
    </View>
  );
}
