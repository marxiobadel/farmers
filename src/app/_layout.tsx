import { processSyncQueue } from '@/config/sync-manager';
import { SessionProvider } from "@/context/auth-context";
import { ThemeProvider } from "@/context/theme-context";
import NetInfo from '@react-native-community/netinfo';
import { useFonts } from "expo-font";
import { Slot, SplashScreen } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { JSX, useEffect, useState } from "react";
import "react-native-reanimated";

import { QueryProvider } from "@/providers/query-provider";
import "../../global.css";

// Empêche la fermeture automatique du splash screen jusqu'à ce que les polices soient chargées et que l'application soit prête.
SplashScreen.preventAutoHideAsync().catch(() => {
	// Ignore les erreurs, car cela peut échouer sur certaines plateformes ou dans certains scénarios (ex: redémarrage rapide)
});

/**
 * Composant intermédiaire pour accéder au ThemeContext
 * Il gère l'affichage des écrans et la couleur de la StatusBar
 */
function AppContent() {
	return (
		<>
			<Slot />
			<StatusBar style="auto" />
		</>
	);
}

export default function RootLayout(): JSX.Element | null {
	const [fontsLoaded, fontError] = useFonts({
		SpaceMono: require("@/assets/fonts/SpaceMono-Regular.ttf"),
	});

	const [isReady, setIsReady] = useState(false);

	useEffect(() => {
        let timeoutId: NodeJS.Timeout;

        // Proceed if fonts loaded successfully OR if they failed
        if (fontsLoaded || fontError) {
            if (fontError) {
                console.error("Error loading fonts:", fontError);
            }
            
            timeoutId = setTimeout(async () => {
                await SplashScreen.hideAsync();
                setIsReady(true);
            }, 300);
        }

        // Cleanup function
        return () => {
            if (timeoutId) clearTimeout(timeoutId);
        };
    }, [fontsLoaded, fontError]);

	useEffect(() => {
		// S'abonne aux changements d'état d'internet
		const unsubscribe = NetInfo.addEventListener(state => {
			if (state.isConnected && state.isInternetReachable) {
				// Dès qu'internet revient, on lance la synchronisation silencieuse
				processSyncQueue();
			}
		});

		// Essayer de synchroniser au démarrage de l'application
		processSyncQueue();

		return () => {
			unsubscribe(); // Nettoyage
		};
	}, []);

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