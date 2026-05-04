import { useTheme } from "@/context/theme-context";
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from "react-native-safe-area-context";
import { clearTempCalculation, getTempCalculation } from '../../../constants/utils';

// 1. Définition de l'interface pour un typage professionnel
interface CalculationResult {
    title: string;
    feedEstimate?: string;
    waterEstimate?: string;
    eggEstimate?: string;
    interpretation: string;
    uniformity?: {
        value: number;
        label: string;
        color: string;
        averageWeight: string;
    };
    ic?: string;
    layingRate?: string;
    gmq?: string;
}

export default function CalculatorResult() {
    const router = useRouter();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    const [results, setResults] = useState<CalculationResult | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            const savedData = await getTempCalculation();
            if (savedData && savedData.results) {
                setResults(savedData.results);
            } else {
                router.replace('/calculator'); // Sécurité
            }
            setLoading(false);
        };
        loadData();
    }, []);

    const handleReset = async () => {
        await clearTempCalculation();
        router.replace('/calculator');
    };

    if (loading || !results) {
        return (
            <View className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <ActivityIndicator size="large" color="#059669" />
                <Text className={`mt-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Génération du rapport...</Text>
            </View>
        );
    }

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }} showsVerticalScrollIndicator={false}>
                
                {/* En-tête du résultat */}
                <View className="items-center mb-8 mt-4">
                    <View className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full items-center justify-center mb-4">
                        <Feather name="pie-chart" size={32} color={isDark ? '#34d399' : '#059669'} />
                    </View>
                    <Text className={`text-2xl font-bold text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {results.title}
                    </Text>
                    <Text className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Rapport généré avec succès
                    </Text>
                </View>

                {/* Section 1 : Performances Zootechniques (Si disponibles) */}
                {(results.uniformity || results.ic || results.layingRate || results.gmq) && (
                    <View className={`p-5 rounded-2xl mb-6 shadow-sm border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                        <Text className={`font-bold text-lg mb-4 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                            Indices de Performance
                        </Text>

                        {results.uniformity && (
                            <>
                                <View className="flex-row justify-between items-center mb-3">
                                    <View className="flex-row items-center">
                                        <Feather name="target" size={16} color={isDark ? '#9ca3af' : '#6b7280'} />
                                        <Text className={`ml-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Poids moyen :</Text>
                                    </View>
                                    <Text className={`font-bold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{results.uniformity.averageWeight} kg</Text>
                                </View>
                                <View className="flex-row justify-between items-center mb-4 pb-4 border-b border-gray-100 dark:border-gray-700">
                                    <View className="flex-row items-center">
                                        <Feather name="users" size={16} color={isDark ? '#9ca3af' : '#6b7280'} />
                                        <Text className={`ml-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Uniformité :</Text>
                                    </View>
                                    <View className="flex-row items-center">
                                        <Text className={`font-bold text-lg mr-2 ${results.uniformity.color}`}>
                                            {results.uniformity.value}%
                                        </Text>
                                        <View className={`px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-700`}>
                                            <Text className={`text-xs font-bold ${results.uniformity.color}`}>{results.uniformity.label}</Text>
                                        </View>
                                    </View>
                                </View>
                            </>
                        )}

                        {results.ic && (
                            <View className="flex-row justify-between items-center mb-3">
                                <View className="flex-row items-center">
                                    <Feather name="trending-down" size={16} color={isDark ? '#9ca3af' : '#6b7280'} />
                                    <Text className={`ml-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Indice de Consommation :</Text>
                                </View>
                                <Text className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{results.ic}</Text>
                            </View>
                        )}

                        {results.gmq && (
                            <View className="flex-row justify-between items-center mb-3">
                                <View className="flex-row items-center">
                                    <Feather name="trending-up" size={16} color={isDark ? '#9ca3af' : '#6b7280'} />
                                    <Text className={`ml-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Gain Moyen Quotidien :</Text>
                                </View>
                                <Text className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{results.gmq} g/j</Text>
                            </View>
                        )}

                        {results.layingRate && (
                            <View className="flex-row justify-between items-center mb-3">
                                <View className="flex-row items-center">
                                    <Feather name="activity" size={16} color={isDark ? '#9ca3af' : '#6b7280'} />
                                    <Text className={`ml-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Taux de ponte :</Text>
                                </View>
                                <Text className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{results.layingRate}%</Text>
                            </View>
                        )}
                    </View>
                )}

                {/* Section 2 : Estimations Globales (Affichage en 2 colonnes) */}
                <Text className={`font-bold text-lg mb-3 ml-1 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                    Estimations Globales
                </Text>
                <View className="flex-row mb-6">
                    {/* Carte Aliment */}
                    <View className={`flex-1 p-4 rounded-2xl mr-2 shadow-sm border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                        <View className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/30 items-center justify-center mb-2">
                            <Feather name="box" size={16} color={isDark ? '#fbbf24' : '#d97706'} />
                        </View>
                        <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Besoin Aliment</Text>
                        <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>{results.feedEstimate}</Text>
                    </View>

                    {/* Carte Eau / Œufs */}
                    <View className={`flex-1 p-4 rounded-2xl ml-2 shadow-sm border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                        <View className={`w-8 h-8 rounded-full items-center justify-center mb-2 ${results.eggEstimate ? 'bg-orange-100 dark:bg-orange-900/30' : 'bg-blue-100 dark:bg-blue-900/30'}`}>
                            <Feather name={results.eggEstimate ? "sun" : "droplet"} size={16} color={results.eggEstimate ? (isDark ? '#fb923c' : '#ea580c') : (isDark ? '#60a5fa' : '#2563eb')} />
                        </View>
                        <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {results.eggEstimate ? 'Production' : 'Besoin Eau'}
                        </Text>
                        <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {results.eggEstimate || results.waterEstimate}
                        </Text>
                    </View>
                </View>

                {/* Section 3 : Interprétation */}
                <View className={`p-5 rounded-2xl mb-10 border ${isDark ? 'bg-emerald-900/20 border-emerald-800' : 'bg-emerald-50 border-emerald-200'}`}>
                    <View className="flex-row items-center mb-3">
                        <Feather name="info" size={18} color={isDark ? '#34d399' : '#059669'} />
                        <Text className={`font-bold ml-2 text-lg ${isDark ? 'text-emerald-400' : 'text-emerald-800'}`}>
                            Avis de l'expert
                        </Text>
                    </View>
                    <Text className={`leading-6 ${isDark ? 'text-emerald-100/80' : 'text-emerald-900'}`}>
                        {results.interpretation}
                    </Text>
                </View>

                {/* Boutons d'action */}
                <View className="mt-auto mb-4">
                    <TouchableOpacity
                        onPress={handleReset}
                        activeOpacity={0.8}
                        className={`flex-row justify-center items-center rounded-xl py-4 mb-3 border ${
                            isDark ? 'border-emerald-700 bg-emerald-900/30' : 'border-emerald-600 bg-emerald-50'
                        }`}
                    >
                        <Feather name="refresh-cw" size={18} color={isDark ? '#34d399' : '#059669'} />
                        <Text className="text-emerald-600 dark:text-emerald-400 font-bold ml-2">Effectuer un nouveau calcul</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => router.replace('/login')}
                        activeOpacity={0.8}
                        className={`flex-row justify-center items-center rounded-xl py-4 ${
                            isDark ? 'bg-gray-800' : 'bg-gray-200'
                        }`}
                    >
                        <Feather name="log-in" size={18} color={isDark ? '#e5e7eb' : '#374151'} />
                        <Text className={`font-semibold ml-2 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                            Retourner à la connexion
                        </Text>
                    </TouchableOpacity>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}