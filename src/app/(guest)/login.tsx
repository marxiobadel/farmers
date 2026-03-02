import Button from "@/components/core/button";
import Input from "@/components/core/input";
import axiosInstance from "@/config/axios-config";
import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { Feather } from '@expo/vector-icons';
import axios from "axios";
import { Link } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Login() {
    const { signIn } = useSession();
    const { currentTheme } = useTheme();
    const [loading, setLoading] = useState(false);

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
        setLoading(true);

        try {
            const response = await axiosInstance.post('login', { email, password });
            await signIn(response.data.token, response.data.user);
        } catch (error) {
            if (axios.isAxiosError(error)) {
                const status = error.response?.status;
                const responseData = error.response?.data;

                if (responseData?.errors) {
                    Alert.alert("Erreur", "Informations de connexion invalides.");
                } else if (typeof responseData?.message === "string") {
                    Alert.alert("Erreur", responseData.message);
                } else {
                    Alert.alert('Erreur', `Erreur inattendue. Code: ${status}`);
                }
            } else {
                Alert.alert('Erreur', 'Impossible de se connecter au serveur.');
            }
        } finally {
            setLoading(false);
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
                            disabled={loading}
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
                            disabled={loading}
                            error={errors.password}
                        />
                    </View>

                    {/* Forgot Password */}
                    <View className="flex-row justify-end mb-8 mt-1">
                        <Link href="/" className="text-sm font-semibold text-emerald-600 dark:text-emerald-500">
                            Mot de passe oublié ?
                        </Link>
                    </View>

                    {/* Submit Button */}
                    <Button
                        title="Se connecter"
                        onPress={authentication}
                        disabled={loading}
                        loading={loading}
                        variant="primary"
                    />

                    {/* Footer */}
                    <View className="flex-row justify-center mt-10 mb-8">
                        <Text className={`text-base ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            Nouveau sur l'appli ?{' '}
                        </Text>
                        <Link href={"/"} className="text-base font-bold text-emerald-600 dark:text-emerald-500">
                            Inscrivez-vous
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}