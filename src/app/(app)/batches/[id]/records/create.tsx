import Button from "@/components/core/button";
import Input from "@/components/core/input";
import { useTheme } from "@/context/theme-context";
import { useBatch, useCreateBatchRecord } from "@/hooks/api/use-batches";
import { DailyRecord } from "@/types";
import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CreateBatchRecordScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    const { data: batch } = useBatch(id);
    const createMutation = useCreateBatchRecord(id);

    // État du formulaire
    const [formData, setFormData] = useState({
        feed_consumed: "",
        water_consumed: "",
        mortality: "0",
        culling: "0",
        morning_temperature: "",
        evening_temperature: "",
        humidity_percentage: "",
        observations: "",
    });

    // NOUVEAU : États pour la date
    const [date, setDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);

    const updateField = (key: keyof typeof formData, value: string) => {
        setFormData(prev => ({ ...prev, [key]: value }));
    };

    // Gestion du sélecteur de date
    const onChangeDate = (event: any, selectedDate?: Date) => {
        const currentDate = selectedDate || date;
        // Sur Android, fermer le picker après sélection
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
        }
        setDate(currentDate);
    };

    const handleSubmit = () => {
        if (!formData.feed_consumed || !formData.water_consumed) {
            Alert.alert("Erreur", "Veuillez renseigner au moins l'aliment et l'eau consommés.");
            return;
        }

        const formattedDate = date.toISOString().split('T')[0];

        const payload: Partial<DailyRecord> = {
            date: formattedDate as any, // Ajout de la date ici
            feed_consumed: Number(formData.feed_consumed),
            water_consumed: Number(formData.water_consumed),
            mortality: Number(formData.mortality),
            culling: Number(formData.culling),
            morning_temperature: formData.morning_temperature ? Number(formData.morning_temperature) : undefined,
            evening_temperature: formData.evening_temperature ? Number(formData.evening_temperature) : undefined,
            humidity_percentage: formData.humidity_percentage ? Number(formData.humidity_percentage) : undefined,
            observations: formData.observations || undefined,
        };

        createMutation.mutate(payload, {
            onSuccess: () => {
                router.back();
            },
            onError: (error: any) => {
                Alert.alert(
                    "Erreur",
                    error?.response?.data?.message || "Une erreur est survenue lors de l'enregistrement."
                );
            }
        });
    };

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            {/* Header */}
            <View className={`px-5 py-4 flex-row items-center border-b ${isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-white'}`}>
                <TouchableOpacity onPress={() => router.back()} className="mr-4 p-2 -ml-2">
                    <Feather name="arrow-left" size={24} color={isDark ? '#FFF' : '#111827'} />
                </TouchableOpacity>
                <View>
                    <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Nouveau Relevé</Text>
                    {batch && (
                        <Text className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Lot #{batch.id} • {batch.building?.name}
                        </Text>
                    )}
                </View>
            </View>

            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
                keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
                className="flex-1"
            >
                <ScrollView 
                    contentContainerStyle={{ padding: 20, paddingBottom: 150 }}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    automaticallyAdjustKeyboardInsets={true}
                >
                    {/* NOUVEAU : Bloc Date */}
                    <View className={`p-5 mb-6 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <Text className={`font-semibold mb-4 text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Informations générales
                        </Text>
                        
                        <Text className={`mb-1.5 ml-1 text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                            Date du relevé
                        </Text>
                        <TouchableOpacity 
                            onPress={() => setShowDatePicker(true)}
                            className={`w-full h-14 border rounded-xl flex-row items-center px-4 mb-2
                                ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}
                            `}
                        >
                            <Feather name="calendar" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} className="mr-3" />
                            <Text className={`text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {date.toLocaleDateString('fr-FR')} {/* Affiche la date au format local (ex: 24/10/2023) */}
                            </Text>
                        </TouchableOpacity>

                        {/* Sélecteur natif (invisible tant que showDatePicker est false sur Android) */}
                        {showDatePicker && (
                            <DateTimePicker
                                testID="dateTimePicker"
                                value={date}
                                mode="date"
                                is24Hour={true}
                                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                onChange={onChangeDate}
                                maximumDate={new Date()} // Empêche de choisir une date dans le futur
                            />
                        )}
                        
                        {/* Pour iOS : bouton de validation car le 'spinner' ne se ferme pas tout seul */}
                        {Platform.OS === 'ios' && showDatePicker && (
                            <TouchableOpacity 
                                onPress={() => setShowDatePicker(false)}
                                className="items-end mb-4"
                            >
                                <Text className="text-emerald-600 font-bold text-base">Valider la date</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    <View className={`p-5 mb-6 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <Text className={`font-semibold mb-4 text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Consommations
                        </Text>
                        
                        <Input
                            label="Aliment consommé (g)"
                            placeholder="Ex: 15000"
                            keyboardType="numeric"
                            value={formData.feed_consumed}
                            onChangeText={(text: string) => updateField('feed_consumed', text)}
                            className="mb-4"
                        />
                        <Input
                            label="Eau consommée (ml)"
                            placeholder="Ex: 20000"
                            keyboardType="numeric"
                            value={formData.water_consumed}
                            onChangeText={(text: string) => updateField('water_consumed', text)}
                            className="mb-4"
                        />
                    </View>

                    <View className={`p-5 mb-6 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <Text className={`font-semibold mb-4 text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Pertes
                        </Text>
                        
                        <View className="flex-row justify-between mb-4 gap-x-4">
                            <View className="flex-1">
                                <Input
                                    label="Mortalité"
                                    placeholder="0"
                                    keyboardType="numeric"
                                    value={formData.mortality}
                                    onChangeText={(text: string) => updateField('mortality', text)}
                                />
                            </View>
                            <View className="flex-1">
                                <Input
                                    label="Sujets écartés"
                                    placeholder="0"
                                    keyboardType="numeric"
                                    value={formData.culling}
                                    onChangeText={(text: string) => updateField('culling', text)}
                                />
                            </View>
                        </View>
                    </View>

                    <View className={`p-5 mb-6 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <Text className={`font-semibold mb-4 text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Environnement (Optionnel)
                        </Text>
                        
                        <View className="flex-row justify-between mb-4 gap-x-4">
                            <View className="flex-1">
                                <Input
                                    label="Temp. Matin (°C)"
                                    placeholder="24"
                                    keyboardType="numeric"
                                    value={formData.morning_temperature}
                                    onChangeText={(text: string) => updateField('morning_temperature', text)}
                                />
                            </View>
                            <View className="flex-1">
                                <Input
                                    label="Temp. Soir (°C)"
                                    placeholder="28"
                                    keyboardType="numeric"
                                    value={formData.evening_temperature}
                                    onChangeText={(text: string) => updateField('evening_temperature', text)}
                                />
                            </View>
                        </View>
                        
                        <Input
                            label="Humidité (%)"
                            placeholder="Ex: 60"
                            keyboardType="numeric"
                            value={formData.humidity_percentage}
                            onChangeText={(text: string) => updateField('humidity_percentage', text)}
                            className="mb-4"
                        />
                    </View>

                    <View className={`p-5 mb-6 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <Text className={`font-semibold mb-4 text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Notes
                        </Text>
                        <Input
                            label="Observations"
                            placeholder="Comportement anormal, traitements administrés..."
                            multiline={true}
                            numberOfLines={4}
                            value={formData.observations}
                            onChangeText={(text: string) => updateField('observations', text)}
                        />
                    </View>

                    <Button 
                        title="Enregistrer le relevé"
                        onPress={handleSubmit}
                        loading={createMutation.isPending}
                        disabled={createMutation.isPending}
                        className="mt-2 mb-8 bg-emerald-600"
                    />
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}