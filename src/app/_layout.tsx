import { SessionProvider } from "@/context/auth-context";
import { ThemeProvider } from "@/context/theme-context";
import { useFonts } from "expo-font";
import { Slot, SplashScreen } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { JSX, useEffect, useState } from "react";
import "react-native-reanimated";

import { QueryProvider } from "@/providers/query-provider";
import "../../global.css";

// Empêche la fermeture automatique du splash screen
SplashScreen.preventAutoHideAsync();

/**
 * Composant intermédiaire pour accéder au ThemeContext
 * Il gère l'affichage des écrans et la couleur de la StatusBar
 */
function AppContent() {
  return (
    <>
      <Slot />
      <StatusBar style={'light'} />
    </>
  );
}

export default function RootLayout(): JSX.Element | null {
  const [fontsLoaded] = useFonts({
    SpaceMono: require("@/assets/fonts/SpaceMono-Regular.ttf"),
  });

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (fontsLoaded) {
      setTimeout(async () => {
        await SplashScreen.hideAsync();
        setIsReady(true);
      }, 300);
    }
  }, [fontsLoaded]);

  if (!fontsLoaded || !isReady) return null;

  return (
    <QueryProvider>
      <SessionProvider>
        <ThemeProvider>
          <AppContent />
        </ThemeProvider>
      </SessionProvider>
    </QueryProvider>
  );
}