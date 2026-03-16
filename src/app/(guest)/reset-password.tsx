import Button from "@/components/core/button";
import Input from "@/components/core/input";
import { useTheme } from "@/context/theme-context";
import { useResetPassword } from "@/hooks/api/use-auth";
import { Feather } from '@expo/vector-icons';
import axios from "axios";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ResetPassword() {
    const { currentTheme } = useTheme();
    
    // Extract token and email from the deep link URL
    const { token, email } = useLocalSearchParams<{ token: string, email: string }>();
    const { mutateAsync: resetPasswordMutation, isPending } = useResetPassword();

    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async () => {
        setError('');

        if (!password || !passwordConfirmation) {
            setError('Veuillez remplir tous les champs.');
            return;
        }

        if (password !== passwordConfirmation) {
            setError('Les mots de passe ne correspondent pas.');
            return;
        }

        try {
            await resetPasswordMutation({ 
                email: email as string, 
                token: token as string, 
                password, 
                password_confirmation: passwordConfirmation 
            });
            
            Alert.alert(
                "Succès", 
                "Votre mot de passe a été réinitialisé avec succès.",
                [{ text: "Se connecter", onPress: () => router.replace('/login') }]
            );
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const responseData = err.response?.data;
                Alert.alert("Erreur", responseData?.message || "Impossible de réinitialiser le mot de passe.");
            } else {
                Alert.alert('Erreur', 'Erreur inattendue.');
            }
        }
    }

    const isDark = currentTheme === 'dark';

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-white'}`}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, justifyContent: 'center' }}>
                    <View className="items-center mb-10 mt-8">
                        <View className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 rounded-3xl items-center justify-center mb-6 shadow-sm">
                            <Feather name="lock" size={40} color="#059669" />
                        </View>
                        <Text className={`text-3xl font-bold mb-2 text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Nouveau mot de passe
                        </Text>
                        <Text className={`text-base text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Créez un nouveau mot de passe sécurisé pour {email}
                        </Text>
                    </View>

                    <View className="space-y-4 mb-8">
                        <Input
                            value={password}
                            onChangeText={(text) => {
                                setPassword(text);
                                setError('');
                            }}
                            placeholder="Nouveau mot de passe"
                            secureTextEntry
                            disabled={isPending}
                        />

                        <Input
                            value={passwordConfirmation}
                            onChangeText={(text) => {
                                setPasswordConfirmation(text);
                                setError('');
                            }}
                            placeholder="Confirmer le mot de passe"
                            secureTextEntry
                            disabled={isPending}
                            error={error}
                        />
                    </View>

                    <Button
                        title="Réinitialiser"
                        onPress={handleSubmit}
                        disabled={isPending}
                        loading={isPending}
                        variant="primary"
                    />
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}