import { useSession } from "@/context/auth-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import {
    Alert,
    Platform,
    SafeAreaView,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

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

const ProfileScreen = () => {
    const { signOut } = useSession();

    const handleLogout = () => {
        confirmLogout(signOut);
    };

    return (
        <SafeAreaView className="flex-1 dark:bg-gray-600">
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
        </SafeAreaView>
    );
};

export default ProfileScreen;
