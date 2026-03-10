import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
    Alert,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Utility function to confirm logout across platforms
const confirmLogout = (onConfirm: () => void) => {
    if (Platform.OS === "web") {
        if (window.confirm("Are you sure you want to logout?")) {
            onConfirm();
        }
    } else {
        Alert.alert(
            "Déconnexion",
            "Êtes-vous sûr de vouloir vous déconnecter ?",
            [
                { text: "Annuler", style: "cancel" },
                { text: "Se déconnecter", style: "destructive", onPress: onConfirm },
            ],
            { cancelable: true }
        );
    }
};

const SettingScreen = () => {
    const { signOut } = useSession();

    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

    const handleLogout = () => {
        confirmLogout(signOut);
    };

    return (
        <View
            className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}
            style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
        >
            <View className={`px-6 py-4 flex-row items-center justify-between bg-white dark:bg-gray-800 shadow-sm z-10 rounded-b-3xl`}>
                <TouchableOpacity onPress={() => router.back()} className={`w-10 h-10 items-center justify-center rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    <Feather name="arrow-left" size={20} color={isDark ? '#FFF' : '#111827'} />
                </TouchableOpacity>
                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Paramètres de la ferme
                </Text>
                <View className="w-10" />
            </View>
            <ScrollView contentContainerStyle={{ paddingTop: 40 }}>
                <TouchableOpacity
                    onPress={handleLogout}
                    className="flex-row items-center bg-red-100 dark:bg-red-900 py-4 px-5 rounded-lg mx-4"
                >
                    <View className="bg-red-100 dark:bg-red-900 p-1.5 rounded-full">
                        <MaterialCommunityIcons name="logout" size={20} color="red" />
                    </View>
                    <Text className="pl-2 text-base text-red-600 dark:text-red-400">
                        Se déconnecter du compte
                    </Text>
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
};

export default SettingScreen;
