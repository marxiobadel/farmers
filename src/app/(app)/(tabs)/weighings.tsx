// src/app/(app)/weighings/index.tsx
import { PRIMARY_COLOR } from "@/constants/utils";
import { useTheme } from "@/context/theme-context";
import { useDeleteWeighing, useSites, useWeighings } from "@/hooks/api/use-site";
import { Batch, Building, Site, WeighingSession } from "@/types";
import { Feather } from '@expo/vector-icons';
import { router } from "expo-router";
import { MotiView } from "moti";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Modal, RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function WeighingsListScreen() {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();

    // --- 1. ÉTATS DES FILTRES ---
    const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);
    
    const { data: sitesData, isLoading: isSitesLoading } = useSites();
    
    const [selectedSiteId, setSelectedSiteId] = useState<number | string | null>(null);
    const [selectedBuildingId, setSelectedBuildingId] = useState<number | string | null>(null);
    const [selectedBatchId, setSelectedBatchId] = useState<number | string | null>(null);

    // Extraction sécurisée des fermes
    const safeSites = useMemo(() => {
        if (!sitesData) return [];
        if ((sitesData as any).pages && Array.isArray((sitesData as any).pages)) {
            const flattened = (sitesData as any).pages.flatMap((page: any) => {
                if (!page) return [];
                if (Array.isArray(page)) return page;
                if (page.data && Array.isArray(page.data)) return page.data;
                return [];
            });
            return Array.isArray(flattened) ? flattened : [];
        }
        if (Array.isArray(sitesData)) return sitesData;
        if ((sitesData as any).data && Array.isArray((sitesData as any).data)) return (sitesData as any).data;
        return [];
    }, [sitesData]);

    // Déduction des sélections en cascade
    const selectedSite = safeSites.find((s: Site) => s.id === selectedSiteId);
    const availableBuildings = Array.isArray(selectedSite?.buildings) ? selectedSite.buildings : [];
    
    const selectedBuilding = availableBuildings.find((b: Building) => b.id === selectedBuildingId);
    const availableBatches = Array.isArray(selectedBuilding?.batches) ? selectedBuilding.batches : [];
    
    const selectedBatch = availableBatches.find((b: Batch) => b.id === selectedBatchId);

    // Fonctions de sélection (avec cascade)
    const handleSelectSite = (id: string | number) => {
        if (selectedSiteId === id) return; // Ne rien faire si déjà sélectionné
        setSelectedSiteId(id);
        setSelectedBuildingId(null);
        setSelectedBatchId(null);
    };

    const handleSelectBuilding = (id: string | number) => {
        if (selectedBuildingId === id) return;
        setSelectedBuildingId(id);
        setSelectedBatchId(null);
    };

    const handleSelectBatch = (id: string | number) => {
        setSelectedBatchId(id);
    };

    const clearAllFilters = () => {
        setSelectedSiteId(null);
        setSelectedBuildingId(null);
        setSelectedBatchId(null);
    };

    // --- 2. GESTION DES DONNÉES (PESÉES) ---
    const { 
        data: weighingsData, 
        isLoading: isWeighingsLoading, 
        refetch, 
        isRefetching,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage
    } = useWeighings({
        site_id: selectedSiteId,
        building_id: selectedBuildingId,
        batch_id: selectedBatchId
    });

    const safeWeighings = useMemo(() => {
        if (!weighingsData) return [];
        if ((weighingsData as any).pages && Array.isArray((weighingsData as any).pages)) {
            const flattened = (weighingsData as any).pages.flatMap((page: any) => {
                if (!page) return [];
                if (Array.isArray(page)) return page;
                if (page.data && Array.isArray(page.data)) return page.data;
                return [];
            });
            return Array.isArray(flattened) ? flattened : [];
        }
        if (Array.isArray(weighingsData)) return weighingsData;
        if ((weighingsData as any).data && Array.isArray((weighingsData as any).data)) return (weighingsData as any).data;
        return [];
    }, [weighingsData]);
    
    // --- 3. SUPPRESSION ---
    const deleteMutation = useDeleteWeighing();

    const confirmDelete = (weighingId: string | number) => {
        Alert.alert(
            "Supprimer la pesée",
            "Êtes-vous sûr de vouloir supprimer cet enregistrement ? Cette action est irréversible.",
            [
                { text: "Annuler", style: "cancel" },
                { 
                    text: "Supprimer", 
                    style: "destructive",
                    onPress: () => deleteMutation.mutate(weighingId, {
                        onSuccess: () => Alert.alert("Succès", "Pesée supprimée avec succès."),
                        onError: () => Alert.alert("Erreur", "Impossible de supprimer la pesée.")
                    })
                }
            ] 
        ); 
    };

    // --- COMPOSANT : ITEM DE LISTE ---
    const renderWeighingItem = ({ item }: { item: WeighingSession }) => (
        <View className={`p-4 mb-4 rounded-3xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
            <View className="flex-row justify-between items-center mb-4">
                <View className="flex-row items-center">
                    <View className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900/30 items-center justify-center mr-3">
                        <Feather name="layers" size={18} color="#EA580C" />
                    </View>
                    <View>
                        <Text className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Lot #{item.batch.id || '-'}
                        </Text>
                        <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {item.date ? new Date(item.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Date inconnue'}
                        </Text>
                    </View>
                </View>
                
                <TouchableOpacity 
                    onPress={() => confirmDelete(item.id)} 
                    disabled={deleteMutation.isPending}
                    className="p-2.5 bg-red-50 dark:bg-red-900/20 rounded-full"
                >
                    <Feather name="trash-2" size={18} color="#EF4444" />
                </TouchableOpacity>
            </View>

            <View className="flex-row flex-wrap justify-between bg-gray-50 dark:bg-gray-900/50 p-4 rounded-2xl gap-y-3">
                <View className="w-[48%]">
                    <Text className={`text-xs uppercase tracking-wider font-semibold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Moyenne</Text>
                    <Text className={`text-base font-bold mt-1 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                        {item.average_weight ? `${Number(item.average_weight).toFixed(2)} g` : '-'}
                    </Text>
                </View>
                <View className="w-[48%]">
                    <Text className={`text-xs uppercase tracking-wider font-semibold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Échantillon</Text>
                    <Text className={`text-base font-bold mt-1 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                        {item.sample_size || '-'} sujets
                    </Text>
                </View>
                <View className={`w-full h-[1px] ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
                <View className="w-[48%]">
                    <Text className={`text-xs uppercase tracking-wider font-semibold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Uniformité</Text>
                    <Text className={`text-base font-bold mt-1 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                        {item.uniformity_score ? `${item.uniformity_score}%` : '-'}
                    </Text>
                </View>
                <View className="w-[48%]">
                    <Text className={`text-xs uppercase tracking-wider font-semibold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>CV</Text>
                    <Text className={`text-base font-bold mt-1 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                        {item.cv ? `${item.cv}%` : '-'}
                    </Text>
                </View>
            </View>
        </View>
    );

    return (
        <SafeAreaView className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`} edges={['top']}>
            {/* HEADER PROFESSIONNEL */}
            <View className={`px-4 pt-4 pb-2 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <View className="flex-row items-center justify-between mb-2">
                    <View>
                        <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Pesées
                        </Text>
                        <Text className={`text-sm mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {safeWeighings.length} enregistrement(s)
                        </Text>
                    </View>
                    
                    <View className="flex-row gap-x-3">
                        <TouchableOpacity 
                            onPress={() => setIsFilterModalVisible(true)} 
                            className={`flex-row items-center px-4 py-2.5 rounded-full border ${selectedSiteId ? (isDark ? 'bg-orange-900/30 border-orange-500' : 'bg-orange-50 border-orange-500') : (isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm')}`}
                        >
                            <Feather name="filter" size={16} color={selectedSiteId ? '#EA580C' : (isDark ? '#D1D5DB' : '#4B5563')} />
                            <Text className={`ml-2 font-medium ${selectedSiteId ? 'text-orange-600' : (isDark ? 'text-gray-300' : 'text-gray-700')}`}>
                                Filtres
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity onPress={() => router.push('/')} className="w-11 h-11 bg-orange-600 rounded-full items-center justify-center shadow-sm">
                            <Feather name="plus" size={20} color="#FFFFFF" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* BADGES DES FILTRES ACTIFS (Rendus sous forme de Tags) */}
                {(selectedSiteId || selectedBuildingId || selectedBatchId) && (
                    <View className="flex-row flex-wrap gap-2 mt-3 mb-2">
                        {selectedSite && (
                            <TouchableOpacity onPress={() => clearAllFilters()} className={`flex-row items-center px-3 py-1.5 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-white border border-gray-200'}`}>
                                <Text className={`text-xs mr-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Ferme: <Text className="font-bold">{selectedSite.name}</Text></Text>
                                <Feather name="x" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} />
                            </TouchableOpacity>
                        )}
                        {selectedBuilding && (
                            <TouchableOpacity onPress={() => { setSelectedBuildingId(null); setSelectedBatchId(null); }} className={`flex-row items-center px-3 py-1.5 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-white border border-gray-200'}`}>
                                <Text className={`text-xs mr-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Bâtiment: <Text className="font-bold">{selectedBuilding.name}</Text></Text>
                                <Feather name="x" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} />
                            </TouchableOpacity>
                        )}
                        {selectedBatch && (
                            <TouchableOpacity onPress={() => setSelectedBatchId(null)} className={`flex-row items-center px-3 py-1.5 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-white border border-gray-200'}`}>
                                <Text className={`text-xs mr-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Lot: <Text className="font-bold">#{selectedBatch.id}</Text></Text>
                                <Feather name="x" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} />
                            </TouchableOpacity>
                        )}
                    </View>
                )}
            </View>

            {/* LISTE DES PESÉES AVEC INFINITE SCROLL */}
            <FlatList
                data={safeWeighings}
                keyExtractor={(item, index) => item.id ? String(item.id) : String(index)}
                renderItem={renderWeighingItem}
                contentContainerStyle={{ padding: 24, paddingBottom: Math.max(insets.bottom, 100) }}
                refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={PRIMARY_COLOR} />}
                showsVerticalScrollIndicator={false}
                
                onEndReached={() => {
                    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
                }}
                onEndReachedThreshold={0.5}
                
                ListFooterComponent={
                    isFetchingNextPage ? (
                        <View className="py-6 items-center justify-center">
                            <ActivityIndicator size="small" color={PRIMARY_COLOR} />
                            <Text className={`mt-2 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Chargement...</Text>
                        </View>
                    ) : null
                }
                
                ListEmptyComponent={
                    <View className="items-center justify-center py-32">
                        {isWeighingsLoading ? (
                            <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                        ) : (
                            <>
                                <View className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full items-center justify-center mb-4">
                                    <Feather name="inbox" size={32} color={isDark ? '#4B5563' : '#9CA3AF'} />
                                </View>
                                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Aucune pesée</Text>
                                <Text className={`mt-2 text-center max-w-[80%] ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    Modifiez vos filtres ou ajoutez une nouvelle session de pesée.
                                </Text>
                            </>
                        )}
                    </View>
                }
            />

            {/* MODAL DE FILTRES (BOTTOM SHEET) */}
            <Modal
                visible={isFilterModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setIsFilterModalVisible(false)}
            >
                <View className="flex-1 justify-end" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    {/* Zone cliquable pour fermer la modal en cliquant à l'extérieur */}
                    <TouchableOpacity 
                        className="absolute inset-0" 
                        activeOpacity={1} 
                        onPress={() => setIsFilterModalVisible(false)} 
                    />

                    {/* Contenu de la Bottom Sheet */}
                    <View className={`rounded-t-3xl ${isDark ? 'bg-gray-900' : 'bg-white'} max-h-[85%]`}>
                        {/* Header Modal */}
                        <View className={`flex-row justify-between items-center p-6 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                            <TouchableOpacity onPress={() => { clearAllFilters(); setIsFilterModalVisible(false); }}>
                                <Text className={`text-base ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Effacer tout</Text>
                            </TouchableOpacity>
                            <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Filtrer par</Text>
                            <TouchableOpacity onPress={() => setIsFilterModalVisible(false)} className="bg-gray-100 dark:bg-gray-800 p-2 rounded-full">
                                <Feather name="x" size={20} color={isDark ? '#D1D5DB' : '#111827'} />
                            </TouchableOpacity>
                        </View>

                        {/* Listes des filtres */}
                        <ScrollView className="p-6" contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
                            
                            {/* ÉTAPE 1 : FERMES */}
                            <Text className={`text-sm font-bold uppercase tracking-wider mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                1. Sélectionner une ferme
                            </Text>
                            {isSitesLoading ? <ActivityIndicator color={PRIMARY_COLOR} className="my-4" /> : safeSites.map((site: Site) => (
                                <TouchableOpacity 
                                    key={`modal-site-${site.id}`}
                                    onPress={() => handleSelectSite(site.id)}
                                    className={`flex-row justify-between items-center p-4 mb-3 rounded-2xl border ${selectedSiteId === site.id ? (isDark ? 'bg-orange-900/20 border-orange-500' : 'bg-orange-50 border-orange-500') : (isDark ? 'bg-gray-800 border-gray-800' : 'bg-gray-50 border-gray-100')}`}
                                >
                                    <View className="flex-row items-center">
                                        <Feather name="map" size={20} color={selectedSiteId === site.id ? '#EA580C' : (isDark ? '#9CA3AF' : '#6B7280')} />
                                        <Text className={`ml-3 text-base font-medium ${selectedSiteId === site.id ? (isDark ? 'text-orange-400' : 'text-orange-700') : (isDark ? 'text-gray-300' : 'text-gray-700')}`}>
                                            {site.name}
                                        </Text>
                                    </View>
                                    {selectedSiteId === site.id && <Feather name="check-circle" size={20} color="#EA580C" />}
                                </TouchableOpacity>
                            ))}

                            {/* ÉTAPE 2 : BÂTIMENTS (Animé via Moti si une ferme est choisie) */}
                            {selectedSiteId && (
                                <MotiView from={{ opacity: 0, translateY: 10 }} animate={{ opacity: 1, translateY: 0 }} className="mt-6">
                                    <Text className={`text-sm font-bold uppercase tracking-wider mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                        2. Sélectionner un bâtiment
                                    </Text>
                                    {availableBuildings.length === 0 ? (
                                        <Text className={`italic ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Aucun bâtiment disponible.</Text>
                                    ) : availableBuildings.map((building: Building) => (
                                        <TouchableOpacity 
                                            key={`modal-build-${building.id}`}
                                            onPress={() => handleSelectBuilding(building.id)}
                                            className={`flex-row justify-between items-center p-4 mb-3 rounded-2xl border ${selectedBuildingId === building.id ? (isDark ? 'bg-emerald-900/20 border-emerald-500' : 'bg-emerald-50 border-emerald-500') : (isDark ? 'bg-gray-800 border-gray-800' : 'bg-gray-50 border-gray-100')}`}
                                        >
                                            <View className="flex-row items-center">
                                                <Feather name="home" size={20} color={selectedBuildingId === building.id ? '#10B981' : (isDark ? '#9CA3AF' : '#6B7280')} />
                                                <Text className={`ml-3 text-base font-medium ${selectedBuildingId === building.id ? (isDark ? 'text-emerald-400' : 'text-emerald-700') : (isDark ? 'text-gray-300' : 'text-gray-700')}`}>
                                                    {building.name}
                                                </Text>
                                            </View>
                                            {selectedBuildingId === building.id && <Feather name="check-circle" size={20} color="#10B981" />}
                                        </TouchableOpacity>
                                    ))}
                                </MotiView>
                            )}

                            {/* ÉTAPE 3 : LOTS (Animé via Moti si un bâtiment est choisi) */}
                            {selectedBuildingId && (
                                <MotiView from={{ opacity: 0, translateY: 10 }} animate={{ opacity: 1, translateY: 0 }} className="mt-6">
                                    <Text className={`text-sm font-bold uppercase tracking-wider mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                        3. Sélectionner un lot
                                    </Text>
                                    {availableBatches.length === 0 ? (
                                        <Text className={`italic ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Aucun lot disponible.</Text>
                                    ) : availableBatches.map((batch: Batch) => (
                                        <TouchableOpacity 
                                            key={`modal-batch-${batch.id}`}
                                            onPress={() => handleSelectBatch(batch.id)}
                                            className={`flex-row justify-between items-center p-4 mb-3 rounded-2xl border ${selectedBatchId === batch.id ? (isDark ? 'bg-blue-900/20 border-blue-500' : 'bg-blue-50 border-blue-500') : (isDark ? 'bg-gray-800 border-gray-800' : 'bg-gray-50 border-gray-100')}`}
                                        >
                                            <View className="flex-row items-center">
                                                <Feather name="layers" size={20} color={selectedBatchId === batch.id ? '#3B82F6' : (isDark ? '#9CA3AF' : '#6B7280')} />
                                                <Text className={`ml-3 text-base font-medium ${selectedBatchId === batch.id ? (isDark ? 'text-blue-400' : 'text-blue-700') : (isDark ? 'text-gray-300' : 'text-gray-700')}`}>
                                                    Lot #{batch.id}
                                                </Text>
                                            </View>
                                            {selectedBatchId === batch.id && <Feather name="check-circle" size={20} color="#3B82F6" />}
                                        </TouchableOpacity>
                                    ))}
                                </MotiView>
                            )}
                            
                            {/* Bouton Voir les résultats */}
                            {(selectedSiteId || selectedBuildingId || selectedBatchId) && (
                                <TouchableOpacity 
                                    onPress={() => setIsFilterModalVisible(false)}
                                    className="mt-4 p-4 rounded-2xl bg-gray-900 dark:bg-white items-center"
                                >
                                    <Text className={`font-bold text-base ${isDark ? 'text-gray-900' : 'text-white'}`}>
                                        Appliquer les filtres
                                    </Text>
                                </TouchableOpacity>
                            )}

                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}