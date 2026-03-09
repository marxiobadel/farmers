import { formatDate } from "@/constants/utils";
import { useTheme } from "@/context/theme-context";
import { useBatch, useBatchRecords, useDeleteBatchRecord } from "@/hooks/api/use-batches";
import { DailyRecord } from "@/types";
import { Feather } from '@expo/vector-icons';
import { RelativePathString, router, useLocalSearchParams } from "expo-router";
import React, { useMemo } from "react";
import { ActivityIndicator, Alert, FlatList, Platform, Text, ToastAndroid, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ==========================================
// COMPOSANT UTILITAIRE : STATISTIQUE
// ==========================================
function RecordStat({ label, value, isDark }: { label: string, value: string | number, isDark: boolean }) {
    return (
        <View className="w-[48%] mb-4">
            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</Text>
            <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{value}</Text>
        </View>
    );
}

// ==========================================
// ÉCRAN PRINCIPAL : LISTE DES RELEVÉS PAGINÉE
// ==========================================
export default function BatchRecordsScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    const { data: batch } = useBatch(id);
    
    const { 
        data, 
        isLoading, 
        isError,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage
    } = useBatchRecords(id);

    // Initialisation de la mutation
    const deleteMutation = useDeleteBatchRecord(id);

    const records = useMemo(() => {
        if (!data) return [];
        return data.pages.flatMap(page => page.data);
    }, [data]);

    const loadMore = () => {
        if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }
    };

    // ==========================================
    // GESTIONNAIRE DE SUPPRESSION
    // ==========================================
    const handleDelete = (recordId: number) => {
        Alert.alert(
            "Supprimer le relevé",
            "Êtes-vous sûr de vouloir supprimer ce relevé ? Cette action est irréversible.",
            [
                { text: "Annuler", style: "cancel" },
                { 
                    text: "Supprimer", 
                    style: "destructive", 
                    onPress: () => {
                        deleteMutation.mutate(recordId, {
                            onSuccess: () => {
                                // Feedback visuel optionnel
                                if (Platform.OS === 'android') {
                                    ToastAndroid.show('Relevé supprimé avec succès', ToastAndroid.SHORT);
                                } else {
                                    Alert.alert("Succès", "Le relevé a été supprimé.");
                                }
                            },
                            onError: (error: any) => {
                                Alert.alert(
                                    "Erreur", 
                                    error?.response?.data?.message || "Une erreur est survenue lors de la suppression."
                                );
                            }
                        });
                    } 
                }
            ]
        );
    };

    const renderRecord = ({ item }: { item: DailyRecord }) => (
        <View className={`p-5 mb-4 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
            <View className="flex-row items-center justify-between mb-5 pb-4 border-b border-gray-100 dark:border-gray-700">
                <View className="flex-row items-center">
                    <View className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 items-center justify-center mr-3">
                        <Feather name="file-text" size={20} color="#3B82F6" />
                    </View>
                    <View>
                        <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {formatDate(item.date)}
                        </Text>
                        <Text className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Âge : {item.age_in_days} jours
                        </Text>
                    </View>
                </View>

                {/* BOUTONS D'ACTION (Éditer / Supprimer) */}
                <View className="flex-row items-center gap-x-4">
                    <TouchableOpacity 
                        onPress={() => router.push(`/batches/${id}/records/${item.id}/edit` as RelativePathString)}
                        className="p-1"
                    >
                        <Feather name="edit-2" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />
                    </TouchableOpacity>
                    <TouchableOpacity 
                        onPress={() => handleDelete(item.id)}
                        className="p-1"
                    >
                        <Feather name="trash-2" size={18} color="#EF4444" />
                    </TouchableOpacity>
                </View>
            </View>

            <View className="flex-row flex-wrap justify-between items-start">
                <RecordStat label="Aliment" value={`${item.feed_consumed} g`} isDark={isDark} />
                <RecordStat label="Eau" value={`${item.water_consumed} ml`} isDark={isDark} />
                <RecordStat label="Mortalité" value={item.mortality} isDark={isDark} />
                <RecordStat label="Sujets écartés" value={item.culling} isDark={isDark} />
            </View>

            {(item.morning_temperature || item.evening_temperature || item.humidity_percentage) ? (
                <View className={`mt-2 mb-4 p-3 rounded-xl flex-row justify-between ${isDark ? 'bg-gray-900/50' : 'bg-gray-50'}`}>
                    <View className="flex-row items-center">
                        <Feather name="thermometer" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} className="mr-1.5" />
                        <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {item.morning_temperature}°C / {item.evening_temperature}°C
                        </Text>
                    </View>
                    <View className="flex-row items-center">
                        <Feather name="cloud-rain" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} className="mr-1.5" />
                        <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {item.humidity_percentage}%
                        </Text>
                    </View>
                </View>
            ) : null}

            <View className="pt-3 border-t border-gray-100 dark:border-gray-700">
                {item.observations && (
                    <Text className={`text-sm italic mb-3 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        "{item.observations}"
                    </Text>
                )}
                <View className="flex-row items-center">
                    <Feather name="user" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} className="mr-2" />
                    <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Enregistré par <Text className={`font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{item.user?.fullname || 'Utilisateur inconnu'}</Text>
                    </Text>
                </View>
            </View>
        </View>
    );

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            {/* Header AVEC BOUTON D'AJOUT */}
            <View className={`px-5 py-4 flex-row items-center justify-between border-b ${isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-white'}`}>
                <View className="flex-row items-center flex-1">
                    <TouchableOpacity onPress={() => router.back()} className="mr-4 p-2 -ml-2">
                        <Feather name="arrow-left" size={24} color={isDark ? '#FFF' : '#111827'} />
                    </TouchableOpacity>
                    <View>
                        <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Historique des relevés</Text>
                        {batch && (
                            <Text className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                Lot #{batch.id} • {batch.building?.name}
                            </Text>
                        )}
                    </View>
                </View>
                
                {/* Bouton Créer */}
                <TouchableOpacity 
                    onPress={() => router.push(`/batches/${id}/records/create` as RelativePathString)}
                    className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/40 items-center justify-center ml-2"
                >
                    <Feather name="plus" size={20} color={isDark ? '#34D399' : '#059669'} />
                </TouchableOpacity>
            </View>

            {/* List */}
            {isLoading ? (
                <View className="flex-1 justify-center items-center">
                    <ActivityIndicator size="large" color="#3B82F6" />
                </View>
            ) : isError ? (
                <View className="flex-1 justify-center items-center px-6">
                    <Feather name="alert-circle" size={40} color="#EF4444" className="mb-4" />
                    <Text className={`text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>Erreur lors du chargement des relevés.</Text>
                </View>
            ) : (
                <FlatList
                    data={records}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderRecord}
                    contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
                    showsVerticalScrollIndicator={false}
                    onEndReached={loadMore}
                    onEndReachedThreshold={0.5} 
                    ListFooterComponent={
                        isFetchingNextPage ? (
                            <View className="py-4 items-center">
                                <ActivityIndicator size="small" color="#3B82F6" />
                            </View>
                        ) : null
                    }
                    ListEmptyComponent={
                        <View className="flex-1 items-center justify-center mt-10">
                            <View className={`p-6 rounded-2xl items-center border w-full ${isDark ? 'border-gray-800 bg-gray-800/50' : 'border-gray-100 bg-white'}`}>
                                <Feather name="file-text" size={40} color={isDark ? '#4B5563' : '#9CA3AF'} className="mb-4" />
                                <Text className={`text-center font-medium text-base mb-1 ${isDark ? 'text-white' : 'text-gray-800'}`}>
                                    Aucun relevé disponible
                                </Text>
                                <Text className={`text-center text-sm mb-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    Les relevés quotidiens de ce lot apparaîtront ici une fois enregistrés.
                                </Text>
                                <TouchableOpacity 
                                    onPress={() => router.push(`/batches/${id}/records/create` as RelativePathString)}
                                    className="bg-emerald-600 px-5 py-3 rounded-xl flex-row items-center"
                                >
                                    <Feather name="plus" size={18} color="#FFF" className="mr-2" />
                                    <Text className="text-white font-medium">Ajouter le premier relevé</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}