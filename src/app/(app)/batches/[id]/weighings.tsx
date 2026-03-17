import { formatDate } from "@/constants/utils";
import { useTheme } from "@/context/theme-context";
import { useBatch, useBatchWeighings, useDeleteBatchWeighing } from "@/hooks/api/use-batches";
import { WeighingSession } from "@/types";
import { Feather } from '@expo/vector-icons';
import { RelativePathString, router, useLocalSearchParams } from "expo-router";
import React, { useMemo } from "react";
import { ActivityIndicator, Alert, FlatList, Platform, Text, ToastAndroid, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ==========================================
// COMPOSANT UTILITAIRE : STATISTIQUE
// ==========================================
function WeighingStat({ label, value, isDark }: { label: string, value: string | number, isDark: boolean }) {
    return (
        <View className="w-[48%] mb-4">
            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</Text>
            <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{value}</Text>
        </View>
    );
}

// ==========================================
// ÉCRAN PRINCIPAL : LISTE DES PESÉES
// ==========================================
export default function BatchWeighingsScreen() {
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
    } = useBatchWeighings(id);

    const deleteMutation = useDeleteBatchWeighing(id);

    const weighings = useMemo(() => {
        if (!data) return [];
        return data.pages.flatMap(page => page.data);
    }, [data]);

    const loadMore = () => {
        if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }
    };

    const handleDelete = (weighingId: number) => {
        Alert.alert(
            "Supprimer la pesée",
            "Êtes-vous sûr de vouloir supprimer cette pesée ? Cette action est irréversible.",
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Supprimer",
                    style: "destructive",
                    onPress: () => {
                        deleteMutation.mutate(weighingId, {
                            onSuccess: () => {
                                if (Platform.OS === 'android') {
                                    ToastAndroid.show('Pesée supprimée avec succès', ToastAndroid.SHORT);
                                } else {
                                    Alert.alert("Succès", "La pesée a été supprimée.");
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

    const renderWeighing = ({ item }: { item: WeighingSession }) => (
        <View className={`p-5 mb-4 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
            <View className="flex-row items-center justify-between mb-5 pb-4 border-b border-gray-100 dark:border-gray-700">
                <View className="flex-row items-center">
                    <View className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900/30 items-center justify-center mr-3">
                        <Feather name="anchor" size={20} color="#F97316" />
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

                {/* BOUTONS D'ACTION */}
                <View className="flex-row items-center gap-x-4">
                    <TouchableOpacity
                        onPress={() => router.push(`/batches/${id}/weighings/${item.id}/edit` as RelativePathString)}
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

            {/* GRILLE DES STATISTIQUES */}
            <View className="flex-row flex-wrap justify-between items-start">
                {/* Poids et Taille de l'échantillon */}
                <WeighingStat label="Poids moyen" value={`${item.average_weight} g`} isDark={isDark} />
                <WeighingStat label="Sujets pesés" value={item.sample_size} isDark={isDark} />

                {/* Objectifs et Écarts */}
                <WeighingStat label="Poids cible" value={item.target_weight_ref ? `${item.target_weight_ref} g` : '---'} isDark={isDark} />
                <WeighingStat
                    label="Écart (Gap)"
                    // Ajoute un '+' si le gap est positif pour plus de clarté
                    value={item.gap ? `${item.gap > 0 ? '+' : ''}${item.gap} g` : '---'}
                    isDark={isDark}
                />

                {/* Qualité de la pesée */}
                <WeighingStat label="Uniformité" value={`${item.uniformity_score}%`} isDark={isDark} />
                <WeighingStat 
                    label={item.feed_conversion_ratio ? "CV / IC" : "CV"}
                    value={item.feed_conversion_ratio ? `${item.cv}% / ${item.feed_conversion_ratio}` : `${item.cv}%`} 
                    isDark={isDark} 
                />
            </View>

            {/* Pied de la carte : Utilisateur */}
            <View className="pt-3 border-t border-gray-100 dark:border-gray-700 mt-2 flex-row items-center justify-between gap-x-2">
                {/* Ajout de flex-1 ici pour limiter la largeur */}
                <View className="flex-row items-center flex-1">
                    <Feather name="user" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} className="mr-2" />

                    {/* Ajout de flex-1 et numberOfLines={1} pour tronquer proprement avec "..." */}
                    <Text
                        className={`text-xs flex-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                    >
                        Enregistré par <Text className={`font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{item.user?.fullname || 'Utilisateur inconnu'}</Text>
                    </Text>
                </View>

                {/* Optionnel: Afficher l'écart type en petit dans un coin (il gardera toujours sa taille minimale) */}
                <Text className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    Écart-type: {item.standard_deviation}
                </Text>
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
                        <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Historique des pesées</Text>
                        {batch && (
                            <Text className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                Lot #{batch.id} • {batch.building?.name}
                            </Text>
                        )}
                    </View>
                </View>

                <TouchableOpacity
                    onPress={() => router.push(`/batches/${id}/weighings/create` as RelativePathString)}
                    className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900/40 items-center justify-center ml-2"
                >
                    <Feather name="plus" size={20} color={isDark ? '#FB923C' : '#EA580C'} />
                </TouchableOpacity>
            </View>

            {/* List */}
            {isLoading ? (
                <View className="flex-1 justify-center items-center">
                    <ActivityIndicator size="large" color="#F97316" />
                </View>
            ) : isError ? (
                <View className="flex-1 justify-center items-center px-6">
                    <Feather name="alert-circle" size={40} color="#EF4444" className="mb-4" />
                    <Text className={`text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>Erreur lors du chargement des pesées.</Text>
                </View>
            ) : (
                <FlatList
                    data={weighings}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderWeighing}
                    contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
                    showsVerticalScrollIndicator={false}
                    onEndReached={loadMore}
                    onEndReachedThreshold={0.5}
                    ListFooterComponent={
                        isFetchingNextPage ? (
                            <View className="py-4 items-center">
                                <ActivityIndicator size="small" color="#F97316" />
                            </View>
                        ) : null
                    }
                    ListEmptyComponent={
                        <View className="flex-1 items-center justify-center mt-10">
                            <View className={`p-6 rounded-2xl items-center border w-full ${isDark ? 'border-gray-800 bg-gray-800/50' : 'border-gray-100 bg-white'}`}>
                                <Feather name="anchor" size={40} color={isDark ? '#4B5563' : '#9CA3AF'} className="mb-4" />
                                <Text className={`text-center font-medium text-base mb-1 ${isDark ? 'text-white' : 'text-gray-800'}`}>
                                    Aucune pesée disponible
                                </Text>
                                <Text className={`text-center text-sm mb-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    Les pesées de contrôle de ce lot apparaîtront ici.
                                </Text>
                                <TouchableOpacity
                                    onPress={() => router.push(`/batches/${id}/weighings/create` as RelativePathString)}
                                    className="bg-orange-600 px-5 py-3 rounded-xl flex-row items-center"
                                >
                                    <Feather name="plus" size={18} color="#FFF" className="mr-2" />
                                    <Text className="text-white font-medium">Ajouter la première pesée</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}