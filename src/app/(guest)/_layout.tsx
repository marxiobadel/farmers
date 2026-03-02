import { useSession } from "@/context/auth-context";
import { Stack } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";

export default function GuestLayout() {
    const { session, isLoading } = useSession();

    if (isLoading) {
        return (
            <View className="flex-1 justify-center items-center bg-white dark:bg-gray-900">
                <ActivityIndicator size="large" color="#3b82f6" />
                <Text className="mt-2 text-gray-700 dark:text-white">Chargement...</Text>
            </View>
        )
    }

    if (session) {
        // return <Redirect href="/(app)/(tabs)" />
    }

    return (
        <Stack screenOptions={{ animation: "slide_from_right", headerShown: false }}>
            <Stack.Screen name="login" />
        </Stack>
    );
}
