import { PRIMARY_COLOR } from "@/constants/utils";
import { useSession } from "@/context/auth-context";
import { Redirect, Stack } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import colors from 'tailwindcss/colors';

export default function AppLayout() {
    const { session, isLoading } = useSession();

    if (isLoading) {
        return (
            <View className="flex-1 justify-center items-center bg-white dark:bg-gray-900">
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text className="mt-2 text-gray-700 dark:text-white">Chargement...</Text>
            </View>
        )
    }

    if (!session) {
        return <Redirect href='/login' />
    }

    return (
        <Stack screenOptions={{
            headerStyle: {
                // 3. Use actual Tailwind color objects (e.g., colors.white)
                backgroundColor: colors.white,
            },
            // Apply your custom green to the back button and header icons
            headerTintColor: PRIMARY_COLOR, 
            headerTitleStyle: {
                color: colors.gray[800] 
            },
            contentStyle: {
                backgroundColor: colors.gray[50], 
            },
            animation: "slide_from_right",
            headerTitleAlign: "center"
        }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="buildings/index" options={{ title: "Gérer les bâtiments" }} />
        </Stack>
    );
}