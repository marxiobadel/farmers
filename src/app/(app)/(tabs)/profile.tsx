import { APP_VERSION } from "@/config/env";
import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
    Alert,
    Image,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Composant réutilisable pour les éléments du menu
const MenuItem = ({ icon, title, subtitle, onPress, isDestructive = false, isDark }: any) => (
    <TouchableOpacity
        onPress={onPress}
        className={`flex-row items-center justify-between p-4 mb-3 rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-white'}`}
        style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 }}
    >
        <View className="flex-row items-center flex-1">
            <View className={`w-10 h-10 rounded-full items-center justify-center mr-4 ${isDestructive ? 'bg-red-100 dark:bg-red-900/30' : (isDark ? 'bg-gray-700' : 'bg-green-50')}`}>
                <Feather 
                    name={icon} 
                    size={20} 
                    color={isDestructive ? '#EF4444' : (isDark ? '#10B981' : '#075A21')} 
                />
            </View>
            <View className="flex-1">
                <Text className={`text-base font-semibold ${isDestructive ? 'text-red-500' : (isDark ? 'text-white' : 'text-gray-900')}`}>
                    {title}
                </Text>
                {subtitle && (
                    <Text className={`text-sm mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {subtitle}
                    </Text>
                )}
            </View>
        </View>
        {!isDestructive && (
            <Feather name="chevron-right" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
        )}
    </TouchableOpacity>
);

const ProfileScreen = () => {
    const { currentTheme } = useTheme();
    const { user, signOut } = useSession();
    
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

    const handleLogout = () => {
        Alert.alert(
            "Déconnexion",
            "Êtes-vous sûr de vouloir vous déconnecter ?",
            [
                { text: "Annuler", style: "cancel" },
                { 
                    text: "Se déconnecter", 
                    style: "destructive", 
                    onPress: () => signOut() 
                }
            ]
        );
    };

    return (
        <View
            className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}
            style={{ paddingTop: insets.top }}
        >
            {/* Header */}
            <View className={`px-6 py-4 flex-row items-center justify-between bg-transparent z-10`}>
                <TouchableOpacity 
                    onPress={() => router.back()} 
                    className={`w-10 h-10 items-center justify-center rounded-full ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}
                >
                    <Feather name="arrow-left" size={20} color={isDark ? '#FFF' : '#111827'} />
                </TouchableOpacity>
                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Profil personnel
                </Text>
                <View className="w-10" />
            </View>

            <ScrollView 
                className="flex-1 px-4 pt-2" 
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
            >
                {/* User Info Section */}
                <View className="items-center mb-8 mt-4">
                    <View className={`w-28 h-28 rounded-full items-center justify-center mb-4 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} border-4 shadow-sm`}>
                        {user?.avatar_url ? (
                            <Image source={{ uri: user.avatar_url }} className="w-full h-full rounded-full" />
                        ) : (
                            <Text className={`text-4xl font-bold ${isDark ? 'text-green-400' : 'text-green-700'}`}>
                                {user?.firstname?.charAt(0) || ''}{user?.lastname?.charAt(0) || ''}
                            </Text>
                        )}
                        <TouchableOpacity className="absolute bottom-0 right-0 bg-green-600 w-9 h-9 rounded-full items-center justify-center border-4 border-gray-50 dark:border-gray-900">
                            <Feather name="camera" size={14} color="#FFF" />
                        </TouchableOpacity>
                    </View>

                    <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {user?.fullname || 'Utilisateur'}
                    </Text>
                    <Text className={`text-base mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {user?.email || 'email@example.com'}
                    </Text>

                    {/* Rôle Badge */}
                    {user?.roles && user.roles.length > 0 && (
                        <View className="mt-3 bg-green-100 dark:bg-green-900/40 px-4 py-1.5 rounded-full">
                            <Text className="text-green-800 dark:text-green-400 font-semibold text-sm capitalize">
                                {user.roles[0]}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Account Settings Menu */}
                <View className="mb-6">
                    <Text className={`text-xs font-bold mb-3 uppercase tracking-widest ${isDark ? 'text-gray-500' : 'text-gray-400'} ml-2`}>
                        Mon Compte
                    </Text>
                    <MenuItem 
                        icon="user" 
                        title="Informations personnelles" 
                        subtitle="Modifier vos données" 
                        isDark={isDark}
                        onPress={() => router.push('/account')} 
                    />
                    <MenuItem 
                        icon="shield" 
                        title="Sécurité" 
                        subtitle="Mot de passe et authentification" 
                        isDark={isDark}
                        onPress={() => router.push('/security')} 
                    />
                </View>

                {/* App Settings & Help Menu */}
                <View className="mb-6">
                    <Text className={`text-xs font-bold mb-3 uppercase tracking-widest ${isDark ? 'text-gray-500' : 'text-gray-400'} ml-2`}>
                        Préférences & Support
                    </Text>
                    <MenuItem 
                        icon="help-circle" 
                        title="Centre d'aide" 
                        subtitle="FAQ et contacter le support" 
                        isDark={isDark}
                        onPress={() => router.push('/support')} 
                    />
                    <MenuItem 
                        icon="info" 
                        title="À propos" 
                        subtitle={`Version ${APP_VERSION}`} 
                        isDark={isDark}
                        onPress={() => router.push('/about')} 
                    />
                </View>

                {/* Logout Action */}
                <View className="mb-10">
                    <MenuItem 
                        icon="log-out" 
                        title="Se déconnecter" 
                        isDestructive={true} 
                        isDark={isDark}
                        onPress={handleLogout} 
                    />
                </View>
            </ScrollView>
        </View>
    );
};

export default ProfileScreen;