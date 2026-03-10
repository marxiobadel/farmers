import { PRIMARY_COLOR } from "@/constants/utils";
import { useTheme } from "@/context/theme-context";
import { useCurrentSite } from "@/hooks/api/use-site";
import { Batch } from "@/types";
import { Feather } from '@expo/vector-icons';
import { router } from "expo-router";
import { MotiView } from "moti";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Dimensions, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

const screenWidth = Dimensions.get("window").width;

export default function DailyRecordsHub() {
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

    const latestRecord = useMemo(() => {
        if (!selectedBatch?.dailyRecords || selectedBatch.dailyRecords.length === 0) return null;
        return [...selectedBatch.dailyRecords].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        )[0];
    }, [selectedBatch]);

    // Formatage des données pour react-native-gifted-charts
    const chartData = useMemo(() => {
        if (!selectedBatch?.dailyRecords || selectedBatch.dailyRecords.length === 0) {
            return [{ value: 0, label: '-' }];
        }

        const sortedRecords = [...selectedBatch.dailyRecords]
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
            .slice(-7);

        return sortedRecords.map(r => {
            const d = new Date(r.date);
            return {
                value: r.feed_consumed || 0,
                label: `${d.getDate()}/${d.getMonth() + 1}`,
                dataPointText: `${r.feed_consumed || 0}` // Texte affiché sur le point
            };
        });
    }, [selectedBatch]);

    if (isLoading) {
        return (
            <SafeAreaView className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
            </SafeAreaView>
        );
    }

    return (
        <View
            className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}
            style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
        >
            <View className={`px-6 py-4 flex-row items-center justify-between bg-white dark:bg-gray-800 shadow-sm z-10 rounded-b-3xl`}>
                <TouchableOpacity onPress={() => router.back()} className={`w-10 h-10 items-center justify-center rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    <Feather name="arrow-left" size={20} color={isDark ? '#FFF' : '#111827'} />
                </TouchableOpacity>
                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Suivi Journalier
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
                                        ${isSelected ? 'bg-emerald-500' : (isDark ? 'bg-gray-800' : 'bg-white border border-gray-100')}`}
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
                                        className={`mr-3 px-5 py-2.5 rounded-xl border ${isSelected ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30' : (isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white')}`}
                                    >
                                        <Text className={`font-semibold ${isSelected ? 'text-emerald-700 dark:text-emerald-400' : (isDark ? 'text-gray-300' : 'text-gray-600')}`}>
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

                {/* --- ÉTAPE 3 : DASHBOARD DYNAMIQUE --- */}
                {selectedBatch ? (
                    <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 100 }} className="mt-8 px-6">

                        {/* Carte : Données du dernier rapport (Même code qu'avant) */}
                        <View className={`p-5 rounded-3xl shadow-sm border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                            {/* En-tête de la carte */}
                            <View className="flex-row justify-between items-center mb-4 border-b pb-4 border-gray-100 dark:border-gray-700">
                                <View>
                                    <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Dernier Rapport</Text>
                                    <Text className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                        {latestRecord
                                            ? `Date : ${new Date(latestRecord.date).toLocaleDateString()} (Jour ${latestRecord.age_in_days})`
                                            : "Aucun rapport pour cette bande"}
                                    </Text>
                                </View>
                                <View className="bg-emerald-100 dark:bg-emerald-900/40 p-2 rounded-full">
                                    <Feather name="calendar" size={20} color="#10B981" />
                                </View>
                            </View>

                            {latestRecord ? (
                                <View className="space-y-4">
                                    {/* Ligne 1 : Pertes & Consommation */}
                                    <View className="flex-row justify-between flex-wrap gap-y-4">
                                        <View className="items-center w-1/4">
                                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Mortalité</Text>
                                            <Text className={`text-lg font-black ${latestRecord.mortality > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                                                {latestRecord.mortality}
                                            </Text>
                                        </View>
                                        <View className="items-center w-1/4">
                                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Réforme</Text>
                                            <Text className={`text-lg font-black ${latestRecord.culling > 0 ? 'text-orange-500' : (isDark ? 'text-gray-100' : 'text-gray-800')}`}>
                                                {latestRecord.culling}
                                            </Text>
                                        </View>
                                        <View className="items-center w-1/4">
                                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Aliment</Text>
                                            <Text className={`text-lg font-black ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
                                                {Number(latestRecord.feed_consumed / 1000).toFixed(1)} kg
                                            </Text>
                                        </View>
                                        <View className="items-center w-1/4">
                                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Eau</Text>
                                            <Text className={`text-lg font-black ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
                                                {Number(latestRecord.water_consumed / 1000).toFixed(2)} l
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Séparateur */}
                                    <View className="h-[1px] w-full bg-gray-100 dark:bg-gray-700 my-2" />

                                    {/* Ligne 2 : Ambiance & Climat */}
                                    <View className="flex-row justify-between px-2">
                                        <View className="flex-row items-center">
                                            <Feather name="sunrise" size={14} color="#F59E0B" />
                                            <Text className={`ml-2 font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {latestRecord.morning_temperature}°C
                                            </Text>
                                        </View>
                                        <View className="flex-row items-center">
                                            <Feather name="moon" size={14} color="#8B5CF6" />
                                            <Text className={`ml-2 font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {latestRecord.evening_temperature}°C
                                            </Text>
                                        </View>
                                        <View className="flex-row items-center">
                                            <Feather name="droplet" size={14} color="#3B82F6" />
                                            <Text className={`ml-2 font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {latestRecord.humidity_percentage}%
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Ligne 3 : Observations */}
                                    {latestRecord.observations ? (
                                        <View className={`mt-3 p-3 rounded-xl ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                                            <View className="flex-row items-center mb-1">
                                                <Feather name="info" size={12} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                                <Text className={`text-xs ml-1 font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                                    Observations
                                                </Text>
                                            </View>
                                            <Text className={`text-sm ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                                                {latestRecord.observations}
                                            </Text>
                                        </View>
                                    ) : null}

                                </View>
                            ) : (
                                <View className="items-center py-4">
                                    <View className={`w-12 h-12 rounded-full items-center justify-center mb-3 ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                                        <Feather name="file-text" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                    </View>
                                    <Text className={`text-sm italic text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                        Aucun historique trouvé.{'\n'}Ajoutez votre premier rapport ci-dessous.
                                    </Text>
                                </View>
                            )}
                        </View>

                        {/* --- NOUVEAU GRAPHIQUE PRO --- */}
                        <Text className={`text-lg font-bold mt-8 mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Conso. Alimentaire (7 jours)
                        </Text>
                        <View className={`p-4 rounded-3xl shadow-sm border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                            <LineChart
                                data={chartData}
                                areaChart
                                curved // Rendu lisse (bézier)
                                width={screenWidth - 100} // Adapté au padding de la carte
                                height={200}
                                color="#10B981" // Emerald-500
                                startFillColor="#10B981"
                                endFillColor="#10B981"
                                startOpacity={0.3}
                                endOpacity={0.05}
                                spacing={45} // Espace entre les points
                                initialSpacing={15}
                                thickness={3}
                                yAxisTextStyle={{ color: isDark ? '#9CA3AF' : '#6B7280', fontSize: 10 }}
                                xAxisLabelTextStyle={{ color: isDark ? '#9CA3AF' : '#6B7280', fontSize: 10, marginBottom: 4 }}
                                rulesColor={isDark ? '#374151' : '#F3F4F6'}
                                rulesType="solid"
                                yAxisColor="transparent"
                                xAxisColor={isDark ? '#374151' : '#E5E7EB'}
                                hideDataPoints={false}
                                dataPointsColor="#10B981"
                                dataPointsRadius={4}
                                textShiftY={-10}
                                textColor={isDark ? '#D1D5DB' : '#374151'}
                                textFontSize={10}
                                // Configuration professionnelle de l'infobulle au toucher
                                pointerConfig={{
                                    pointerStripHeight: 160,
                                    pointerStripColor: isDark ? '#4B5563' : '#D1D5DB',
                                    pointerStripWidth: 2,
                                    pointerColor: '#10B981',
                                    radius: 6,
                                    pointerLabelWidth: 80,
                                    pointerLabelHeight: 30,
                                    activatePointersOnLongPress: false,
                                    autoAdjustPointerLabelPosition: true,
                                    pointerLabelComponent: (items: any) => {
                                        return (
                                            <View className={`px-2 py-1 rounded-md shadow-sm items-center justify-center ${isDark ? 'bg-gray-700' : 'bg-gray-800'}`}>
                                                <Text className="text-white font-bold text-xs">{items[0].value} g</Text>
                                            </View>
                                        );
                                    },
                                }}
                            />
                        </View>

                    </MotiView>
                ) : null}
            </ScrollView>

            {/* Bouton Flottant (Corrigé avec insets) */}
            {selectedBatchId && (
                <MotiView
                    from={{ translateY: 100, opacity: 0 }}
                    animate={{ translateY: 0, opacity: 1 }}
                    className="absolute left-6 right-6"
                    style={{ bottom: Math.max(insets.bottom, 24) }}
                >
                    <TouchableOpacity
                        onPress={() => router.push(`/batches/${selectedBatchId}/records/create`)}
                        className="bg-emerald-500 flex-row justify-center items-center py-4 rounded-2xl shadow-lg shadow-emerald-500/40"
                    >
                        <Feather name="edit-3" size={22} color="#FFF" />
                        <Text className="text-white text-lg font-bold ml-3">Ajouter le rapport d'aujourd'hui</Text>
                    </TouchableOpacity>
                </MotiView>
            )}
        </View>
    );
}