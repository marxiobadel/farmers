import { useFonts } from "expo-font";
import { Slot, SplashScreen } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { MotiView } from "moti";
import React, { JSX, useEffect, useState } from "react";
import "react-native-reanimated";

import { SessionProvider } from "@/context/auth-context";
import { ThemeProvider } from "@/context/theme-context";

import "../../global.css";

// Empêche la fermeture automatique du splash
SplashScreen.preventAutoHideAsync();

export default function RootLayout(): JSX.Element | null {
  const [fontsLoaded] = useFonts({
    SpaceMono: require("@/assets/fonts/SpaceMono-Regular.ttf"),
  });

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (fontsLoaded) {
      // Petit délai pour permettre à la transition d'être visible
      setTimeout(async () => {
        await SplashScreen.hideAsync();
        setIsReady(true);
      }, 300); // facultatif, améliore la fluidité visuelle
    }
  }, [fontsLoaded]);

  if (!fontsLoaded || !isReady) return null;

  return (
    <SessionProvider>
      <ThemeProvider>
        {/* Animation d'entrée */}
        <MotiView
          from={{ opacity: 0, translateY: 20 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: "timing", duration: 600 }}
          style={{ flex: 1 }}
        >
          <Slot />
          <StatusBar style="auto" />
        </MotiView>
      </ThemeProvider>
    </SessionProvider>
  );
}
