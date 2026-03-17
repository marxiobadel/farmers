import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
    Alert,
    ScrollView,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface SettingsItemProps {
    icon: keyof typeof Feather.glyphMap;
    label: string;
    onPress?: () => void;
    value?: boolean;
    type?: "link" | "switch" | "action";
    isDark: boolean;
    isDestructive?: boolean;
}

const SettingsItem = ({ icon, label, onPress, value, type = "link", isDark, isDestructive = false }: SettingsItemProps) => (
    <TouchableOpacity
        onPress={type === 'link' || type === 'action' ? onPress : undefined}
        activeOpacity={0.7}
        disabled={type === 'switch'}
        className={`flex-row items-center justify-between p-4 mb-3 rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}
    >
        <View className="flex-row items-center">
            <View className={`w-10 h-10 rounded-full items-center justify-center ${isDestructive ? 'bg-red-100/10' : (isDark ? 'bg-gray-700' : 'bg-green-50')}`}>
                <Feather name={icon} size={20} color={isDestructive ? '#EF4444' : (isDark ? '#10B981' : '#16A34A')} />
            </View>
            <Text className={`ml-3 text-base font-medium ${isDestructive ? 'text-red-500' : (isDark ? 'text-gray-200' : 'text-gray-800')}`}>
                {label}
            </Text>
        </View>

        {type === 'link' && (
            <Feather name="chevron-right" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
        )}
        
        {type === 'switch' && (
            <Switch
                value={value}
                onValueChange={onPress}
                trackColor={{ false: isDark ? '#374151' : '#D1D5DB', true: '#16A34A' }}
                thumbColor="#FFFFFF"
            />
        )}
    </TouchableOpacity>
);

const SettingsScreen = () => {
    // Note: Assuming your useTheme hook exports a way to toggle or set the theme (e.g., toggleTheme or setTheme)
    const { currentTheme, toggleTheme, setTheme } = useTheme() as any; 
    const { user, signOut } = useSession();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

    const handleThemeChange = () => {
        if (toggleTheme) {
            toggleTheme();
        } else if (setTheme) {
            setTheme(isDark ? 'light' : 'dark');
        }
    };

    const handleSignOut = () => {
        Alert.alert(
            "Déconnexion",
            "Êtes-vous sûr de vouloir vous déconnecter ?",
            [
                { text: "Annuler", style: "cancel" },
                { 
                    text: "Se déconnecter", 
                    style: "destructive",
                    onPress: async () => {
                        await signOut();
                    }
                }
            ]
        );
    };

    return (
        <View className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`} style={{ paddingTop: insets.top }}>
            {/* Header */}
            <View className="px-6 py-4 bg-transparent z-10">
                <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Paramètres
                </Text>
            </View>

            <ScrollView 
                className="flex-1 px-4"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: insets.bottom + 100 }} // Gives breathing room above the tab bar
            >
                {/* En-tête de profil */}
                <View className="mb-8 mt-2 items-center">
                    <View className={`w-24 h-24 rounded-full items-center justify-center mb-3 ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}>
                        {user?.avatar_url ? (
                            // Replace with an Image component if you handle external avatars
                            <Feather name="user" size={40} color={isDark ? '#9CA3AF' : '#6B7280'} /> 
                        ) : (
                            <Feather name="user" size={40} color={isDark ? '#9CA3AF' : '#6B7280'} />
                        )}
                    </View>
                    <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {user?.fullname || `${user?.firstname || ''} ${user?.lastname || ''}`.trim() || 'Utilisateur'}
                    </Text>
                    <Text className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {user?.email || 'Aucune adresse email'}
                    </Text>
                    {user?.site && (
                        <View className={`mt-3 px-3 py-1 rounded-full ${isDark ? 'bg-green-900/40' : 'bg-green-100'}`}>
                            <Text className={`text-xs font-semibold ${isDark ? 'text-green-400' : 'text-green-700'}`}>
                                {user.site.name}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Section Général */}
                <Text className={`text-sm font-bold mb-3 ml-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    GÉNÉRAL
                </Text>
                <SettingsItem 
                    icon="user" 
                    label="Mon compte" 
                    onPress={() => router.push('/account')} 
                    isDark={isDark} 
                />
                <SettingsItem 
                    icon="shield" 
                    label="Sécurité" 
                    onPress={() => router.push('/security')} 
                    isDark={isDark} 
                />

                {/* Section Préférences */}
                <Text className={`text-sm font-bold mt-5 mb-3 ml-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    PRÉFÉRENCES
                </Text>
                <SettingsItem 
                    icon={isDark ? "moon" : "sun"} 
                    label="Mode sombre" 
                    type="switch"
                    value={isDark}
                    onPress={handleThemeChange} 
                    isDark={isDark} 
                />
                <SettingsItem 
                    icon="bell" 
                    label="Notifications" 
                    onPress={() => Alert.alert('Information', 'La gestion des notifications sera bientôt disponible.')} 
                    isDark={isDark} 
                />

                {/* Section Plus */}
                <Text className={`text-sm font-bold mt-5 mb-3 ml-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    PLUS
                </Text>
                <SettingsItem 
                    icon="help-circle" 
                    label="Support & FAQ" 
                    onPress={() => router.push('/support')} 
                    isDark={isDark} 
                />
                <SettingsItem 
                    icon="info" 
                    label="À propos de l'application" 
                    onPress={() => router.push('/about')} 
                    isDark={isDark} 
                />

                {/* Déconnexion */}
                <View className="mt-6 mb-4">
                    <SettingsItem 
                        icon="log-out" 
                        label="Se déconnecter" 
                        type="action"
                        onPress={handleSignOut} 
                        isDark={isDark} 
                        isDestructive={true}
                    />
                </View>
            </ScrollView>
        </View>
    );
};

export default SettingsScreen;