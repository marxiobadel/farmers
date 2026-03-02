import Button from "@/components/core/button";
import Input from "@/components/core/input";
import axiosInstance from "@/config/axios-config";
import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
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

    const validateEmail = (email: string) => {
        const regex = /\S+@\S+\.\S+/;
        return regex.test(email);
    };

    const authentication = () => {
        if (!email || !password) {
            alert('Veuillez remplir tous les champs.');
            return;
        }

        if (!validateEmail(email)) {
            alert('Veuillez entrer une adresse email valide.');
            return;
        }

        handleLogin();
    }

    const handleLogin = async () => {
        setLoading(true);

        try {
            const response = await axiosInstance.post('login', { email, password });
            
            await signIn(response.data.token, response.data.user);
            // router.replace('/(app)/(tabs)');
        } catch (error) {
            if (axios.isAxiosError(error)) {
                const status = error.response?.status;
                const responseData = error.response?.data;

                console.log("Erreur prod:", { status, responseData });

                if (responseData?.errors) {
                    Alert.alert("Erreur", "Informations invalides.");
                } else if (typeof responseData?.message === "string") {
                    Alert.alert("Erreur", responseData.message);
                } else if (typeof responseData === "string") {
                    Alert.alert("Erreur", responseData);
                } else {
                    Alert.alert('Erreur', `Erreur inattendue. Code: ${status}`);
                }
            } else {
                console.error("Erreur non Axios :", error);
                Alert.alert('Erreur', 'Impossible de se connecter au serveur.');
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <SafeAreaView edges={["bottom"]} className={`flex-1 ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === "ios" ? 100 : 0}
            >
                <ScrollView
                    keyboardShouldPersistTaps='handled'
                    contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
                    className="px-5 pb-5"
                >
                    

                    <Text className="text-2xl font-bold text-center text-gray-800 mb-2">Connexion</Text>

                    {/* Email Input */}
                    <View className="flex-row items-center my-4">
                        <Input
                            autoCapitalize="none"
                            returnKeyType="next"
                            autoCorrect={false}
                            value={email}
                            onChangeText={setEmail}
                            placeholder="E-mail"
                            className="flex-1 text-base py-2"
                            keyboardType="email-address"
                            disabled={loading}
                        />
                    </View>

                    {/* Password Input */}
                    <View className="flex-row items-center justify-between mb-4">
                        <Input
                            value={password}
                            onChangeText={setPassword}
                            placeholder="Mot de passe"
                            className="flex-1 text-base py-2"
                            secureTextEntry
                            disabled={loading}
                        />
                    </View>

                    <View className="items-end mb-4">
                        <Link href="/" className="text-base font-semibold text-gray-800">Mot de passe oublié ?</Link>
                    </View>

                    <Button
                        className="w-full bg-primary mb-4"
                        onPress={authentication}
                        disabled={loading}
                        loading={loading}
                        variant="primary"
                    >
                        <View className="flex-row items-center justify-center">
                            <Text className="text-white text-center">Se connecter</Text>
                        </View>
                    </Button>

                    <View className="flex-row justify-center mt-5">
                        <Text className="text-base">Nouveau sur l'appli ?</Text>
                        <Link href={"/"} className="text-gray-800 font-bold text-secondary ml-2">Inscrivez-vous</Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
