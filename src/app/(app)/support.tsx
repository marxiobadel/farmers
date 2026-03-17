import axiosInstance from "@/config/axios-config";
import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { useFaqs } from "@/hooks/api/use-site";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    RefreshControl,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const FAQItem = ({ item, isExpanded, onPress, isDark }: any) => (
    <View className={`mb-3 overflow-hidden rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}>
        <TouchableOpacity 
            onPress={onPress}
            className="p-4 flex-row items-center justify-between"
            activeOpacity={0.7}
        >
            <Text className={`flex-1 text-base font-semibold pr-4 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                {item.question}
            </Text>
            <Feather 
                name={isExpanded ? "chevron-up" : "chevron-down"} 
                size={20} 
                color={isDark ? '#9CA3AF' : '#6B7280'} 
            />
        </TouchableOpacity>
        {isExpanded && (
            <View className={`px-4 pb-4 pt-1 ${isDark ? 'border-t border-gray-700' : 'border-t border-gray-100'}`}>
                <Text className={`text-sm leading-6 mt-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {item.answer}
                </Text>
            </View>
        )}
    </View>
);

const SupportScreen = () => {
    const { currentTheme } = useTheme();
    const { user } = useSession();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

    // 1. Extract 'refetch' from the hook
    const { data: faqs = [], isLoading: isLoadingFaqs, refetch } = useFaqs();

    const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // 2. Add state for the RefreshControl
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        if (user) {
            setName(user.fullname || `${user.firstname || ''} ${user.lastname || ''}`.trim());
            setEmail(user.email || "");
        }
    }, [user]);

    const toggleFaq = (id: number) => {
        setExpandedFaq(expandedFaq === id ? null : id);
    };

    // 3. Create the refresh handler
    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await refetch(); // Force React Query to fetch fresh data
        setRefreshing(false);
    }, [refetch]);

    const handleSubmit = async () => {
        if (!name.trim() || !email.trim() || !message.trim()) {
            Alert.alert("Erreur", "Veuillez remplir tous les champs du formulaire.");
            return;
        }

        setIsSubmitting(true);

        try {
            await axiosInstance.post('contact', {
                name: name.trim(),
                email: email.trim(),
                message: message.trim()
            });

            setMessage(""); 
            Alert.alert(
                "Message envoyé", 
                "Notre équipe de support a bien reçu votre demande. Nous vous répondrons dans les plus brefs délais.",
                [{ text: "Compris" }]
            );
        } catch (error: any) {
            console.error('Erreur lors de l\'envoi du message:', error);
            Alert.alert(
                "Erreur d'envoi",
                "Une erreur est survenue lors de l'envoi de votre message. Veuillez vérifier votre connexion et réessayer."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <View className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`} style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
            <View className={`px-6 py-4 flex-row items-center justify-between bg-transparent z-10`}>
                <TouchableOpacity 
                    onPress={() => router.back()} 
                    className={`w-10 h-10 items-center justify-center rounded-full ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}
                >
                    <Feather name="arrow-left" size={20} color={isDark ? '#FFF' : '#111827'} />
                </TouchableOpacity>
                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Support & FAQ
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
                    contentContainerStyle={{ paddingBottom: insets.bottom + 60 }} 
                    keyboardShouldPersistTaps="handled"
                    // 4. Attach the RefreshControl here
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            colors={['#16a34a']} // Android color
                            tintColor={isDark ? '#FFF' : '#16a34a'} // iOS color
                        />
                    }
                >
                    <View className="mt-4 mb-8">
                        <Text className={`text-sm font-bold mb-4 ml-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            QUESTIONS FRÉQUENTES
                        </Text>

                        {isLoadingFaqs && !refreshing ? ( // Don't show main loader if just pull-refreshing
                            <ActivityIndicator size="large" color="#16a34a" className="my-6" />
                        ) : faqs.length > 0 ? (
                            faqs.map((faq) => (
                                <FAQItem 
                                    key={faq.id}
                                    item={faq}
                                    isExpanded={expandedFaq === faq.id}
                                    onPress={() => toggleFaq(faq.id)}
                                    isDark={isDark}
                                />
                            ))
                        ) : (
                            <Text className={`text-center py-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                Aucune question fréquente pour le moment.
                            </Text>
                        )}
                    </View>

                    {/* Section Formulaire de contact */}
                    <View className="mb-6">
                        <View className="flex-row items-center mb-4 ml-1">
                            <Text className={`text-sm font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                NOUS CONTACTER
                            </Text>
                        </View>

                        <View className={`p-5 rounded-3xl ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}>
                            {/* Champ Nom */}
                            <View className="mb-4">
                                <Text className={`text-xs font-semibold mb-2 ml-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                    Nom complet
                                </Text>
                                <View className={`flex-row items-center px-4 h-12 rounded-xl border ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                                    <Feather name="user" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                    <TextInput
                                        className={`flex-1 ml-3 h-full ${isDark ? 'text-white' : 'text-gray-900'}`}
                                        placeholder="Votre nom"
                                        placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                                        value={name}
                                        onChangeText={setName}
                                        editable={!isSubmitting}
                                    />
                                </View>
                            </View>

                            {/* Champ Email */}
                            <View className="mb-4">
                                <Text className={`text-xs font-semibold mb-2 ml-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                    Adresse email
                                </Text>
                                <View className={`flex-row items-center px-4 h-12 rounded-xl border ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                                    <Feather name="mail" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                    <TextInput
                                        className={`flex-1 ml-3 h-full ${isDark ? 'text-white' : 'text-gray-900'}`}
                                        placeholder="votre@email.com"
                                        placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                        value={email}
                                        onChangeText={setEmail}
                                        editable={!isSubmitting}
                                    />
                                </View>
                            </View>

                            {/* Champ Message */}
                            <View className="mb-6">
                                <Text className={`text-xs font-semibold mb-2 ml-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                    Votre message
                                </Text>
                                <View className={`p-4 rounded-xl border ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                                    <TextInput
                                        className={`min-h-[100px] text-base ${isDark ? 'text-white' : 'text-gray-900'}`}
                                        placeholder="Décrivez votre problème ou posez votre question ici..."
                                        placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                                        multiline
                                        textAlignVertical="top"
                                        value={message}
                                        onChangeText={setMessage}
                                        editable={!isSubmitting}
                                    />
                                </View>
                            </View>

                            {/* Bouton de soumission */}
                            <TouchableOpacity
                                onPress={handleSubmit}
                                disabled={isSubmitting}
                                className={`h-14 rounded-xl items-center justify-center flex-row ${
                                    isSubmitting ? 'bg-green-800/50' : (isDark ? 'bg-green-600' : 'bg-green-700')
                                }`}
                            >
                                {isSubmitting ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <>
                                        <Feather name="send" size={18} color="#FFFFFF" />
                                        <Text className="text-white font-bold text-base ml-2">
                                            Envoyer le message
                                        </Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
};

export default SupportScreen;