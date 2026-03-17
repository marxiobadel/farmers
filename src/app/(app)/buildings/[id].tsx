import Button from "@/components/core/button";
import Input from "@/components/core/input";
import axiosInstance from "@/config/axios-config";
import { calculateCurrentAge, formatDate, formatDateForDisplay } from "@/constants/utils";
import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { useBuildingBreeds, useCurrentSite } from "@/hooks/api/use-site";
import { Batch } from "@/types";
import { Feather } from '@expo/vector-icons';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RelativePathString, Stack, router, useLocalSearchParams } from "expo-router";
import { MotiView } from "moti";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, Switch, Text, TouchableOpacity, TouchableWithoutFeedback, View } from "react-native";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function BuildingDetailsScreen() {
    const { id } = useLocalSearchParams();
    const { user } = useSession();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';
    const insets = useSafeAreaInsets();
    const queryClient = useQueryClient();

    // --- HOOKS DE DONNÉES (React Query) ---
    const { data: currentSite, isLoading: isSiteLoading } = useCurrentSite();

    const building = useMemo(() => {
        if (!currentSite?.buildings || !id) return null;
        return currentSite.buildings.find(b => b.id.toString() === id.toString());
    }, [currentSite, id]);

    // Utilisation du nouveau hook personnalisé pour les races
    const { data: breeds = [] } = useBuildingBreeds(building?.id);

    // --- ÉTATS POUR LA MODALE DE BANDE ---
    const [isBatchModalVisible, setIsBatchModalVisible] = useState(false);
    const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
    const [showBreedDropdown, setShowBreedDropdown] = useState(false);
    const [isDatePickerVisible, setDatePickerVisibility] = useState(false);

    // --- NOUVEAU : ÉTATS POUR LA MODALE D'ACTION RAPIDE ---
    const [isBatchSelectorVisible, setIsBatchSelectorVisible] = useState(false);
    const [selectedAction, setSelectedAction] = useState<'records' | 'weighings' | null>(null);

    const batchFormDataInitialState = {
        initial_quantity: '',
        breed_id: breeds.length > 0 ? breeds[0].id : 1,
        start_date: new Date().toISOString().split('T')[0],
        status: 'active',
        age: '0'
    };

    const [batchFormData, setBatchFormData] = useState(batchFormDataInitialState);

    // --- GESTION DES DATES ---
    const showDatePicker = () => setDatePickerVisibility(true);
    const hideDatePicker = () => setDatePickerVisibility(false);

    const handleConfirmDate = (date: Date) => {
        const offset = date.getTimezoneOffset();
        const localDate = new Date(date.getTime() - (offset * 60 * 1000));
        const formattedDate = localDate.toISOString().split('T')[0];

        setBatchFormData(prev => ({ ...prev, start_date: formattedDate }));
        hideDatePicker();
    };

    // --- MUTATIONS REACT QUERY ---
    const createBatch = useMutation({
        mutationFn: async (payload: any) => {
            const { data } = await axiosInstance.post('batches', payload);
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['site'] }); 
            queryClient.invalidateQueries({ queryKey: ['site-buildings'] });
            setIsBatchModalVisible(false);
        },
        onError: (error: any) => {
            Alert.alert("Erreur", error?.response?.data?.message || "Impossible d'enregistrer la bande.");
        }
    });

    const updateBatch = useMutation({
        mutationFn: async ({ batchId, payload }: { batchId: number, payload: any }) => {
            const { data } = await axiosInstance.put(`batches/${batchId}`, payload);
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['site', user?.id] });
            queryClient.invalidateQueries({ queryKey: ['site-buildings', user?.site?.id] });
            setIsBatchModalVisible(false);
        },
        onError: (error: any) => {
            Alert.alert("Erreur", error?.response?.data?.message || "Impossible d'enregistrer la bande.");
        }
    });

    const deleteBatch = useMutation({
        mutationFn: async (batchId: number) => {
            const { data } = await axiosInstance.delete(`batches/${batchId}`);
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['site', user?.id] });
            queryClient.invalidateQueries({ queryKey: ['site-buildings', user?.site?.id] });
        },
        onError: () => {
            Alert.alert("Erreur", "Impossible de supprimer cette bande.");
        }
    });

    // --- ACTIONS SUR LES BANDES ---
    const openAddBatchModal = () => {
        setEditingBatch(null);
        setBatchFormData({
            ...batchFormDataInitialState,
            breed_id: breeds.length > 0 ? breeds[0].id : 0
        });
        setIsBatchModalVisible(true);
    };

    const openEditBatchModal = (batch: Batch) => {
        setEditingBatch(batch);
        setBatchFormData({
            initial_quantity: batch.initial_quantity.toString(),
            breed_id: batch.breed?.id || (breeds.length > 0 ? breeds[0].id : 0),
            start_date: batch.start_date ? batch.start_date.split('T')[0] : new Date().toISOString().split('T')[0],
            status: batch.status || 'active',
            age: batch.age?.toString() || '0'
        });
        setIsBatchModalVisible(true);
    };

    const handleSaveBatch = () => {
        if (!batchFormData.initial_quantity || !batchFormData.start_date) {
            Alert.alert("Erreur", "Veuillez remplir la quantité et la date de démarrage.");
            return;
        }

        const payload = {
            site_id: currentSite?.id,
            building_id: building?.id,
            breed_id: batchFormData.breed_id,
            initial_quantity: parseInt(batchFormData.initial_quantity, 10),
            start_date: batchFormData.start_date,
            status: batchFormData.status,
            age: parseInt(batchFormData.age, 10) || 0
        };

        if (editingBatch) {
            updateBatch.mutate({ batchId: editingBatch.id, payload });
        } else {
            createBatch.mutate(payload);
        }
    };

    const confirmDeleteBatch = (batch: Batch) => {
        Alert.alert(
            "Supprimer la bande",
            `Êtes-vous sûr de vouloir supprimer la bande #${batch.id} ? Cette action supprimera tous les rapports et pesées associés.`,
            [
                { text: "Annuler", style: "cancel" },
                { text: "Oui, supprimer", style: "destructive", onPress: () => deleteBatch.mutate(batch.id) }
            ]
        );
    };

    // --- NOUVEAU : GESTION DES ACTIONS RAPIDES ---
    const activeBatches = useMemo(() => {
        return building?.batches ? building.batches.filter(b => b.status === 'active') : [];
    }, [building]);

    const handleQuickAction = (action: 'records' | 'weighings') => {
        if (activeBatches.length === 0) {
            Alert.alert("Aucune bande active", "Vous devez avoir au moins une bande en cours dans ce bâtiment pour effectuer cette action.");
            return;
        }

        if (activeBatches.length === 1) {
            // Navigation directe s'il n'y a qu'une seule bande active
            navigateToQuickAction(action, activeBatches[0].id);
        } else {
            // Affichage de la modale de sélection s'il y en a plusieurs
            setSelectedAction(action);
            setIsBatchSelectorVisible(true);
        }
    };

    const navigateToQuickAction = (action: 'records' | 'weighings', batchId: number) => {
        setIsBatchSelectorVisible(false);
        if (action === 'records') {
            router.push(`/batches/${batchId}/records/create` as RelativePathString);
        } else if (action === 'weighings') {
            router.push(`/batches/${batchId}/weighings/create` as RelativePathString);
        }
    };

    // --- GESTION DES ERREURS ET CHARGEMENT ---
    if (isSiteLoading && !building) {
        return (
            <View className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <ActivityIndicator size="large" color="#10B981" />
            </View>
        );
    }

    if (!building) {
        return (
            <View className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`} style={{ paddingTop: insets.top }}>
                <Stack.Screen options={{ headerShown: false }} />
                <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Bâtiment introuvable</Text>
                <TouchableOpacity onPress={() => router.back()} className="mt-8 px-6 py-3 bg-emerald-600 rounded-xl">
                    <Text className="text-white font-bold">Retour</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const occupancyRatio = building.capacity > 0 ? (building.current_quantity / building.capacity) * 100 : 0;
    const sortedBatches = building.batches ? [...building.batches].sort((a, b) => b.id - a.id) : [];

    return (
        <View 
            className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}
            style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
        >
            {/* HEADER PROFESSIONNEL */}
            <View className="px-6 pt-6 pb-4">
                <View className="flex-row justify-between items-center">
                    <View className="flex-row items-center flex-1">
                        <TouchableOpacity 
                            onPress={() => router.back()} 
                            className={`mr-4 w-10 h-10 rounded-full items-center justify-center border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}
                        >
                            <Feather name="arrow-left" size={20} color={isDark ? '#F9FAFB' : '#111827'} />
                        </TouchableOpacity>
                        
                        <View className="flex-1">
                            <Text className={`text-2xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} numberOfLines={1}>
                                {building.name}
                            </Text>
                        </View>
                    </View>

                    <TouchableOpacity className={`w-10 h-10 rounded-full items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`}>
                        <Feather name="more-vertical" size={18} color={isDark ? '#D1D5DB' : '#4B5563'} />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
                {/* CARTE STATUT DU BÂTIMENT */}
                <MotiView
                    from={{ opacity: 0, translateY: 20 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 400 }}
                    className={`mx-6 mt-4 p-5 rounded-3xl border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}
                >
                    <View className="flex-row justify-between items-start mb-6">
                        <View className={`p-3 rounded-2xl ${isDark ? 'bg-emerald-900/30' : 'bg-emerald-50'}`}>
                            <Feather name="home" size={24} color={isDark ? '#34D399' : '#059669'} />
                        </View>
                        <View className={`px-3 py-1.5 rounded-lg ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                            <Text className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Type: {building.type}</Text>
                        </View>
                    </View>

                    <View className="flex-row items-end justify-between mb-2">
                        <View>
                            <Text className={`text-sm mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Sujets actuels</Text>
                            <View className="flex-row items-baseline">
                                <Text className={`text-3xl font-extrabold ${isDark ? 'text-white' : 'text-gray-900'}`}>{building.current_quantity}</Text>
                                <Text className={`text-sm ml-1 font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>/ {building.capacity}</Text>
                            </View>
                        </View>
                        <Text className={`text-xl font-bold ${occupancyRatio > 90 ? 'text-red-500' : occupancyRatio > 70 ? 'text-amber-500' : 'text-emerald-500'}`}>
                            {occupancyRatio.toFixed(1)}%
                        </Text>
                    </View>

                    <View className="w-full h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mt-2">
                        <View className={`h-full rounded-full ${occupancyRatio > 90 ? 'bg-red-500' : occupancyRatio > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(occupancyRatio, 100)}%` }} />
                    </View>
                </MotiView>

                {/* NOUVEAU : ACTIONS RAPIDES IMPLÉMENTÉES */}
                <MotiView from={{ opacity: 0, translateY: 20 }} animate={{ opacity: 1, translateY: 0 }} transition={{ delay: 100, type: 'timing', duration: 400 }} className="flex-row px-6 mt-6 justify-between">
                    <ActionBtn icon="plus-circle" label="Nouv. Bande" color="bg-blue-500" onPress={openAddBatchModal} />
                    {/* Eau / Alim et Mortalité vont sur le même écran de relevé quotidien (DailyRecord) */}
                    <ActionBtn icon="droplet" label="Eau / Alim." color="bg-amber-500" onPress={() => handleQuickAction('records')} />
                    <ActionBtn icon="activity" label="Mortalité" color="bg-red-500" onPress={() => handleQuickAction('records')} />
                    <ActionBtn icon="bar-chart-2" label="Pesée" color="bg-purple-500" onPress={() => handleQuickAction('weighings')} />
                </MotiView>

                {/* LISTE DES BANDES */}
                <View className="px-6 mt-10 mb-4 flex-row justify-between items-center">
                    <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Bandes associées ({sortedBatches.length})</Text>
                </View>

                <View className="px-6">
                    {sortedBatches.length > 0 ? (
                        sortedBatches.map((batch, index) => (
                            <BatchRowCard
                                key={batch.id}
                                batch={batch}
                                index={index}
                                isDark={isDark}
                                onEdit={() => openEditBatchModal(batch)}
                                onDelete={() => confirmDeleteBatch(batch)}
                            />
                        ))
                    ) : (
                        <View className="items-center justify-center py-10 border border-dashed rounded-2xl border-gray-300 dark:border-gray-700">
                            <Feather name="inbox" size={40} color={isDark ? '#4B5563' : '#D1D5DB'} />
                            <Text className={`mt-4 text-center font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Aucune bande dans ce bâtiment.</Text>
                            <TouchableOpacity onPress={openAddBatchModal} className="mt-4 px-4 py-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                                <Text className="text-emerald-700 dark:text-emerald-400 font-bold text-sm">Ajouter une bande</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </ScrollView>

            {/* --- NOUVEAU : MODALE DE SÉLECTION DE BANDE POUR ACTION RAPIDE --- */}
            <Modal visible={isBatchSelectorVisible} animationType="fade" transparent={true} onRequestClose={() => setIsBatchSelectorVisible(false)} statusBarTranslucent={true}>
                <TouchableWithoutFeedback onPress={() => setIsBatchSelectorVisible(false)}>
                    <View className="absolute inset-0" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} />
                </TouchableWithoutFeedback>

                <View className="flex-1 justify-end" pointerEvents="box-none">
                    <MotiView
                        from={{ translateY: 300 }} animate={{ translateY: 0 }} transition={{ type: 'spring', damping: 26, stiffness: 300, mass: 0.5 }}
                        className={`w-full rounded-t-3xl shadow-2xl border-t ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}
                        style={{ paddingBottom: Math.max(insets.bottom, 24) }}
                    >
                        <View className="items-center pt-3 pb-2">
                            <View className={`w-12 h-1.5 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} />
                        </View>

                        <View className="px-6 pt-2 pb-4">
                            <View className="flex-row justify-between items-center mb-6">
                                <Text className={`text-xl font-extrabold ${isDark ? 'text-white' : 'text-gray-900'}`}>Sélectionner une bande</Text>
                                <TouchableOpacity onPress={() => setIsBatchSelectorVisible(false)} className={`p-2 rounded-full ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                                    <Feather name="x" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                </TouchableOpacity>
                            </View>

                            <Text className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                Pour quelle bande souhaitez-vous ajouter {selectedAction === 'weighings' ? 'une pesée' : 'un relevé'} ?
                            </Text>

                            <ScrollView className="max-h-[50vh]" showsVerticalScrollIndicator={false}>
                                {activeBatches.map((batch) => (
                                    <TouchableOpacity
                                        key={batch.id}
                                        onPress={() => selectedAction && navigateToQuickAction(selectedAction, batch.id)}
                                        className={`p-4 mb-3 rounded-xl border flex-row items-center justify-between ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}
                                    >
                                        <View>
                                            <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Bande #{batch.id}</Text>
                                            <Text className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                                {batch.breed?.name || 'Race'} • Quantité : {batch.current_quantity ?? batch.initial_quantity}
                                            </Text>
                                        </View>
                                        <Feather name="chevron-right" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    </MotiView>
                </View>
            </Modal>


            {/* MODALE AJOUT/MODIFICATION BANDE */}
            <Modal visible={isBatchModalVisible} animationType="fade" transparent={true} onRequestClose={() => setIsBatchModalVisible(false)} statusBarTranslucent={true}>
                <TouchableWithoutFeedback onPress={() => setIsBatchModalVisible(false)}>
                    <View className="absolute inset-0" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} />
                </TouchableWithoutFeedback>

                <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1 justify-end" pointerEvents="box-none">
                    <MotiView
                        from={{ translateY: 500 }} animate={{ translateY: 0 }} transition={{ type: 'spring', damping: 26, stiffness: 300, mass: 0.5 }}
                        className={`w-full rounded-t-3xl shadow-2xl border-t ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}
                        style={{ paddingBottom: Math.max(insets.bottom, 24) }}
                    >
                        <View className="items-center pt-3 pb-2"><View className={`w-12 h-1.5 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} /></View>

                        <View className="px-6 pt-2 pb-4">
                            <View className="flex-row justify-between items-center mb-6">
                                <Text className={`text-2xl font-extrabold ${isDark ? 'text-white' : 'text-gray-900'}`}>{editingBatch ? 'Modifier la Bande' : 'Nouvelle Bande'}</Text>
                                <TouchableOpacity onPress={() => setIsBatchModalVisible(false)} className={`p-2 rounded-full ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                                    <Feather name="x" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView showsVerticalScrollIndicator={false} className="max-h-[65vh]" contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">

                                {/* RACE (SELECT) DYNAMIQUE */}
                                <View style={{ zIndex: 100 }} className="mb-4 relative">
                                    <Text className={`text-sm font-bold mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Race de l'animal</Text>
                                    <TouchableOpacity
                                        activeOpacity={0.7} onPress={() => setShowBreedDropdown(!showBreedDropdown)}
                                        className={`w-full h-14 border rounded-xl px-4 flex-row items-center justify-between ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'} ${showBreedDropdown ? 'border-emerald-600' : ''}`}
                                    >
                                        <Text className={`text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                            {breeds.find((b: any) => b.id === batchFormData.breed_id)?.name || "Sélectionner..."}
                                        </Text>
                                        <Feather name={showBreedDropdown ? "chevron-up" : "chevron-down"} size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                    </TouchableOpacity>

                                    {showBreedDropdown && (
                                        <MotiView
                                            from={{ opacity: 0, translateY: -10 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 150 }}
                                            className={`absolute top-[84px] left-0 right-0 rounded-xl border overflow-hidden shadow-xl ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}
                                            style={{ elevation: 10, zIndex: 999 }}
                                        >
                                            {breeds.map((breed: any, index: number) => (
                                                <TouchableOpacity
                                                    key={breed.id}
                                                    onPress={() => { setBatchFormData(prev => ({ ...prev, breed_id: breed.id })); setShowBreedDropdown(false); }}
                                                    className={`px-4 py-4 flex-row items-center justify-between ${index !== breeds.length - 1 ? (isDark ? 'border-b border-gray-700' : 'border-b border-gray-50') : ''} ${batchFormData.breed_id === breed.id ? (isDark ? 'bg-emerald-900/20' : 'bg-emerald-50/50') : ''}`}
                                                >
                                                    <Text className={`text-base ${batchFormData.breed_id === breed.id ? 'text-emerald-600 font-bold dark:text-emerald-400' : (isDark ? 'text-gray-200' : 'text-gray-700')}`}>
                                                        {breed.name}
                                                    </Text>
                                                    {batchFormData.breed_id === breed.id && <Feather name="check" size={18} color={isDark ? '#34D399' : '#059669'} />}
                                                </TouchableOpacity>
                                            ))}

                                            {breeds.length === 0 && (
                                                <View className="px-4 py-4 items-center">
                                                    <Text className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Aucune race trouvée pour ce bâtiment.</Text>
                                                </View>
                                            )}
                                        </MotiView>
                                    )}
                                </View>
                                
                                {/* QUANTITÉ ET DATE */}
                                <View style={{ zIndex: 1 }}>
                                    <Text className={`text-sm font-bold mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Quantité initiale</Text>
                                    <Input placeholder="Ex: 1000" keyboardType="numeric" value={batchFormData.initial_quantity} onChangeText={(text) => setBatchFormData(prev => ({ ...prev, initial_quantity: text }))} />

                                    <Text className={`text-sm font-bold mb-2 ml-1 mt-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Âge à l'arrivée (en jours)</Text>
                                    <Input
                                        placeholder="Ex: 1 (pour des poussins)"
                                        keyboardType="numeric"
                                        value={batchFormData.age}
                                        onChangeText={(text) => setBatchFormData(prev => ({ ...prev, age: text }))}
                                    />

                                    {/* CHAMP DATE (SÉLECTEUR NATIF) */}
                                    <View style={{ zIndex: 1 }} className="mt-2 mb-4">
                                        <Text className={`text-sm font-bold mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Date de démarrage</Text>

                                        <TouchableOpacity
                                            activeOpacity={0.7}
                                            onPress={showDatePicker}
                                            className={`w-full h-14 border rounded-xl px-4 flex-row items-center justify-between ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}
                                        >
                                            <Text className={`text-base ${batchFormData.start_date ? (isDark ? 'text-white' : 'text-gray-900') : (isDark ? 'text-gray-400' : 'text-gray-400')}`}>
                                                {formatDateForDisplay(batchFormData.start_date)}
                                            </Text>
                                            <Feather name="calendar" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                        </TouchableOpacity>

                                        <DateTimePickerModal
                                            isVisible={isDatePickerVisible}
                                            mode="date"
                                            onConfirm={handleConfirmDate}
                                            onCancel={hideDatePicker}
                                            date={batchFormData.start_date ? new Date(batchFormData.start_date) : new Date()}
                                            confirmTextIOS="Confirmer"
                                            cancelTextIOS="Annuler"
                                            isDarkModeEnabled={isDark}
                                            textColor={isDark ? "white" : "black"}
                                        />
                                    </View>

                                    {/* STATUT SWITCH */}
                                    <View className={`mt-4 mb-2 p-4 rounded-xl border flex-row items-center justify-between ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                                        <View className="flex-1 mr-4">
                                            <Text className={`text-base font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Statut de la bande</Text>
                                            <Text className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                                {batchFormData.status === 'active' ? 'En cours (Élevage actif)' : 'Inactive (Clôturée / Vendue)'}
                                            </Text>
                                        </View>
                                        <Switch
                                            value={batchFormData.status === 'active'}
                                            onValueChange={(val) => setBatchFormData(prev => ({ ...prev, status: val ? 'active' : 'inactive' }))}
                                            trackColor={{ false: isDark ? '#4B5563' : '#D1D5DB', true: '#3B82F6' }}
                                            thumbColor={Platform.OS === 'ios' ? '#FFFFFF' : (batchFormData.status === 'active' ? '#2563EB' : '#F9FAFB')}
                                        />
                                    </View>

                                    <View className="mt-6">
                                        <Button 
                                            title={editingBatch ? "Enregistrer" : "Créer la bande"} 
                                            onPress={handleSaveBatch} 
                                            loading={createBatch.isPending || updateBatch.isPending} 
                                        />
                                    </View>
                                </View>
                            </ScrollView>
                        </View>
                    </MotiView>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

// --- SOUS COMPOSANTS ---

function ActionBtn({ icon, label, color, onPress }: any) {
    return (
        <TouchableOpacity onPress={onPress} className="items-center w-[22%]">
            <View className={`w-14 h-14 rounded-2xl items-center justify-center mb-2 shadow-sm ${color}`}>
                <Feather name={icon} size={22} color="#FFFFFF" />
            </View>
            <Text className="text-[10px] text-center font-medium text-gray-600 dark:text-gray-400" numberOfLines={1}>{label}</Text>
        </TouchableOpacity>
    );
}

function BatchRowCard({ batch, index, isDark, onEdit, onDelete }: { batch: Batch, index: number, isDark: boolean, onEdit: () => void, onDelete: () => void }) {
    const currentAge = calculateCurrentAge(batch.start_date, batch.age);

    return (
        <MotiView from={{ opacity: 0, translateX: -20 }} animate={{ opacity: 1, translateX: 0 }} transition={{ delay: index * 50, type: 'spring', damping: 20 }}>
            <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push(`/batches/${batch.id}` as RelativePathString)} 
                className={`p-4 mb-3 rounded-2xl border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}
            >
                <View className="flex-row items-start justify-between">
                    <View className="flex-row items-center flex-1">
                        <View className={`w-12 h-12 rounded-xl items-center justify-center mr-4 ${batch.status === 'active' ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-gray-100 dark:bg-gray-700'}`}>
                            <Feather name="layers" size={20} color={batch.status === 'active' ? '#3B82F6' : (isDark ? '#9CA3AF' : '#6B7280')} />
                        </View>
                        <View className="flex-1">
                            <View className="flex-row items-center mb-1">
                                <Text className={`text-base font-bold mr-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Bande #{batch.id}</Text>
                                <View className={`px-2 py-0.5 rounded-full ${batch.status === 'active' ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-gray-200 dark:bg-gray-700'}`}>
                                    <Text className={`text-[9px] font-bold uppercase ${batch.status === 'active' ? 'text-blue-700 dark:text-blue-400' : 'text-gray-500'}`}>
                                        {batch.status}
                                    </Text>
                                </View>
                            </View>
                            <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                {batch.breed?.name || 'Race définie'} • Âge actuel : {currentAge || 0} jours
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row items-center space-x-2">
                        <TouchableOpacity onPress={onEdit} className={`w-8 h-8 rounded-full items-center justify-center mr-2 ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                            <Feather name="edit-2" size={14} color={isDark ? '#D1D5DB' : '#4B5563'} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={onDelete} className={`w-8 h-8 rounded-full items-center justify-center ${isDark ? 'bg-red-900/30' : 'bg-red-50'}`}>
                            <Feather name="trash-2" size={14} color="#EF4444" />
                        </TouchableOpacity>
                    </View>
                </View>

                <View className="flex-row mt-3 pt-3 border-t items-center justify-between border-gray-100 dark:border-gray-700">
                    <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Date: {batch.start_date ? formatDate(batch.start_date) : 'N/A'}</Text>
                    <View className="flex-row items-center">
                        <Text className={`text-sm font-bold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>{batch.current_quantity ?? batch.initial_quantity}</Text>
                        <Text className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}> / {batch.initial_quantity} vivants</Text>
                    </View>
                </View>
            </TouchableOpacity>
        </MotiView>
    );
}