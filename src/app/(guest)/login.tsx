import Button from "@/components/core/button";
import Input from "@/components/core/input";
import { useTheme } from "@/context/theme-context";
import { useLogin } from "@/hooks/api/use-auth";
import { Feather } from '@expo/vector-icons';
import axios from "axios";
import { Link } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, ToastAndroid, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Login() {
    const { currentTheme } = useTheme();

    const { mutateAsync: loginMutation, isPending } = useLogin();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    // UI Inline Errors
    const [errors, setErrors] = useState({ email: '', password: '' });

    const validateEmail = (email: string) => {
        const regex = /\S+@\S+\.\S+/;
        return regex.test(email);
    };

    const authentication = () => {
        // Reset errors
        setErrors({ email: '', password: '' });
        let isValid = true;
        let newErrors = { email: '', password: '' };

        if (!email) {
            newErrors.email = 'Veuillez entrer votre adresse email.';
            isValid = false;
        } else if (!validateEmail(email)) {
            newErrors.email = 'Veuillez entrer une adresse email valide.';
            isValid = false;
        }

        if (!password) {
            newErrors.password = 'Veuillez entrer votre mot de passe.';
            isValid = false;
        }

        setErrors(newErrors);

        if (isValid) {
            handleLogin();
        }
    }

    const handleLogin = async () => {
        try {
            await loginMutation({ email, password });
        } catch (error) {
            if (axios.isAxiosError(error)) {
                const responseData = error.response?.data;
                if (responseData?.errors || typeof responseData?.message === "string") {
                    Alert.alert("Erreur", responseData?.message || "Informations invalides.");
                } else {
                    Alert.alert('Erreur', `Erreur inattendue.`);
                }
            } else {
                Alert.alert('Erreur', 'Impossible de se connecter au serveur.');
            }
        }
    }

    const isDark = currentTheme === 'dark';

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 relative ${isDark ? 'bg-gray-900' : 'bg-white'}`}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === "ios" ? 50 : 0}
            >
                <ScrollView
                    keyboardShouldPersistTaps='handled'
                    contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, justifyContent: 'center' }}
                >
                    {/* Bouton d'accès au simulateur (Coin supérieur droit) */}
                    <View className="absolute top-4 right-6 z-10 mt-2">
                        <Link href="/calculator" asChild>
                            <TouchableOpacity className="flex-row items-center bg-emerald-50 dark:bg-emerald-900/30 px-3 py-2 rounded-full border border-emerald-200 dark:border-emerald-800 shadow-sm">
                                <Feather name="pie-chart" size={16} color="#059669" />
                                <Text className="ml-2 text-emerald-700 dark:text-emerald-500 font-bold text-sm">
                                    Simulateur
                                </Text>
                            </TouchableOpacity>
                        </Link>
                    </View>
                    {/* Header Section */}
                    <View className="items-center mb-10 mt-8">
                        <View className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 rounded-3xl items-center justify-center mb-6 shadow-sm">
                            <Feather name="sun" size={40} color="#059669" />
                        </View>
                        <Text className={`text-3xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Bon retour !
                        </Text>
                        <Text className={`text-base text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Connectez-vous pour gérer votre ferme
                        </Text>
                    </View>

                    {/* Form Section */}
                    <View className="space-y-1">
                        <Input
                            autoCapitalize="none"
                            returnKeyType="next"
                            autoCorrect={false}
                            value={email}
                            onChangeText={(text) => {
                                setEmail(text);
                                setErrors(prev => ({ ...prev, email: '' }));
                            }}
                            placeholder="Adresse e-mail"
                            keyboardType="email-address"
                            disabled={isPending}
                            error={errors.email}
                        />

                        <Input
                            value={password}
                            onChangeText={(text) => {
                                setPassword(text);
                                setErrors(prev => ({ ...prev, password: '' }));
                            }}
                            placeholder="Mot de passe"
                            secureTextEntry
                            disabled={isPending}
                            error={errors.password}
                        />
                    </View>

                    {/* Submit Button */}
                    <Button
                        title="Se connecter"
                        onPress={authentication}
                        disabled={isPending}
                        loading={isPending}
                        variant="primary"
                    />

                    {/* Footer */}
                    <View className="flex-row justify-center mt-10 mb-8">
                        <Text className={`text-base ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            Nouveau sur l'appli ?{' '}
                        </Text>
                        <Link
                            href={'/'}
                            onPress={(e) => {
                                e.preventDefault();

                                const message = 'Cette fonctionnalité ne vous est pas reservée.';

                                if (Platform.OS === 'android') {
                                    ToastAndroid.show(message, ToastAndroid.BOTTOM);
                                } else {
                                    Alert.alert('Infos !', message);
                                }
                            }}
                            className="text-base font-bold text-emerald-600 dark:text-emerald-500">
                            Inscrivez-vous
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}