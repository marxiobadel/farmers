import axiosInstance from "@/config/axios-config";
import { useTheme } from "@/context/theme-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Assurez-vous que le chemin d'import correspond à votre structure
import Input from "@/components/core/input";

export default function SecurityScreen() {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

    // États du formulaire
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    
    // États de chargement et d'erreurs
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState<any>({});

    const handleUpdatePassword = async () => {
        // Réinitialiser les erreurs
        setErrors({});

        // Validations front-end basiques
        if (!currentPassword) {
            setErrors({ current_password: "Le mot de passe actuel est requis." });
            return;
        }
        if (!newPassword) {
            setErrors({ password: "Le nouveau mot de passe est requis." });
            return;
        }
        if (newPassword !== confirmPassword) {
            setErrors({ password_confirmation: "Les mots de passe ne correspondent pas." });
            return;
        }

        setIsSubmitting(true);

        try {
            await axiosInstance.put('user/password', {
                current_password: currentPassword,
                password: newPassword,
                password_confirmation: confirmPassword,
            });

            Alert.alert(
                "Succès !", 
                "Mot de passe correctement mis à jour.",
                [{ text: "OK", onPress: () => router.back() }]
            );
            
        } catch (error: any) {
            if (error.response?.status === 422 && error.response.data?.errors) {
                const apiErrors = error.response.data.errors;
                setErrors({
                    current_password: apiErrors.current_password?.[0],
                    password: apiErrors.password?.[0],
                    password_confirmation: apiErrors.password_confirmation?.[0],
                });
            } else {
                Alert.alert("Erreur", "Une erreur est survenue lors de la mise à jour du mot de passe.");
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <View className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`} style={{ paddingTop: insets.top }}>
            {/* Header */}
            <View className={`px-6 py-4 flex-row items-center justify-between bg-transparent z-10`}>
                <TouchableOpacity 
                    onPress={() => router.back()} 
                    className={`w-10 h-10 items-center justify-center rounded-full ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}
                >
                    <Feather name="arrow-left" size={20} color={isDark ? '#FFF' : '#111827'} />
                </TouchableOpacity>
                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Sécurité
                </Text>
                <View className="w-10" />
            </View>

            <KeyboardAvoidingView 
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                className="flex-1"
                keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
            >
                <ScrollView 
                    className="flex-1 px-4" 
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* En-tête de la section */}
                    <View className="mt-4 mb-6 px-2">
                        <Text className={`text-2xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Mot de passe
                        </Text>
                        <Text className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Assurez-vous que votre compte utilise un mot de passe long et aléatoire pour rester sécurisé.
                        </Text>
                    </View>

                    {/* Formulaire */}
                    <View className={`p-5 rounded-3xl ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}>
                        
                        <Input
                            label="Mot de passe actuel"
                            placeholder="••••••••"
                            value={currentPassword}
                            onChangeText={setCurrentPassword}
                            secureTextEntry={true}
                            error={errors.current_password}
                            disabled={isSubmitting}
                            icon={<Feather name="lock" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />}
                        />

                        <Input
                            label="Nouveau mot de passe"
                            placeholder="••••••••"
                            value={newPassword}
                            onChangeText={setNewPassword}
                            secureTextEntry={true}
                            error={errors.password}
                            disabled={isSubmitting}
                            icon={<Feather name="lock" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />}
                        />

                        <Input
                            label="Confirmer le mot de passe"
                            placeholder="••••••••"
                            value={confirmPassword}
                            onChangeText={setConfirmPassword}
                            secureTextEntry={true}
                            error={errors.password_confirmation}
                            disabled={isSubmitting}
                            icon={<Feather name="lock" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />}
                        />

                        {/* Bouton de sauvegarde */}
                        <TouchableOpacity
                            onPress={handleUpdatePassword}
                            disabled={isSubmitting}
                            className={`h-14 mt-2 rounded-xl items-center justify-center flex-row ${
                                isSubmitting ? 'bg-green-800/50' : (isDark ? 'bg-green-600' : 'bg-green-700')
                            }`}
                        >
                            {isSubmitting ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <>
                                    <Feather name="save" size={18} color="#FFFFFF" />
                                    <Text className="text-white font-bold text-base ml-2">
                                        Sauvegarder
                                    </Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}