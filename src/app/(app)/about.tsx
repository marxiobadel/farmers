import { APP_NAME, APP_VERSION } from "@/config/env";
import { useTheme } from "@/context/theme-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
    Alert,
    Linking,
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Composant réutilisable pour les liens de la page À propos
const AboutLinkItem = ({ icon, title, onPress, isDark, isLast = false }: any) => (
    <TouchableOpacity
        onPress={onPress}
        className={`flex-row items-center justify-between py-4 ${!isLast ? (isDark ? 'border-b border-gray-700' : 'border-b border-gray-100') : ''}`}
    >
        <View className="flex-row items-center">
            <Feather name={icon} size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
            <Text className={`text-base ml-3 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                {title}
            </Text>
        </View>
        <Feather name="external-link" size={16} color={isDark ? '#6B7280' : '#9CA3AF'} />
    </TouchableOpacity>
);

const AboutScreen = () => {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

    // Numéro de version (idéalement à récupérer depuis app.json ou package.json via expo-constants)

    const handleOpenLink = async (url: string) => {
        if (!url || url === '#') {
            Alert.alert("Information", "Ce lien sera disponible prochainement.");
            return;
        }
        try {
            const supported = await Linking.canOpenURL(url);
            if (supported) {
                await Linking.openURL(url);
            } else {
                Alert.alert("Erreur", "Impossible d'ouvrir ce lien.");
            }
        } catch {
            Alert.alert("Erreur", "Une erreur inattendue est survenue.");
        }
    };

    const handleEmailSupport = async () => {
        const emailUrl = `mailto:marxiobadel@gmail.com?subject=Support%20${encodeURIComponent(APP_NAME)}`;
        try {
            const canOpen = await Linking.canOpenURL(emailUrl);
            if (canOpen) {
                await Linking.openURL(emailUrl);
            } else {
                Alert.alert(
                    "Client de messagerie introuvable",
                    "Veuillez contacter le support directement à l'adresse : marxiobadel@gmail.com"
                );
            }
        } catch {
            Alert.alert("Erreur", "Impossible d'ouvrir l'application de messagerie.");
        }
    };

    return (
        <View
            className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}
            style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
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
                    À propos
                </Text>
                <View className="w-10" />
            </View>

            <ScrollView
                className="flex-1 px-4"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
            >
                {/* En-tête de l'application (Logo & Nom) */}
                <View className="items-center mt-6 mb-8">
                    <View className={`w-24 h-24 rounded-3xl items-center justify-center mb-4 ${isDark ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
                        {/* Remplacez par votre vrai logo MFarmers */}
                        <Feather name="hexagon" size={48} color={isDark ? '#10B981' : '#075A21'} />
                    </View>
                    <Text className={`text-2xl font-extrabold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {APP_NAME}
                    </Text>
                    <Text className={`text-sm mt-1 font-medium ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                        Version {APP_VERSION}
                    </Text>
                </View>

                {/* Section Description */}
                <View className={`p-5 rounded-2xl mb-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                    <Text className={`text-base leading-6 text-center ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                        {APP_NAME} est la solution moderne de gestion agricole conçue pour accompagner les éleveurs.
                        Optimisez le suivi de vos bandes (volaille, porcherie), gérez vos bâtiments et analysez
                        vos performances pour maximiser la rentabilité de vos exploitations sur le marché africain.
                    </Text>
                </View>

                {/* Section Liens utiles */}
                <View className="mb-6">
                    <Text className={`text-xs font-bold mb-3 uppercase tracking-widest ${isDark ? 'text-gray-500' : 'text-gray-400'} ml-2`}>
                        Ressources & Support
                    </Text>
                    <View className={`px-4 rounded-2xl shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                        <AboutLinkItem
                            icon="globe"
                            title="Site Web Officiel"
                            isDark={isDark}
                            onPress={() => handleOpenLink('#')}
                        />
                        <AboutLinkItem
                            icon="mail"
                            title="Contacter le support"
                            isDark={isDark}
                            onPress={handleEmailSupport}
                        />
                        <AboutLinkItem
                            icon="book-open"
                            title="Guide d'utilisation"
                            isDark={isDark}
                            isLast={true}
                            onPress={() => handleOpenLink('#')}
                        />
                    </View>
                </View>

                {/* Section Légal */}
                <View className="mb-8">
                    <Text className={`text-xs font-bold mb-3 uppercase tracking-widest ${isDark ? 'text-gray-500' : 'text-gray-400'} ml-2`}>
                        Légal
                    </Text>
                    <View className={`px-4 rounded-2xl shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                        <AboutLinkItem
                            icon="file-text"
                            title="Conditions d'utilisation"
                            isDark={isDark}
                            onPress={() => handleOpenLink('#')}
                        />
                        <AboutLinkItem
                            icon="shield"
                            title="Politique de confidentialité"
                            isDark={isDark}
                            isLast={true}
                            onPress={() => handleOpenLink('#')}
                        />
                    </View>
                </View>

                {/* Pied de page (Copyright) */}
                <View className="items-center justify-center mt-4">
                    <Text className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        Développé avec passion.
                    </Text>
                    <Text className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        © {new Date().getFullYear()} {APP_NAME}. Tous droits réservés.
                    </Text>
                </View>
            </ScrollView>
        </View>
    );
};

export default AboutScreen;