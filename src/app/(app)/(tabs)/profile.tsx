import { useTheme } from "@/context/theme-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ProfileScreen = () => {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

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
                    Profil personnel
                </Text>
                <View className="w-10" />
            </View>

        </View>
    );
};

export default ProfileScreen;
