// src/app/(app)/(tabs)/index.tsx
import Button from "@/components/core/button";
import Input from "@/components/core/input";
import { calculateCurrentAge, PRIMARY_COLOR } from "@/constants/utils";
import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { useCreateBatchWeighing, useSites } from "@/hooks/api/use-site";
import { Batch, Building, Site } from "@/types";
import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from "expo-router";
import { MotiView } from "moti";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function WeighingDashboard() {
    const { user } = useSession();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

    const {
        data: sitesData,
        isLoading: isSitesLoading,
        refetch,
        isRefetching,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage
    } = useSites();

    const sites = useMemo(() => {
        return sitesData?.pages.flatMap(page => page.data) || [];
    }, [sitesData]); 

    const [selectedSite, setSelectedSite] = useState<Site | null>(null);
    const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
    const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);

    const [date, setDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [currentWeight, setCurrentWeight] = useState("");
    const [weights, setWeights] = useState<{ id: string, value: number }[]>([]);

    const createMutation = useCreateBatchWeighing(selectedBatch?.id ? String(selectedBatch.id) : "");

    // 🛡️ Statistiques sécurisées
    const stats = useMemo(() => {
        const safeWeights = weights || [];
        const count = safeWeights.length;
        if (count === 0) return { count: 0, average: 0, cv: "0.0", uniformity: 0 };

        const total = safeWeights.reduce((sum, item) => sum + item.value, 0);
        const average = total / count;
        const variance = safeWeights.reduce((sum, item) => sum + Math.pow(item.value - average, 2), 0) / count;
        const standardDeviation = Math.sqrt(variance);
        const cv = average > 0 ? (standardDeviation / average) * 100 : 0;

        const lowerBound = average * 0.9;
        const upperBound = average * 1.1;
        const uniformCount = safeWeights.filter(w => w.value >= lowerBound && w.value <= upperBound).length;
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
        if (Platform.OS === 'android') setShowDatePicker(false);
        setDate(currentDate);
    };

    const handleAddWeight = () => {
        const value = Number(currentWeight.trim());
        if (!value || isNaN(value) || value <= 0) return;
        setWeights(prev => [{ id: Date.now().toString() + Math.random(), value }, ...(prev || [])]);
        setCurrentWeight("");
    };

    const removeWeight = (idToRemove: string) => {
        setWeights(prev => (prev || []).filter(w => w.id !== idToRemove));
    };

    const handleSubmit = () => {
        if (!selectedBatch) return Alert.alert("Erreur", "Veuillez sélectionner un lot.");
        if (!weights || weights.length === 0) return Alert.alert("Erreur", "Veuillez saisir au moins un poids d'échantillon.");

        const formattedDate = date.toISOString().split('T')[0];
        const payload = {
            date: formattedDate,
            weights: weights.map(w => ({ value: w.value }))
        };

        createMutation.mutate(payload as any, {
            onSuccess: () => {
                Alert.alert("Succès", "La session de pesée a été enregistrée.");
                setWeights([]);
                setSelectedBatch(null);
                setSelectedBuilding(null);
            },
            onError: (error: any) => {
                Alert.alert("Erreur", error?.response?.data?.message || "Une erreur est survenue lors de l'enregistrement.");
            }
        });
    };

    const resetSelection = (level: 'site' | 'building' | 'batch') => {
        if (level === 'site') {
            setSelectedSite(null);
            setSelectedBuilding(null);
            setSelectedBatch(null);
            setWeights([]);
        } else if (level === 'building') {
            setSelectedBuilding(null);
            setSelectedBatch(null);
            setWeights([]);
        } else if (level === 'batch') {
            setSelectedBatch(null);
            setWeights([]);
        }
    };

    if (isSitesLoading && sites.length === 0) {
        return (
            <View className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text className={`mt-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Chargement de vos fermes...</Text>
            </View>
        );
    }

    if (!isSitesLoading && sites.length === 0) {
        return (
            <SafeAreaView className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <Feather name="alert-circle" size={48} color={isDark ? '#9CA3AF' : '#6B7280'} />
                <Text className={`mt-4 text-lg font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Aucune ferme associée à ce compte.
                </Text>
            </SafeAreaView>
        );
    }

    // 🛡️ Sécurité sur la lecture des bâtiments et des lots
    const activeBuildings = selectedSite?.buildings?.filter(b => b?.is_active) || [];
    const activeBatches = selectedBuilding?.batches?.filter(b => b?.status === 'active') || [];

    return (
        <View className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`} style={{ paddingTop: insets.top }}>
            <View className={`px-6 pt-4 pb-6 flex-row justify-between items-center ${isDark ? 'bg-gray-800' : 'bg-white'} rounded-b-3xl shadow-sm z-10`}>
                <View className="flex-1">
                    <Text className={`text-sm font-medium ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>
                        Session de Pesée ⚖️
                    </Text>
                    <Text className={`text-2xl font-bold mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`} numberOfLines={1}>
                        Nouvelle saisie
                    </Text>
                </View>
                <TouchableOpacity onPress={() => router.push('/profile')} className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-full items-center justify-center border-2 border-orange-500 overflow-hidden">
                    {user?.avatar_url ? (
                        <Image source={{ uri: user.avatar_url }} className="w-full h-full rounded-full" />
                    ) : (
                        <Feather name="user" size={24} color={isDark ? '#D1D5DB' : '#4B5563'} />
                    )}
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
                className="flex-1"
            >
                <ScrollView
                    contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={PRIMARY_COLOR} />}
                >

                    {/* --- ETAPE 1 : SÉLECTION DE LA FERME --- */}
                    <View className="mb-6">
                        {!selectedSite ? (
                            <MotiView from={{ opacity: 0, translateY: 10 }} animate={{ opacity: 1, translateY: 0 }}>
                                <Text className={`text-lg font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>1. Sélectionnez une ferme</Text>
                                <View className="flex-col gap-y-3">
                                    {sites.map((site: Site) => (
                                        <TouchableOpacity
                                            key={`site-${site.id}`}
                                            onPress={() => setSelectedSite(site)}
                                            className={`flex-row items-center p-4 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                                        >
                                            <View className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 items-center justify-center mr-3">
                                                <Feather name="map" size={18} color="#3B82F6" />
                                            </View>
                                            <View className="flex-1">
                                                <Text className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{site.name}</Text>
                                                {site.address && <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{site.address}</Text>}
                                            </View>
                                            <Feather name="chevron-right" size={20} color={isDark ? '#6B7280' : '#9CA3AF'} />
                                        </TouchableOpacity>
                                    ))}

                                    {/* Pagination */}
                                    {hasNextPage && (
                                        <TouchableOpacity
                                            onPress={() => fetchNextPage()}
                                            disabled={isFetchingNextPage}
                                            className={`py-4 mt-2 rounded-xl border border-dashed items-center justify-center ${isDark ? 'border-gray-600 bg-gray-800/50' : 'border-gray-300 bg-gray-50'}`}
                                        >
                                            {isFetchingNextPage ? (
                                                <ActivityIndicator size="small" color={PRIMARY_COLOR} />
                                            ) : (
                                                <Text className={`font-medium ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                                                    Charger plus de fermes
                                                </Text>
                                            )}
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </MotiView>
                        ) : (
                            <View className={`flex-row justify-between items-center p-4 rounded-xl mb-4 border ${isDark ? 'bg-blue-900/20 border-blue-800' : 'bg-blue-50 border-blue-200'}`}>
                                <View>
                                    <Text className={`text-xs font-medium ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>Ferme sélectionnée</Text>
                                    <Text className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{selectedSite.name}</Text>
                                </View>
                                <TouchableOpacity onPress={() => resetSelection('site')} className="p-2 bg-white dark:bg-gray-800 rounded-full">
                                    <Feather name="edit-2" size={16} color={isDark ? '#D1D5DB' : '#4B5563'} />
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* --- ETAPE 2 : SÉLECTION DU BÂTIMENT --- */}
                        {selectedSite && !selectedBuilding && (
                            <MotiView from={{ opacity: 0, translateY: 10 }} animate={{ opacity: 1, translateY: 0 }}>
                                <Text className={`text-lg font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>2. Sélectionnez un bâtiment</Text>
                                {activeBuildings.length === 0 ? (
                                    <Text className={`italic ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Aucun bâtiment actif disponible.</Text>
                                ) : (
                                    <View className="flex-row flex-wrap justify-between">
                                        {activeBuildings.map((building: Building) => (
                                            <TouchableOpacity
                                                key={`build-${building.id}`}
                                                onPress={() => setSelectedBuilding(building)}
                                                className={`w-[48%] p-4 rounded-xl mb-3 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                                            >
                                                <Feather name="home" size={20} color={PRIMARY_COLOR} className="mb-2" />
                                                <Text className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{building.name}</Text>
                                                <Text className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                                    {building.batches?.length || 0} lot(s)
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </MotiView>
                        )}

                        {selectedBuilding && (
                            <View className={`flex-row justify-between items-center p-4 rounded-xl mb-4 border ${isDark ? 'bg-emerald-900/20 border-emerald-800' : 'bg-emerald-50 border-emerald-200'}`}>
                                <View>
                                    <Text className={`text-xs font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Bâtiment sélectionné</Text>
                                    <Text className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{selectedBuilding.name}</Text>
                                </View>
                                <TouchableOpacity onPress={() => resetSelection('building')} className="p-2 bg-white dark:bg-gray-800 rounded-full">
                                    <Feather name="edit-2" size={16} color={isDark ? '#D1D5DB' : '#4B5563'} />
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* --- ETAPE 3 : SÉLECTION DU LOT --- */}
                        {selectedBuilding && !selectedBatch && (
                            <MotiView from={{ opacity: 0, translateY: 10 }} animate={{ opacity: 1, translateY: 0 }}>
                                <Text className={`text-lg font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>3. Sélectionnez un lot / une bande</Text>
                                {activeBatches.length === 0 ? (
                                    <Text className={`italic ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Aucun lot rattaché à ce bâtiment.</Text>
                                ) : (
                                    <View className="flex-col gap-y-3">
                                        {activeBatches.map((batch: Batch) => (
                                            <TouchableOpacity
                                                key={`batch-${batch.id}`}
                                                onPress={() => setSelectedBatch(batch)}
                                                className={`flex-row justify-between items-center p-4 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                                            >
                                                <View className="flex-row items-center">
                                                    <View className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900/30 items-center justify-center mr-3">
                                                        <Feather name="layers" size={18} color="#EA580C" />
                                                    </View>
                                                    <View>
                                                        <Text className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Lot #{batch.id}</Text>
                                                        <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                                            Âge actuel : {calculateCurrentAge(batch.start_date, batch.age)} j • Qté: {batch.current_quantity} / {batch.initial_quantity}
                                                        </Text>
                                                    </View>
                                                </View>
                                                <Feather name="chevron-right" size={20} color={isDark ? '#6B7280' : '#9CA3AF'} />
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </MotiView>
                        )}

                        {selectedBatch && (
                            <View className={`flex-row justify-between items-center p-4 rounded-xl border ${isDark ? 'bg-orange-900/20 border-orange-800' : 'bg-orange-50 border-orange-200'}`}>
                                <View>
                                    <Text className={`text-xs font-medium ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>Lot sélectionné</Text>
                                    <Text className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>Lot #{selectedBatch.id}</Text>
                                </View>
                                <TouchableOpacity onPress={() => resetSelection('batch')} className="p-2 bg-white dark:bg-gray-800 rounded-full shadow-sm">
                                    <Feather name="edit-2" size={16} color={isDark ? '#D1D5DB' : '#4B5563'} />
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>

                    {/* --- FORMULAIRE DE PESÉE --- */}
                    {selectedBatch && (
                        <MotiView from={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'timing', duration: 300 }}>
                            <View className={`p-5 mb-4 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                                <Text className={`mb-1.5 ml-1 text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Date de la session</Text>
                                <TouchableOpacity
                                    onPress={() => setShowDatePicker(true)}
                                    className={`w-full h-14 border rounded-xl flex-row items-center px-4 mb-2 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}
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

                            <View className={`p-5 mb-4 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                                <View className="flex-row items-center justify-between mb-4">
                                    <Text className={`font-semibold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>Saisie rapide</Text>
                                </View>

                                <View className="flex-row items-start">
                                    <View className="flex-1 mr-3">
                                        <Input
                                            placeholder="Ex: 1540 (en grammes)"
                                            keyboardType="numeric"
                                            value={currentWeight}
                                            onChangeText={setCurrentWeight}
                                            onSubmitEditing={handleAddWeight}
                                            submitBehavior="blurAndSubmit"
                                            returnKeyType="done"
                                            className="mb-0"
                                        />
                                    </View>
                                    <TouchableOpacity
                                        onPress={handleAddWeight}
                                        className="h-14 px-5 rounded-xl items-center justify-center bg-orange-600"
                                    >
                                        <Feather name="plus" size={24} color="#FFF" />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View className={`p-5 mb-6 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                                <View className="flex-row flex-wrap justify-between mb-5 bg-orange-50 dark:bg-orange-900/20 p-4 rounded-xl gap-y-4">
                                    <View className="w-[48%] items-center">
                                        <Text className={`text-xs ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>Sujets pesés</Text>
                                        <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.count}</Text>
                                    </View>
                                    <View className="w-[48%] items-center">
                                        <Text className={`text-xs ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>Moyenne prov.</Text>
                                        <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.average} g</Text>
                                    </View>
                                    <View className={`w-full h-[1px] ${isDark ? 'bg-orange-900/50' : 'bg-orange-200/50'}`} />
                                    <View className="w-[48%] items-center">
                                        <Text className={`text-xs ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>Uniformité</Text>
                                        <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.uniformity}%</Text>
                                    </View>
                                    <View className="w-[48%] items-center">
                                        <Text className={`text-xs ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>CV</Text>
                                        <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.cv}%</Text>
                                    </View>
                                </View>

                                {weights.length === 0 ? (
                                    <Text className={`italic text-center py-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Aucun poids saisi pour le moment.</Text>
                                ) : (
                                    <View className="flex-row flex-wrap gap-2">
                                        {weights.map((w) => (
                                            <TouchableOpacity
                                                key={`weight-${w.id}`}
                                                onPress={() => removeWeight(w.id)}
                                                className={`flex-row items-center px-3 py-2 rounded-full border ${isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'}`}
                                            >
                                                <Text className={`font-medium mr-2 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>{w.value} g</Text>
                                                <View className="bg-red-100 dark:bg-red-900/30 rounded-full p-0.5">
                                                    <Feather name="x" size={12} color="#EF4444" />
                                                </View>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </View>
                        </MotiView>
                    )}
                </ScrollView>

                {selectedBatch && (
                    <MotiView
                        from={{ translateY: 50, opacity: 0 }}
                        animate={{ translateY: 0, opacity: 1 }}
                        className={`absolute bottom-0 w-full p-5 border-t ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}
                        style={{ paddingBottom: Math.max(insets.bottom, 20) }}
                    >
                        <Button
                            title="Enregistrer la session"
                            onPress={handleSubmit}
                            loading={createMutation.isPending}
                            disabled={createMutation.isPending || weights.length === 0}
                            className="bg-orange-600 m-0"
                        />
                    </MotiView>
                )}
            </KeyboardAvoidingView>
        </View>
    );
}