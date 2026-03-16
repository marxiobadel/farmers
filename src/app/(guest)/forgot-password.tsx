// src/app/(guest)/forgot-password.tsx
import Button from "@/components/core/button";
import Input from "@/components/core/input";
import { useTheme } from "@/context/theme-context";
import { useForgotPassword } from "@/hooks/api/use-auth";
import { Feather } from '@expo/vector-icons';
import axios from "axios";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ForgotPassword() {
    const { currentTheme } = useTheme();
    const { mutateAsync: forgotPasswordMutation, isPending } = useForgotPassword();

    const [email, setEmail] = useState('');
    const [error, setError] = useState('');

    const validateEmail = (email: string) => {
        const regex = /\S+@\S+\.\S+/;
        return regex.test(email);
    };

    const handleSubmit = async () => {
        setError('');

        if (!email) {
            setError('Veuillez entrer votre adresse email.');
            return;
        } else if (!validateEmail(email)) {
            setError('Veuillez entrer une adresse email valide.');
            return;
        }

        try {
            await forgotPasswordMutation({ email });
            Alert.alert(
                "Succès", 
                "Un lien de réinitialisation a été envoyé à votre adresse email.",
                [{ text: "OK", onPress: () => router.push('/login') }]
            );
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const responseData = err.response?.data;
                Alert.alert("Erreur", responseData?.message || "Impossible de traiter votre demande.");
            } else {
                Alert.alert('Erreur', 'Impossible de se connecter au serveur.');
            }
        }
    }

    const isDark = currentTheme === 'dark';

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-white'}`}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === "ios" ? 50 : 0}
            >
                <ScrollView
                    keyboardShouldPersistTaps='handled'
                    contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, justifyContent: 'center' }}
                >
                    {/* Header Section */}
                    <View className="items-center mb-10 mt-8">
                        <View className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 rounded-3xl items-center justify-center mb-6 shadow-sm">
                            <Feather name="mail" size={40} color="#059669" />
                        </View>
                        <Text className={`text-3xl font-bold mb-2 text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Mot de passe oublié
                        </Text>
                        <Text className={`text-base text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Entrez votre adresse email pour recevoir un lien de réinitialisation.
                        </Text>
                    </View>

                    {/* Form Section */}
                    <View className="space-y-4 mb-8">
                        <Input
                            autoCapitalize="none"
                            returnKeyType="done"
                            autoCorrect={false}
                            value={email}
                            onChangeText={(text) => {
                                setEmail(text);
                                setError('');
                            }}
                            placeholder="Adresse e-mail"
                            keyboardType="email-address"
                            disabled={isPending}
                            error={error}
                        />
                    </View>

                    {/* Submit Button */}
                    <Button
                        title="Envoyer le lien"
                        onPress={handleSubmit}
                        disabled={isPending}
                        loading={isPending}
                        variant="primary"
                    />

                    {/* Footer / Back to Login */}
                    <View className="flex-row justify-center mt-10 mb-8">
                        <Link href="/login" className="flex-row items-center">
                            <Feather name="arrow-left" size={16} color={isDark ? '#10b981' : '#059669'} />
                            <Text className="text-base font-bold text-emerald-600 dark:text-emerald-500 ml-2">
                                Retour à la connexion
                            </Text>
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}