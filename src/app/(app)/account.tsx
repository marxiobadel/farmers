import Input from "@/components/core/input";
import axiosInstance from "@/config/axios-config";
import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function AccountScreen() {
    const { currentTheme } = useTheme();
    const { user, updateUser } = useSession(); // Supposons que votre contexte expose les données utilisateur
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

    // États du formulaire
    const [lastname, setLastname] = useState("");
    const [firstname, setFirstname] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    
    // États pour l'image
    const [imageUri, setImageUri] = useState<string | null>(null);
    const [imageChanged, setImageChanged] = useState(false);

    // États de chargement et d'erreurs
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState<any>({});

    // Initialisation avec les données de l'utilisateur
    useEffect(() => {
        if (user) {
            setLastname(user.lastname || "");
            setFirstname(user.firstname || "");
            setEmail(user.email || "");
            setPhone(user.phone || "");
            setImageUri(user.avatar_url || null);
        }
    }, [user]);

    // Fonction pour choisir une image depuis la galerie
    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1], // Format carré pour profil
            quality: 0.8, // Compression légère (max 2MB en principe)
        });

        if (!result.canceled) {
            setImageUri(result.assets[0].uri);
            setImageChanged(true);
        }
    };

    // Fonction pour supprimer l'image
    const handleRemoveImage = () => {
        setImageUri(null);
        setImageChanged(true);
    };

    const handleUpdateAccount = async () => {
        setErrors({});
        setIsSubmitting(true);

        try {
            // Utilisation de FormData car nous envoyons potentiellement un fichier (image)
            const formData = new FormData();
            formData.append('lastname', lastname);
            formData.append('firstname', firstname);
            formData.append('email', email);
            if (phone) formData.append('phone', phone);

            // Ajout de l'image si elle a été modifiée
            if (imageChanged) {
                if (imageUri) {
                    const filename = imageUri.split('/').pop() || 'profile.jpg';
                    const match = /\.(\w+)$/.exec(filename);
                    const type = match ? `image/${match[1]}` : `image/jpeg`;

                    // @ts-ignore : React Native gère cet objet pour les uploads de fichiers
                    formData.append('image', { uri: imageUri, name: filename, type });
                } else {
                    // Si l'image a été supprimée, on indique au backend de la retirer (dépend de votre API)
                    formData.append('remove_image', 'true');
                }
            }

            // Important: On utilise POST même pour une update quand on envoie du FormData (Laravel requiert souvent un _method: 'PUT' dans le form data)
            formData.append('_method', 'PUT');

            // Remplacez 'user/profile' par la route exacte de votre API Laravel
            const response = await axiosInstance.post('user/profile', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });

            if (response.data && response.data.user) {
                await updateUser(response.data.user);
            }

            Alert.alert(
                "Succès !", 
                "Votre compte a été correctement mis à jour.",
                [{ text: "OK", onPress: () => router.back() }]
            );
            
            // Optionnel : Appeler une fonction comme refreshUser() depuis le useSession() pour mettre à jour l'UI globale
            
        } catch (error: any) {
            console.error('Erreur lors de la mise à jour du profil:', error);
            
            if (error.response?.status === 422 && error.response.data?.errors) {
                const apiErrors = error.response.data.errors;
                setErrors({
                    lastname: apiErrors.lastname?.[0],
                    firstname: apiErrors.firstname?.[0],
                    email: apiErrors.email?.[0],
                    phone: apiErrors.phone?.[0],
                    image: apiErrors.image?.[0],
                });
            } else {
                Alert.alert("Erreur", "Une erreur est survenue lors de la mise à jour du profil.");
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <View className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`} style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
            {/* Header */}
            <View className={`px-6 py-4 flex-row items-center justify-between bg-transparent z-10`}>
                <TouchableOpacity 
                    onPress={() => router.back()} 
                    className={`w-10 h-10 items-center justify-center rounded-full ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}
                >
                    <Feather name="arrow-left" size={20} color={isDark ? '#FFF' : '#111827'} />
                </TouchableOpacity>
                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Mon compte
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
                    {/* Section Image de profil */}
                    <View className="mt-4 mb-6 px-2">
                        <Text className={`text-xl font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Image de profil
                        </Text>
                        <Text className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Cette image permettra de mieux vous identifier.
                        </Text>
                        
                        <View className={`p-5 rounded-3xl flex-row items-center ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}>
                            {/* Avatar */}
                            <View className={`relative w-24 h-24 rounded-full border-2 ${isDark ? 'border-gray-700 bg-gray-900' : 'border-gray-100 bg-gray-50'} items-center justify-center mr-5`}>
                                {imageUri ? (
                                    <Image source={{ uri: imageUri }} className="w-full h-full rounded-full" />
                                ) : (
                                    <Feather name="user" size={32} color={isDark ? '#4B5563' : '#9CA3AF'} />
                                )}
                                
                                {imageUri && (
                                    <TouchableOpacity 
                                        onPress={handleRemoveImage}
                                        className="absolute -top-1 -right-1 bg-red-500 w-8 h-8 rounded-full items-center justify-center border-2 border-white dark:border-gray-800 shadow-sm"
                                    >
                                        <Feather name="x" size={14} color="#FFF" />
                                    </TouchableOpacity>
                                )}
                            </View>

                            {/* Actions Avatar */}
                            <View className="flex-1">
                                <TouchableOpacity 
                                    onPress={pickImage}
                                    className={`flex-row items-center justify-center py-2.5 px-4 rounded-xl border ${isDark ? 'border-gray-600 bg-gray-700/50' : 'border-gray-200 bg-gray-50'} mb-2`}
                                >
                                    <Feather name="upload" size={16} color={isDark ? '#D1D5DB' : '#374151'} />
                                    <Text className={`ml-2 font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                        Changer la photo
                                    </Text>
                                </TouchableOpacity>
                                <Text className={`text-xs text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                    PNG ou JPG. Max 2 Mo.
                                </Text>
                                {errors.image && (
                                    <Text className="text-xs text-red-500 mt-1 text-center">{errors.image}</Text>
                                )}
                            </View>
                        </View>
                    </View>

                    {/* Section Informations Personnelles */}
                    <View className="mb-6 px-2">
                        <Text className={`text-xl font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Paramètres du compte
                        </Text>
                        <Text className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Affichez et mettez à jour les détails de votre profil.
                        </Text>
                    </View>

                    {/* Formulaire Textuel */}
                    <View className={`p-5 rounded-3xl ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}>
                        
                        <Input
                            label="Nom de famille"
                            value={lastname}
                            onChangeText={setLastname}
                            error={errors.lastname}
                            disabled={isSubmitting}
                            icon={<Feather name="user" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />}
                        />

                        <Input
                            label="Prénom"
                            value={firstname}
                            onChangeText={setFirstname}
                            error={errors.firstname}
                            disabled={isSubmitting}
                            icon={<Feather name="user" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />}
                        />

                        <Input
                            label="E-mail"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            error={errors.email}
                            disabled={isSubmitting}
                            icon={<Feather name="mail" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />}
                        />

                        {/* Note de vérification d'email (Si pertinent pour votre logique mobile) */}
                        {user?.email_verified_at === null && (
                            <View className={`mb-4 p-3 rounded-xl ${isDark ? 'bg-yellow-900/30 border border-yellow-900/50' : 'bg-yellow-50 border border-yellow-100'}`}>
                                <Text className={`text-sm ${isDark ? 'text-yellow-500' : 'text-yellow-800'}`}>
                                    Votre adresse e-mail n'est pas vérifiée.
                                </Text>
                                <TouchableOpacity className="mt-1" onPress={() => Alert.alert("Fonctionnalité non implémentée", "La fonctionnalité de renvoi d'e-mail de vérification n'est pas encore disponible.")}>
                                    <Text className={`text-sm font-bold underline ${isDark ? 'text-yellow-400' : 'text-yellow-700'}`}>
                                        Renvoyer l'e-mail de vérification
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        <Input
                            label="Téléphone (facultatif)"
                            value={phone}
                            onChangeText={setPhone}
                            keyboardType="phone-pad"
                            error={errors.phone}
                            disabled={isSubmitting}
                            icon={<Feather name="phone" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />}
                        />

                        {/* Bouton de sauvegarde */}
                        <TouchableOpacity
                            onPress={handleUpdateAccount}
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