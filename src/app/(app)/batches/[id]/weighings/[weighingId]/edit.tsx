import Button from "@/components/core/button";
import Input from "@/components/core/input";
import { useTheme } from "@/context/theme-context";
import { useBatch, useBatchWeighing, useUpdateBatchWeighing } from "@/hooks/api/use-batches";
import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function EditBatchWeighingScreen() {
    // Récupération dynamique de l'ID du lot et de la pesée
    const { id, weighingId } = useLocalSearchParams<{ id: string, weighingId: string }>();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    const { data: batch } = useBatch(id);
    
    // Récupération des données existantes
    const { data: weighing, isLoading: isLoadingWeighing, isError: isErrorWeighing } = useBatchWeighing(id, weighingId);

    const updateMutation = useUpdateBatchWeighing(id);

    const [date, setDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);

    const [currentWeight, setCurrentWeight] = useState("");
    const [weights, setWeights] = useState<{ id: string, value: number }[]>([]);

    // PRÉ-REMPLISSAGE DES DONNÉES
    useEffect(() => {
        if (weighing) {
            if (weighing.date) {
                setDate(new Date(weighing.date));
            }
            // On mappe les weightSamples existants dans notre état local
            // (Assurez-vous que le champ valeur s'appelle bien 'value' ou adaptez-le)
            if (weighing.weightSamples && weighing.weightSamples.length > 0) {
                const loadedWeights = weighing.weightSamples.map(ws => ({
                    id: ws.id.toString(),
                    value: Number((ws as any).weight_value || 0) 
                }));
                setWeights(loadedWeights);
            }
        }
    }, [weighing]);

    // Calculs Mathématiques Avancés en temps réel
    const stats = useMemo(() => {
        const count = weights.length;
        if (count === 0) return { count: 0, average: 0, cv: "0.0", uniformity: 0 };

        const total = weights.reduce((sum, item) => sum + item.value, 0);
        const average = total / count;

        const variance = weights.reduce((sum, item) => sum + Math.pow(item.value - average, 2), 0) / count;
        const standardDeviation = Math.sqrt(variance);
        const cv = average > 0 ? (standardDeviation / average) * 100 : 0;

        const lowerBound = average * 0.9;
        const upperBound = average * 1.1;
        const uniformCount = weights.filter(w => w.value >= lowerBound && w.value <= upperBound).length;
        const uniformity = (uniformCount / count) * 100;

        return { 
            count, 
            average: Math.round(average), 
            cv: cv.toFixed(1), 
            uniformity: Math.round(uniformity) 
        };
    }, [weights]);

    const onChangeDate = (event: any, selectedDate?: Date) => {
        const currentDate = selectedDate || date;
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
        }
        setDate(currentDate);
    };

    const handleAddWeight = () => {
        const value = Number(currentWeight.trim());
        if (!value || isNaN(value) || value <= 0) return;

        setWeights(prev => [{ id: Date.now().toString() + Math.random(), value }, ...prev]);
        setCurrentWeight("");
    };

    const removeWeight = (idToRemove: string) => {
        setWeights(prev => prev.filter(w => w.id !== idToRemove));
    };

    const handleSubmit = () => {
        if (weights.length === 0) {
            Alert.alert("Erreur", "Veuillez saisir au moins un poids d'échantillon.");
            return;
        }

        const formattedDate = date.toISOString().split('T')[0];

        const payload = {
            date: formattedDate,
            weights: weights.map(w => ({ value: w.value }))
        };

        updateMutation.mutate({ weighingId, payload }, {
            onSuccess: () => {
                router.back();
            },
            onError: (error: any) => {
                Alert.alert(
                    "Erreur",
                    error?.response?.data?.message || "Une erreur est survenue lors de la modification."
                );
            }
        });
    };

    if (isLoadingWeighing) {
        return (
            <SafeAreaView className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <ActivityIndicator size="large" color="#F97316" />
                <Text className={`mt-4 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Chargement de la pesée...</Text>
            </SafeAreaView>
        );
    }

    if (isErrorWeighing || !weighing) {
        return (
            <SafeAreaView className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <Feather name="alert-circle" size={48} color="#EF4444" className="mb-4" />
                <Text className={`text-lg mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Impossible de charger la pesée</Text>
                <Button title="Retour" onPress={() => router.back()} className="px-8 bg-orange-600" />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            {/* Header */}
            <View className={`px-5 py-4 flex-row items-center border-b ${isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-white'}`}>
                <TouchableOpacity onPress={() => router.back()} className="mr-4 p-2 -ml-2">
                    <Feather name="arrow-left" size={24} color={isDark ? '#FFF' : '#111827'} />
                </TouchableOpacity>
                <View>
                    <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Modifier la pesée</Text>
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
                    contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    automaticallyAdjustKeyboardInsets={true}
                >
                    {/* Bloc Date */}
                    <View className={`p-5 mb-4 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <Text className={`mb-1.5 ml-1 text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                            Date de la session
                        </Text>
                        <TouchableOpacity 
                            onPress={() => setShowDatePicker(true)}
                            className={`w-full h-14 border rounded-xl flex-row items-center px-4 mb-2
                                ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}
                            `}
                        >
                            <Feather name="calendar" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} className="mr-3" />
                            <Text className={`text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {date.toLocaleDateString('fr-FR')}
                            </Text>
                        </TouchableOpacity>

                        {showDatePicker && (
                            <DateTimePicker
                                testID="dateTimePicker"
                                value={date}
                                mode="date"
                                is24Hour={true}
                                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                onChange={onChangeDate}
                                maximumDate={new Date()} 
                            />
                        )}
                        {Platform.OS === 'ios' && showDatePicker && (
                            <TouchableOpacity onPress={() => setShowDatePicker(false)} className="items-end mb-4">
                                <Text className="text-orange-600 font-bold text-base">Valider la date</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Bloc Saisie Rapide */}
                    <View className={`p-5 mb-4 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <View className="flex-row items-center justify-between mb-4">
                            <Text className={`font-semibold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                Ajouter des sujets
                            </Text>
                        </View>
                        
                        <View className="flex-row items-start">
                            <View className="flex-1 mr-3">
                                <Input
                                    placeholder="Ex: 1540 (en grammes)"
                                    keyboardType="numeric"
                                    value={currentWeight}
                                    onChangeText={setCurrentWeight}
                                    onSubmitEditing={handleAddWeight} 
                                    blurOnSubmit={false} 
                                    returnKeyType="done"
                                    className="mb-0"
                                />
                            </View>
                            <TouchableOpacity 
                                onPress={handleAddWeight}
                                className={`h-14 px-5 rounded-xl items-center justify-center bg-orange-600`}
                            >
                                <Feather name="plus" size={24} color="#FFF" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Bloc Statistiques enrichi */}
                    <View className={`p-5 mb-6 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        
                        {/* Grille 2x2 des statistiques en temps réel */}
                        <View className="flex-row flex-wrap justify-between mb-5 bg-orange-50 dark:bg-orange-900/20 p-4 rounded-xl gap-y-4">
                            <View className="w-[48%] items-center">
                                <Text className={`text-xs ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>Sujets pesés</Text>
                                <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.count}</Text>
                            </View>
                            <View className="w-[48%] items-center">
                                <Text className={`text-xs ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>Moyenne provisoire</Text>
                                <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.average} g</Text>
                            </View>
                            
                            {/* Séparateur horizontal */}
                            <View className={`w-full h-[1px] ${isDark ? 'bg-orange-900/50' : 'bg-orange-200/50'}`} />

                            <View className="w-[48%] items-center">
                                <Text className={`text-xs ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>Uniformité</Text>
                                <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.uniformity}%</Text>
                            </View>
                            <View className="w-[48%] items-center">
                                <Text className={`text-xs ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>CV (Coeff. Var.)</Text>
                                <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.cv}%</Text>
                            </View>
                        </View>

                        <Text className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Échantillons enregistrés :
                        </Text>
                        
                        {weights.length === 0 ? (
                            <Text className={`italic text-center py-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                Aucun poids saisi.
                            </Text>
                        ) : (
                            <View className="flex-row flex-wrap gap-2">
                                {weights.map((w) => (
                                    <TouchableOpacity 
                                        key={w.id} 
                                        onPress={() => removeWeight(w.id)}
                                        className={`flex-row items-center px-3 py-2 rounded-full border
                                            ${isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'}
                                        `}
                                    >
                                        <Text className={`font-medium mr-2 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>
                                            {w.value} g
                                        </Text>
                                        <View className="bg-red-100 dark:bg-red-900/30 rounded-full p-0.5">
                                            <Feather name="x" size={12} color="#EF4444" />
                                        </View>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </View>
                </ScrollView>

                {/* BOUTON FIXE EN BAS */}
                <View className={`p-5 border-t ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                    <Button 
                        title="Enregistrer les modifications"
                        onPress={handleSubmit}
                        loading={updateMutation.isPending}
                        disabled={updateMutation.isPending || weights.length === 0}
                        className="bg-orange-600 m-0" 
                    />
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}