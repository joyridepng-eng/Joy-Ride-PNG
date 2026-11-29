import { Tabs } from "expo-router";
import { Image } from "expo-image";
import React from "react";
import { StyleSheet, View } from "react-native";

import { HapticTab } from "@/components/haptic-tab";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useRiderAuth } from "@/contexts/rider-auth-context";

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { session } = useRiderAuth();

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.watermarkLayer}>
        <Image
          contentFit="contain"
          source={require("../../assets/images/joyride-watermark.png")}
          style={styles.watermarkImage}
        />
      </View>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[colorScheme ?? "light"].tint,
          headerShown: false,
          tabBarButton: HapticTab,
          sceneStyle: { backgroundColor: "transparent" },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color }) => (
              <IconSymbol size={28} name="house.fill" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="request-ride"
          options={{
            title: "Book Ride",
            tabBarIcon: ({ color }) => (
              <IconSymbol size={28} name="paperplane.fill" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="ride-status"
          options={{ title: "My Ride", href: session ? undefined : null }}
        />
        <Tabs.Screen
          name="receipt"
          options={{ title: "Receipt", href: session ? undefined : null }}
        />
        <Tabs.Screen name="explore" options={{ href: null }} />
        <Tabs.Screen name="feedback" options={{ href: null }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  watermarkLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  watermarkImage: {
    width: "100%",
    height: "55%",
    opacity: 0.22,
  },
});
