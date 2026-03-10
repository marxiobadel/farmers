import Button from "@/components/core/button";
import Input from "@/components/core/input";
import axiosInstance from "@/config/axios-config";
import { FARMING_TYPES, PRIMARY_COLOR } from "@/constants/utils";
import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { useSiteBuildings } from "@/hooks/api/use-site";
import { Building } from "@/types";
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from "@tanstack/react-query";
import { RelativePathString, router } from "expo-router";
import { MotiView } from "moti";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Modal, Platform, RefreshControl, ScrollView, Switch, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function BuildingsScreen() {
    const { user } = useSession();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();
    const queryClient = useQueryClient();

    // --- HOOK PAGINÉ ---
    const { 
        data, 
        isLoading: isInitialLoading, 
        isFetchingNextPage, 
        hasNextPage, 
        fetchNextPage, 
        refetch, 
        isRefetching 
    } = useSiteBuildings();

    // Aplatir les pages en un seul tableau
    const buildings = useMemo(() => {
        return data?.pages.flatMap(page => page.data) || [];
    }, [data]);

    // --- ÉTATS LOCAUX ---
    const [searchQuery, setSearchQuery] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    // États de la Modal (Formulaire)
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingBuilding, setEditingBuilding] = useState<Building | null>(null);
    const [formData, setFormData] = useState({ name: '', type: '', capacity: '', is_active: true });
    const [showTypeDropdown, setShowTypeDropdown] = useState(false);

    // --- LOGIQUE DE RECHERCHE LOCALE ---
    const filteredBuildings = useMemo(() => {
        const sortedBuildings = [...buildings].sort((a, b) => b.id - a.id);
        if (!searchQuery) return sortedBuildings;
        return sortedBuildings.filter(b => 
            b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            b.type.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [buildings, searchQuery]);

    // --- INFINITE SCROLL ---
    const loadMore = () => {
        if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }
    };

    // --- ACTIONS MODAL ---
    const openAddModal = () => {
        setEditingBuilding(null);
        setFormData({ name: '', type: '', capacity: '', is_active: true });
        setIsModalVisible(true);
    };

    const openEditModal = (building: Building) => {
        setEditingBuilding(building);
        setFormData({
            name: building.name,
            type: building.type,
            capacity: building.capacity.toString(),
            is_active: building.is_active
        });
        setIsModalVisible(true);
    };

    // --- CRUD API ---
    const handleSave = async () => {
        if (!formData.name || !formData.type || !formData.capacity) {
            Alert.alert("Erreur", "Veuillez remplir tous les champs.");
            return;
        }

        setIsSaving(true);
        try {
            const payload = {
                site_id: user?.site?.id,
                name: formData.name,
                type: formData.type,
                capacity: parseInt(formData.capacity, 10),
                is_active: formData.is_active
            };

            if (editingBuilding) {
                await axiosInstance.put(`buildings/${editingBuilding.id}`, payload);
            } else {
                await axiosInstance.post('buildings', payload);
            }

            // Invalider le cache pour forcer React Query à recharger la liste à jour
            await queryClient.invalidateQueries({ queryKey: ['site', user?.id] });
            await queryClient.invalidateQueries({ queryKey: ['site-buildings', user?.site?.id] });
            
            setIsModalVisible(false);
        } catch (error: any) {
            console.error("Erreur API :", error?.response?.data || error.message);
            Alert.alert("Erreur", "Impossible d'enregistrer le bâtiment.");
        } finally {
            setIsSaving(false);
        }
    };

    const confirmDelete = (building: Building) => {
        Alert.alert(
            "Supprimer le bâtiment",
            `Êtes-vous sûr de vouloir supprimer "${building.name}" ? Cette action est irréversible et supprimera toutes les bandes associées.`,
            [
                { text: "Annuler", style: "cancel" },
                { text: "Oui, supprimer", style: "destructive", onPress: () => handleDelete(building) }
            ]
        );
    };

    const handleDelete = async (building: Building) => {
        try {
            await axiosInstance.delete(`buildings/${building.id}`);
            // Rafraîchir la liste via React Query
            await queryClient.invalidateQueries({ queryKey: ['site', user?.id] });
            await queryClient.invalidateQueries({ queryKey: ['site-buildings', user?.site?.id] });
        } catch (error) {
            Alert.alert("Erreur", "Impossible de supprimer ce bâtiment.");
        }
    };

    // --- RENDU D'UN BÂTIMENT ---
    const renderBuildingCard = ({ item, index }: { item: Building, index: number }) => {
        const occupancyRatio = item.capacity > 0 ? (item.current_quantity / item.capacity) * 100 : 0;

        return (
            <MotiView
                from={{ opacity: 0, translateY: 20 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ delay: Math.min(index * 50, 300), type: 'timing', duration: 300 }}
            >
                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => router.push(`/buildings/${item.id}` as RelativePathString)}
                    className={`p-4 rounded-2xl mb-4 border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}
                >
                    <View className="flex-row items-start justify-between mb-3">
                        <View className="flex-1">
                            <View className="flex-row items-center mb-1">
                                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`} numberOfLines={1}>
                                    {item.name}
                                </Text>
                                <View className={`ml-3 px-2 py-0.5 rounded-md ${item.is_active ? 'bg-blue-100 dark:bg-blue-900/40' : 'bg-gray-100 dark:bg-gray-700'}`}>
                                    <Text className={`text-[10px] font-bold uppercase tracking-wider ${item.is_active ? 'text-blue-700 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>
                                        {item.type}
                                    </Text>
                                </View>
                            </View>

                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                Occupation : <Text className={`font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>{item.current_quantity} / {item.capacity}</Text>
                            </Text>
                        </View>

                        <View className="flex-row items-center ml-2 space-x-2">
                            <TouchableOpacity
                                onPress={() => openEditModal(item)}
                                className={`w-8 h-8 rounded-full items-center justify-center mr-2 ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}
                            >
                                <Feather name="edit-2" size={14} color={isDark ? '#D1D5DB' : '#4B5563'} />
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => confirmDelete(item)}
                                className={`w-8 h-8 rounded-full items-center justify-center ${isDark ? 'bg-red-900/30' : 'bg-red-50'}`}
                            >
                                <Feather name="trash-2" size={14} color="#EF4444" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View className="w-full h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mt-1">
                        <View
                            className={`h-full rounded-full ${occupancyRatio > 90 ? 'bg-red-500' : occupancyRatio > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                            style={{ width: `${Math.min(occupancyRatio, 100)}%` }}
                        />
                    </View>
                </TouchableOpacity>
            </MotiView>
        );
    };

    const renderFooter = () => {
        if (!isFetchingNextPage) return <View className="h-6" />;
        return (
            <View className="py-4 items-center justify-center">
                <ActivityIndicator size="small" color={PRIMARY_COLOR} />
            </View>
        );
    };

    // --- SKELETON LOADER (Initial) ---
    if (isInitialLoading) {
        return (
            <SafeAreaView edges={["top"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <View className="px-6 pt-6 pb-4">
                    <View className={`h-8 w-48 rounded-md mb-2 ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`} />
                    <View className={`h-4 w-64 rounded-md ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`} />
                </View>
                <View className="px-6 mt-4">
                    {[1, 2, 3, 4].map(i => (
                        <MotiView 
                            key={i}
                            from={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ loop: true, type: 'timing', duration: 800 }}
                            className={`mb-4 p-5 rounded-2xl h-28 ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`}
                        />
                    ))}
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView edges={["top", 'bottom']} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            {/* HEADER */}
            <View className="px-6 pt-6 pb-4">
                <View className="flex-row justify-between items-center">
                    <View className="flex-row items-center">
                        <TouchableOpacity
                            onPress={() => router.back()}
                            className={`mr-4 w-10 h-10 rounded-full items-center justify-center border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}
                        >
                            <Feather name="arrow-left" size={20} color={isDark ? '#F9FAFB' : '#111827'} />
                        </TouchableOpacity>
                        <View>
                            <Text className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                Bâtiments
                            </Text>
                        </View>
                    </View>

                    <TouchableOpacity className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/40 rounded-full items-center justify-center">
                        <Feather name="sliders" size={18} color={isDark ? '#34D399' : '#059669'} />
                    </TouchableOpacity>
                </View>

                <Text className={`text-sm mt-2 ml-[56px] font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Gérez vos infrastructures d'élevages
                </Text>
            </View>

            {/* BARRE DE RECHERCHE */}
            <View className="px-6 py-4">
                <View className={`flex-row items-center h-12 px-4 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <Feather name="search" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                    <TextInput
                        className={`flex-1 ml-3 text-base ${isDark ? 'text-white' : 'text-gray-900'}`}
                        placeholder="Rechercher un bâtiment..."
                        placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchQuery("")}>
                            <Feather name="x-circle" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* LISTE PAGINÉE */}
            <FlatList
                data={filteredBuildings}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderBuildingCard}
                contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
                showsVerticalScrollIndicator={false}
                
                // Pagination
                onEndReached={loadMore}
                onEndReachedThreshold={0.3}
                ListFooterComponent={renderFooter}

                // Pull to refresh
                refreshControl={
                    <RefreshControl 
                        refreshing={isRefetching && !isFetchingNextPage} 
                        onRefresh={refetch} 
                        tintColor={PRIMARY_COLOR} 
                    />
                }

                ListEmptyComponent={() => (
                    <View className="items-center justify-center py-20">
                        <Feather name="home" size={48} color={isDark ? '#4B5563' : '#D1D5DB'} />
                        <Text className={`mt-4 text-lg font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {searchQuery ? "Aucun bâtiment trouvé pour cette recherche." : "Vous n'avez aucun bâtiment."}
                        </Text>
                    </View>
                )}
            />

            {/* FAB */}
            <MotiView
                from={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', damping: 15, delay: 300 }}
                className="absolute right-6 z-50"
                style={{ bottom: Math.max(insets.bottom + 16, 24) }}
            >
                <TouchableOpacity
                    onPress={openAddModal}
                    className="w-14 h-14 bg-emerald-600 rounded-full items-center justify-center shadow-lg"
                    style={{ shadowColor: '#059669', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 5 }}
                >
                    <Feather name="plus" size={28} color="#FFFFFF" />
                </TouchableOpacity>
            </MotiView>

            {/* MODAL */}
            <Modal
                visible={isModalVisible}
                animationType="fade"
                transparent={true}
                onRequestClose={() => setIsModalVisible(false)}
                statusBarTranslucent={true}
            >
                <TouchableWithoutFeedback onPress={() => setIsModalVisible(false)}>
                    <View className="absolute inset-0" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} />
                </TouchableWithoutFeedback>

                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    className="flex-1 justify-end"
                    pointerEvents="box-none"
                >
                    <MotiView
                        from={{ translateY: 500 }}
                        animate={{ translateY: 0 }}
                        transition={{ type: 'spring', damping: 26, stiffness: 300, mass: 0.5 }}
                        className={`w-full rounded-t-3xl shadow-2xl border-t ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}
                        style={{ paddingBottom: Math.max(insets.bottom, 24) }}
                    >
                        <View className="items-center pt-3 pb-2">
                            <View className={`w-12 h-1.5 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} />
                        </View>

                        <View className="px-6 pt-2 pb-4">
                            <View className="flex-row justify-between items-center mb-6">
                                <Text className={`text-2xl font-extrabold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    {editingBuilding ? 'Modifier Bâtiment' : 'Nouveau Bâtiment'}
                                </Text>
                                <TouchableOpacity
                                    onPress={() => setIsModalVisible(false)}
                                    className={`p-2 rounded-full ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}
                                >
                                    <Feather name="x" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                className="max-h-[65vh]"
                                contentContainerStyle={{ paddingBottom: 24 }}
                                keyboardShouldPersistTaps="handled"
                            >
                                <View style={{ zIndex: 1 }}>
                                    <Text className={`text-sm font-bold mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Nom du bâtiment</Text>
                                    <Input
                                        placeholder="Ex: Poussinière A"
                                        value={formData.name}
                                        onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
                                    />
                                </View>

                                <View style={{ zIndex: 100 }} className="mb-4 relative">
                                    <Text className={`text-sm font-bold mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Type d'élevage</Text>
                                    <TouchableOpacity
                                        activeOpacity={0.7}
                                        onPress={() => setShowTypeDropdown(!showTypeDropdown)}
                                        className={`w-full h-14 border rounded-xl px-4 flex-row items-center justify-between
                                            ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}
                                            ${showTypeDropdown ? 'border-emerald-600' : ''}
                                        `}
                                    >
                                        <Text className={`text-base ${formData.type ? (isDark ? 'text-white' : 'text-gray-900') : (isDark ? 'text-gray-400' : 'text-gray-400')}`}>
                                            {formData.type
                                                ? FARMING_TYPES.find(t => t.value === formData.type)?.label
                                                : "Sélectionner un type..."}
                                        </Text>
                                        <Feather
                                            name={showTypeDropdown ? "chevron-up" : "chevron-down"}
                                            size={20}
                                            color={isDark ? '#9CA3AF' : '#6B7280'}
                                        />
                                    </TouchableOpacity>

                                    {showTypeDropdown && (
                                        <MotiView
                                            from={{ opacity: 0, translateY: -10 }}
                                            animate={{ opacity: 1, translateY: 0 }}
                                            transition={{ type: 'timing', duration: 150 }}
                                            className={`absolute top-[84px] left-0 right-0 rounded-xl border overflow-hidden shadow-xl
                                                ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}
                                            `}
                                            style={{ elevation: 10, zIndex: 999 }}
                                        >
                                            {FARMING_TYPES.map((type, index) => (
                                                <TouchableOpacity
                                                    key={type.value}
                                                    onPress={() => {
                                                        setFormData(prev => ({ ...prev, type: type.value }));
                                                        setShowTypeDropdown(false);
                                                    }}
                                                    className={`px-4 py-4 flex-row items-center justify-between
                                                        ${index !== FARMING_TYPES.length - 1 ? (isDark ? 'border-b border-gray-700' : 'border-b border-gray-50') : ''}
                                                        ${formData.type === type.value ? (isDark ? 'bg-emerald-900/20' : 'bg-emerald-50/50') : ''}
                                                    `}
                                                >
                                                    <Text className={`text-base ${formData.type === type.value ? 'text-emerald-600 font-bold dark:text-emerald-400' : (isDark ? 'text-gray-200' : 'text-gray-700')}`}>
                                                        {type.label}
                                                    </Text>
                                                    {formData.type === type.value && (
                                                        <Feather name="check" size={18} color={isDark ? '#34D399' : '#059669'} />
                                                    )}
                                                </TouchableOpacity>
                                            ))}
                                        </MotiView>
                                    )}
                                </View>

                                <View style={{ zIndex: 1 }}>
                                    <Text className={`text-sm font-bold mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Capacité maximale</Text>
                                    <Input
                                        placeholder="Ex: 5000"
                                        keyboardType="numeric"
                                        value={formData.capacity}
                                        onChangeText={(text) => setFormData(prev => ({ ...prev, capacity: text }))}
                                    />
                                </View>

                                <View style={{ zIndex: 1 }} className={`mt-2 mb-2 p-4 rounded-xl border flex-row items-center justify-between ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                                    <View className="flex-1 mr-4">
                                        <Text className={`text-base font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                            Bâtiment actif
                                        </Text>
                                        <Text className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                            {formData.is_active
                                                ? 'Opérationnel (Peut recevoir des bandes)'
                                                : 'Inactif (Fermeture ou maintenance)'}
                                        </Text>
                                    </View>
                                    <Switch
                                        value={formData.is_active}
                                        onValueChange={(val) => setFormData(prev => ({ ...prev, is_active: val }))}
                                        trackColor={{ false: isDark ? '#4B5563' : '#D1D5DB', true: '#34D399' }}
                                        thumbColor={Platform.OS === 'ios' ? '#FFFFFF' : (formData.is_active ? '#059669' : '#F9FAFB')}
                                    />
                                </View>

                                <View style={{ zIndex: 1, marginTop: 8 }}>
                                    <Button
                                        title={editingBuilding ? "Enregistrer les modifications" : "Créer le bâtiment"}
                                        onPress={handleSave}
                                        loading={isSaving}
                                    />
                                </View>
                            </ScrollView>
                        </View>
                    </MotiView>
                </KeyboardAvoidingView>
            </Modal>
        </SafeAreaView>
    );
}