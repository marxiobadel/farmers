import { formatDate } from "@/constants/utils";
import { useTheme } from "@/context/theme-context";
import { useCurrentSite } from "@/hooks/api/use-site";
import { Batch } from "@/types";
import { Feather } from '@expo/vector-icons';
import { router } from "expo-router";
import { MotiView } from "moti";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { BarChart } from "react-native-gifted-charts";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function WeighingHub() {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

    const { data: currentSite, isLoading } = useCurrentSite();

    const [selectedBuildingId, setSelectedBuildingId] = useState<number | null>(null);
    const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);

    const activeBuildings = useMemo(() => {
        return currentSite?.buildings?.filter(b => b.is_active) || [];
    }, [currentSite]);

    const selectedBuilding = useMemo(() => {
        return activeBuildings.find(b => b.id === selectedBuildingId);
    }, [activeBuildings, selectedBuildingId]);

    const availableBatches = useMemo(() => {
        return selectedBuilding?.batches?.filter(b => b.status === 'active') || [];
    }, [selectedBuilding]);

    const selectedBatch = useMemo(() => {
        return availableBatches.find(b => b.id === selectedBatchId);
    }, [availableBatches, selectedBatchId]);

    useEffect(() => {
        if (activeBuildings.length > 0 && !selectedBuildingId) {
            setSelectedBuildingId(activeBuildings[0].id);
        }
    }, [activeBuildings]);

    useEffect(() => {
        if (availableBatches.length > 0) {
            setSelectedBatchId(availableBatches[0].id);
        } else {
            setSelectedBatchId(null);
        }
    }, [availableBatches, selectedBuildingId]);

    // Extraire la pesée la plus récente
    const latestWeighing = useMemo(() => {
        if (!selectedBatch?.weighingSessions || selectedBatch.weighingSessions.length === 0) return null;
        return [...selectedBatch.weighingSessions].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        )[0];
    }, [selectedBatch]);

    // Formater les données pour l'histogramme de distribution (Regroupement par tranches)
    const chartData = useMemo(() => {
        if (!latestWeighing?.weightSamples || latestWeighing.weightSamples.length === 0) {
            return [];
        }

        // 1. Extraire tous les poids
        const weights = latestWeighing.weightSamples.map(s => s.weight_value);

        // 2. Trouver le minimum et le maximum
        const minWeight = Math.min(...weights);
        const maxWeight = Math.max(...weights);

        // Cas exceptionnel : tous les animaux font EXACTEMENT le même poids
        if (minWeight === maxWeight) {
            return [{
                value: weights.length,
                label: `${minWeight}g`,
                frontColor: '#8B5CF6',
                topLabelComponent: () => (
                    <Text className={`text-[10px] font-bold mb-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                        {weights.length}
                    </Text>
                ),
            }];
        }

        // 3. Définir le nombre de tranches (ex: 7 colonnes pour un bel affichage mobile)
        const numBins = 7;
        const binSize = Math.ceil((maxWeight - minWeight) / numBins);

        // 4. Initialiser les compteurs pour chaque tranche
        const bins = Array(numBins).fill(0);

        // 5. Répartir les animaux dans leurs tranches respectives
        weights.forEach(w => {
            let binIndex = Math.floor((w - minWeight) / binSize);
            // Sécurité pour le poids maximum absolu
            if (binIndex >= numBins) binIndex = numBins - 1;
            bins[binIndex]++;
        });

        // 6. Formater pour le graphique
        return bins.map((count, i) => {
            const binStart = minWeight + (i * binSize);
            const binEnd = binStart + binSize - 1;

            return {
                value: count,
                // Label de l'axe X (ex: "1200-1250")
                label: `${binStart}-${binEnd}`,
                frontColor: '#8B5CF6',
                // N'afficher le label au-dessus que s'il y a des sujets dans cette tranche
                topLabelComponent: () => (
                    <Text className={`text-[10px] font-bold mb-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                        {count > 0 ? count : ''}
                    </Text>
                ),
            };
        });
    }, [latestWeighing, isDark]);

    // Calculer la valeur maximum (l'effectif le plus élevé) pour bien dimensionner l'axe Y
    const maxFrequency = useMemo(() => {
        if (chartData.length === 0) return 10;
        const max = Math.max(...chartData.map(d => d.value));
        // On ajoute 20% de marge en haut pour que le texte (topLabelComponent) ne soit pas coupé
        return Math.ceil(max + (max * 0.2)) + 1;
    }, [chartData]);

    if (isLoading) {
        return (
            <SafeAreaView className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <ActivityIndicator size="large" color="#8B5CF6" />
            </SafeAreaView>
        );
    }

    return (
        <View
            className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}
            style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
        >
            {/* --- HEADER --- */}
            <View className={`px-6 py-4 flex-row items-center justify-between bg-white dark:bg-gray-800 shadow-sm z-10 rounded-b-3xl`}>
                <TouchableOpacity onPress={() => router.back()} className={`w-10 h-10 items-center justify-center rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    <Feather name="arrow-left" size={20} color={isDark ? '#FFF' : '#111827'} />
                </TouchableOpacity>
                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Suivi des Pesées
                </Text>
                <View className="w-10" />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>

                {/* --- ÉTAPE 1 : BÂTIMENTS --- */}
                <View className="mt-6">
                    <Text className={`px-6 text-sm font-bold mb-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        1. Sélectionner le bâtiment
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24 }}>
                        {activeBuildings.map((building) => {
                            const isSelected = selectedBuildingId === building.id;
                            return (
                                <TouchableOpacity
                                    key={building.id}
                                    onPress={() => setSelectedBuildingId(building.id)}
                                    className={`mr-3 px-5 py-3 rounded-2xl flex-row items-center transition-colors shadow-sm
                                        ${isSelected ? 'bg-violet-500' : (isDark ? 'bg-gray-800' : 'bg-white border border-gray-100')}`}
                                >
                                    <Feather name="home" size={16} color={isSelected ? '#FFF' : (isDark ? '#9CA3AF' : '#6B7280')} />
                                    <Text className={`ml-2 font-semibold ${isSelected ? 'text-white' : (isDark ? 'text-gray-300' : 'text-gray-700')}`}>
                                        {building.name}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>

                {/* --- ÉTAPE 2 : BANDES --- */}
                {selectedBuilding && (
                    <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8">
                        <Text className={`px-6 text-sm font-bold mb-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            2. Sélectionner la bande active
                        </Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24 }}>
                            {availableBatches.length > 0 ? availableBatches.map((batch: Batch) => {
                                const isSelected = selectedBatchId === batch.id;
                                const animalName = batch.breed?.name || 'Inconnu';

                                return (
                                    <TouchableOpacity
                                        key={batch.id}
                                        onPress={() => setSelectedBatchId(batch.id)}
                                        className={`mr-3 px-5 py-2.5 rounded-xl border ${isSelected ? 'border-violet-500 bg-violet-50 dark:bg-violet-900/30' : (isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white')}`}
                                    >
                                        <Text className={`font-semibold ${isSelected ? 'text-violet-700 dark:text-violet-400' : (isDark ? 'text-gray-300' : 'text-gray-600')}`}>
                                            Bande #{batch.id} • {animalName}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            }) : (
                                <View className={`flex-row items-center px-4 py-3 mr-4 rounded-2xl border ${isDark ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                                    <View className={`w-10 h-10 rounded-full items-center justify-center mr-3 ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                                        <Feather name="inbox" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                    </View>
                                    <View>
                                        <Text className={`text-sm font-bold ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
                                            Bâtiment inoccupé
                                        </Text>
                                        <Text className={`text-[11px] mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                            Il n'y a aucune bande en cours ici.
                                        </Text>
                                    </View>
                                </View>
                            )}
                        </ScrollView>
                    </MotiView>
                )}

                {/* --- ÉTAPE 3 : DASHBOARD PESÉES --- */}
                {selectedBatch ? (
                    <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 100 }} className="mt-8 px-6">

                        <View className={`p-5 rounded-3xl shadow-sm border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                            <View className="flex-row justify-between items-center mb-4 border-b pb-4 border-gray-100 dark:border-gray-700">
                                <View>
                                    <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Dernière Pesée</Text>
                                    <Text className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                        {latestWeighing
                                            ? `Date : ${formatDate(latestWeighing.date)} (Jour ${latestWeighing.age_in_days})`
                                            : "Aucune pesée pour cette bande"}
                                    </Text>
                                </View>
                                <View className="bg-violet-100 dark:bg-violet-900/40 p-2 rounded-full">
                                    <Feather name="bar-chart-2" size={20} color="#8B5CF6" />
                                </View>
                            </View>

                            {latestWeighing ? (
                                <View className="space-y-4">
                                    <View className="flex-row justify-between flex-wrap gap-y-4">
                                        <View className="w-1/3">
                                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Poids Moyen</Text>
                                            <Text className={`text-xl font-black ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
                                                {Number(latestWeighing.average_weight).toFixed(1)} g
                                            </Text>
                                        </View>
                                        <View className="w-1/3 items-center">
                                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Objectif (Réf)</Text>
                                            <Text className={`text-lg font-bold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                                {latestWeighing.target_weight_ref ? `${Number(latestWeighing.target_weight_ref).toFixed(1)} g` : '--'}
                                            </Text>
                                        </View>
                                        <View className="w-1/3 items-end">
                                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Écart</Text>
                                            <Text className={`text-lg font-black ${latestWeighing.gap < -50 ? 'text-red-500' :
                                                (latestWeighing.gap > 50 ? 'text-emerald-500' : (isDark ? 'text-gray-100' : 'text-gray-800'))
                                                }`}>
                                                {latestWeighing.gap ?
                                                    <>{latestWeighing.gap > 0 ? '+' : ''}{Number(latestWeighing.gap).toFixed(1)} g</> :
                                                    <>--</>
                                                }
                                            </Text>
                                        </View>
                                    </View>

                                    <View className="h-[1px] w-full bg-gray-100 dark:bg-gray-700 my-2" />

                                    <View className="flex-row justify-between">
                                        <View>
                                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Échantillon</Text>
                                            <Text className={`text-sm font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {latestWeighing.sample_size} sujets
                                            </Text>
                                        </View>
                                        <View>
                                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Homogénéité</Text>
                                            <Text className={`text-sm font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {latestWeighing.uniformity_score}%
                                            </Text>
                                        </View>
                                        <View>
                                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                                {latestWeighing.feed_conversion_ratio ? "CV / IC" : "CV"}
                                            </Text>
                                            <Text className={`text-sm font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {latestWeighing.feed_conversion_ratio ? `${latestWeighing.cv}% / ${latestWeighing.feed_conversion_ratio}` : `${latestWeighing.cv}%`} 
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            ) : (
                                <View className="items-center py-4">
                                    <View className={`w-12 h-12 rounded-full items-center justify-center mb-3 ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                                        <Feather name="plus-circle" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                    </View>
                                    <Text className={`text-sm italic text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                        Aucune donnée de pesée.{'\n'}Lancez votre première session ci-dessous.
                                    </Text>
                                </View>
                            )}
                        </View>

                        {/* --- HISTOGRAMME DE DISTRIBUTION --- */}
                        <Text className={`text-lg font-bold mt-8 mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Distribution des Poids
                        </Text>
                        <View className={`p-4 rounded-3xl shadow-sm border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                            {chartData.length > 0 ? (
                                <>
                                    <Text className={`text-[10px] italic mb-6 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                        Effectif par tranche de poids (en grammes)
                                    </Text>

                                    <BarChart
                                        data={chartData}
                                        // isScrollable a été supprimé, la librairie gère ça automatiquement !
                                        maxValue={maxFrequency}
                                        height={200}
                                        barWidth={32}
                                        spacing={24}
                                        initialSpacing={10}
                                        roundedTop
                                        roundedBottom={false}
                                        xAxisThickness={1}
                                        yAxisThickness={0}
                                        yAxisTextStyle={{ color: isDark ? '#9CA3AF' : '#6B7280', fontSize: 10 }}
                                        xAxisLabelTextStyle={{ color: isDark ? '#9CA3AF' : '#6B7280', fontSize: 9, textAlign: 'center' }}
                                        xAxisColor={isDark ? '#374151' : '#E5E7EB'}
                                        rulesColor={isDark ? '#374151' : '#F3F4F6'}
                                        rulesType="solid"
                                        noOfSections={4}
                                        isAnimated
                                        animationDuration={400}
                                    />
                                </>
                            ) : (
                                <View className="items-center py-6">
                                    <Feather name="bar-chart-2" size={32} color={isDark ? '#4B5563' : '#D1D5DB'} />
                                    <Text className={`text-sm mt-3 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                        Aucun échantillon disponible pour afficher la distribution.
                                    </Text>
                                </View>
                            )}
                        </View>
                    </MotiView>
                ) : null}
            </ScrollView>

            {/* BOUTON FLOTTANT */}
            {selectedBatchId && (
                <MotiView
                    from={{ translateY: 100, opacity: 0 }}
                    animate={{ translateY: 0, opacity: 1 }}
                    className="absolute left-6 right-6"
                    style={{ bottom: Math.max(insets.bottom, 24) }}
                >
                    <TouchableOpacity
                        onPress={() => router.push(`/batches/${selectedBatchId}/weighings/create`)}
                        className="bg-violet-500 flex-row justify-center items-center py-4 rounded-2xl shadow-lg shadow-violet-500/40"
                    >
                        <Feather name="plus" size={22} color="#FFF" />
                        <Text className="text-white text-lg font-bold ml-3">Démarrer une session</Text>
                    </TouchableOpacity>
                </MotiView>
            )}
        </View>
    );
}