import Button from "@/components/core/button";
import Input from "@/components/core/input";
import { useTheme } from "@/context/theme-context";
import { useSettings, useUpdateSettings } from "@/hooks/api/use-site"; // Ajustez le chemin
import { Feather } from '@expo/vector-icons';
import { router } from "expo-router";
import { MotiView } from "moti";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function GeneralSettingsScreen() {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

    // --- HOOKS DE DONNÉES ---
    const { data: settings, isLoading } = useSettings();
    const updateSettingsMutation = useUpdateSettings();

    // --- ÉTAT DU FORMULAIRE ---
    // Correspond exactement à votre tableau Laravel
    const [formData, setFormData] = useState({
        address: '',
        email: '',
        phone: '',
        facebook_url: '',
        instagram_url: '',
        linkedin_url: '',
        twitter_url: '',
        youtube_url: '',
        headoffice: '',
        registration: '',
        taxpayer_number: '',
    });

    // Synchronisation au chargement des données
    useEffect(() => {
        if (settings) {
            setFormData({
                address: settings.address || '',
                email: settings.email || '',
                phone: settings.phone || '',
                facebook_url: settings.facebook_url || '',
                instagram_url: settings.instagram_url || '',
                linkedin_url: settings.linkedin_url || '',
                twitter_url: settings.twitter_url || '',
                youtube_url: settings.youtube_url || '',
                headoffice: settings.headoffice || '',
                registration: settings.registration || '',
                taxpayer_number: settings.taxpayer_number || '',
            });
        }
    }, [settings]);

    const handleSave = () => {
        updateSettingsMutation.mutate(formData, {
            onSuccess: () => {
                Alert.alert(
                    "Succès !", 
                    "Les paramètres administratifs ont été mis à jour avec succès."
                );
            },
            onError: (error: any) => {
                Alert.alert(
                    "Erreur", 
                    error?.response?.data?.message || "Une erreur est survenue lors de la sauvegarde."
                );
            }
        });
    };

    if (isLoading) {
        return (
            <View className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <ActivityIndicator size="large" color="#10B981" />
            </View>
        );
    }

    return (
        <View 
            className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}
            style={{ paddingTop: insets.top }}
        >
            {/* HEADER FIXE */}
            <View className={`px-6 pt-4 pb-4 border-b ${isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-white'} z-10`}>
                <View className="flex-row items-center">
                    <TouchableOpacity 
                        onPress={() => router.back()} 
                        className={`mr-4 w-10 h-10 rounded-full items-center justify-center border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}
                    >
                        <Feather name="arrow-left" size={20} color={isDark ? '#F9FAFB' : '#111827'} />
                    </TouchableOpacity>
                    <View>
                        <Text className={`text-2xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Paramètres Généraux
                        </Text>
                        <Text className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Configuration administrative
                        </Text>
                    </View>
                </View>
            </View>

            {/* CORPS DU FORMULAIRE */}
            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
                className="flex-1"
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
                    <MotiView from={{ opacity: 0, translateY: 10 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 400 }}>
                        
                        {/* SECTION 1 : COORDONNÉES DE CONTACT */}
                        <View className={`p-6 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
                            <SectionHeader 
                                title="Coordonnées de contact" 
                                description="Ces informations seront utilisées pour les communications officielles." 
                                isDark={isDark} 
                            />
                            <View className="space-y-4">
                                <FormField 
                                    label="Adresse" 
                                    value={formData.address} 
                                    onChangeText={(text: string) => setFormData(prev => ({ ...prev, address: text }))} 
                                    isDark={isDark} 
                                />
                                <FormField 
                                    label="E-mail" 
                                    value={formData.email} 
                                    keyboardType="email-address"
                                    onChangeText={(text: string) => setFormData(prev => ({ ...prev, email: text }))} 
                                    isDark={isDark} 
                                />
                                <FormField 
                                    label="Téléphone" 
                                    value={formData.phone} 
                                    keyboardType="phone-pad"
                                    onChangeText={(text: string) => setFormData(prev => ({ ...prev, phone: text }))} 
                                    isDark={isDark} 
                                />
                            </View>
                        </View>

                        {/* SECTION 2 : LÉGALITÉ */}
                        <View className={`p-6 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
                            <SectionHeader 
                                title="Légalité" 
                                description="Ces informations seront affichées dans les mentions légales." 
                                isDark={isDark} 
                            />
                            <View className="space-y-4">
                                <FormField 
                                    label="Siège social" 
                                    value={formData.headoffice} 
                                    onChangeText={(text: string) => setFormData(prev => ({ ...prev, headoffice: text }))} 
                                    isDark={isDark} 
                                />
                                <FormField 
                                    label="Immatriculation" 
                                    value={formData.registration} 
                                    onChangeText={(text: string) => setFormData(prev => ({ ...prev, registration: text }))} 
                                    isDark={isDark} 
                                />
                                <FormField 
                                    label="Numéro de contribuable" 
                                    value={formData.taxpayer_number} 
                                    onChangeText={(text: string) => setFormData(prev => ({ ...prev, taxpayer_number: text }))} 
                                    isDark={isDark} 
                                />
                            </View>
                        </View>

                        {/* SECTION 3 : LIENS SOCIAUX */}
                        <View className="p-6">
                            <SectionHeader 
                                title="Liens sociaux" 
                                description="Ajoutez les liens vers vos réseaux sociaux officiels." 
                                isDark={isDark} 
                            />
                            <View className="space-y-4">
                                <FormIconField 
                                    label="Facebook" icon="facebook" placeholder="https://facebook.com/..." 
                                    value={formData.facebook_url} onChangeText={(text: string) => setFormData(prev => ({ ...prev, facebook_url: text }))} isDark={isDark} 
                                />
                                <FormIconField 
                                    label="Instagram" icon="instagram" placeholder="https://instagram.com/..." 
                                    value={formData.instagram_url} onChangeText={(text: string) => setFormData(prev => ({ ...prev, instagram_url: text }))} isDark={isDark} 
                                />
                                <FormIconField 
                                    label="LinkedIn" icon="linkedin" placeholder="https://linkedin.com/..." 
                                    value={formData.linkedin_url} onChangeText={(text: string) => setFormData(prev => ({ ...prev, linkedin_url: text }))} isDark={isDark} 
                                />
                                <FormIconField 
                                    label="Twitter" icon="twitter" placeholder="https://twitter.com/..." 
                                    value={formData.twitter_url} onChangeText={(text: string) => setFormData(prev => ({ ...prev, twitter_url: text }))} isDark={isDark} 
                                />
                                <FormIconField 
                                    label="YouTube" icon="youtube" placeholder="https://youtube.com/..." 
                                    value={formData.youtube_url} onChangeText={(text: string) => setFormData(prev => ({ ...prev, youtube_url: text }))} isDark={isDark} 
                                />
                            </View>
                        </View>

                    </MotiView>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* STICKY FOOTER */}
            <View 
                className={`absolute bottom-0 left-0 right-0 border-t px-6 pt-4 ${isDark ? 'bg-gray-900/90 border-gray-800' : 'bg-white/90 border-gray-200'}`}
                style={{ paddingBottom: Math.max(insets.bottom, 24) }}
            >
                <Button 
                    title="Sauvegarder" 
                    onPress={handleSave} 
                    loading={updateSettingsMutation.isPending} 
                />
            </View>
        </View>
    );
}

// --- SOUS-COMPOSANTS ---

function SectionHeader({ title, description, isDark }: { title: string, description: string, isDark: boolean }) {
    return (
        <View className="mb-5">
            <Text className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{title}</Text>
            <Text className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{description}</Text>
        </View>
    );
}

function FormField({ label, value, onChangeText, isDark, keyboardType = "default" }: any) {
    return (
        <View style={{ zIndex: 1 }}>
            <Text className={`text-sm font-semibold mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{label}</Text>
            <Input value={value} onChangeText={onChangeText} keyboardType={keyboardType} />
        </View>
    );
}

function FormIconField({ label, icon, placeholder, value, onChangeText, isDark }: any) {
    return (
        <View style={{ zIndex: 1 }}>
            <Text className={`text-sm font-semibold mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                {label}
            </Text>
            <View className={`w-full h-14 border rounded-xl px-4 flex-row items-center ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                <Feather name={icon} size={18} color={isDark ? '#9CA3AF' : '#6B7280'} className="mr-3" />
                <Input
                    placeholder={placeholder} 
                    value={value} 
                    onChangeText={onChangeText}
                    className="flex-1 bg-transparent h-full border-0 px-0"
                />
            </View>
        </View>
    );
}