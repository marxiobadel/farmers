import { PRIMARY_COLOR } from "@/constants/utils";
import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { Redirect, Stack } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import colors from 'tailwindcss/colors';

export default function AppLayout() {
    const { session, isLoading } = useSession();

    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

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
                backgroundColor: isDark ? colors.gray[900] : colors.white, // Adapté au thème
            },
            headerTintColor: PRIMARY_COLOR, 
            headerTitleStyle: {
                color: isDark ? colors.white : colors.gray[800] 
            },
            contentStyle: {
                backgroundColor: isDark ? colors.gray[900] : colors.gray[50], 
            },
            animation: "slide_from_right", 
            headerTitleAlign: "center",
            headerShown: false,
        }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="buildings/index" options={{ title: "Gérer les bâtiments" }} />
        </Stack>
    );
}