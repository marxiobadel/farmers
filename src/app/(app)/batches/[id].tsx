import Button from "@/components/core/button";
import { calculateCurrentAge, formatDate } from "@/constants/utils";
import { useTheme } from "@/context/theme-context";
import { useBatch } from "@/hooks/api/use-batches";
import { Batch } from "@/types";
import { Feather } from '@expo/vector-icons';
import { RelativePathString, router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TabBar, TabView } from 'react-native-tab-view';

// ==========================================
// COMPOSANT UTILITAIRE PARTAGÉ
// ==========================================
function DetailStat({ label, value, isDark }: { label: string, value: string | number, isDark: boolean }) {
    return (
        <View className="w-[48%] mb-4">
            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</Text>
            <Text className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{value}</Text>
        </View>
    );
}

// ==========================================
// 1. ONGLET : RELEVÉS QUOTIDIENS (Dernier Relevé)
// ==========================================
const RecordsRoute = ({ batch, isDark }: { batch: Batch | undefined, isDark: boolean }) => {
    // Récupération et tri pour obtenir le relevé le plus récent
    const dailyRecords = batch && batch.dailyRecords.length > 0
        ? [...batch.dailyRecords].reverse() : [];

    const latestRecord = dailyRecords.length > 0
        ? [...dailyRecords].sort((a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        )[0] : null;

    if (!latestRecord) {
        return (
            <View className="flex-1 p-6 items-center justify-start bg-transparent">
                <View className="p-6 mt-2 rounded-2xl items-center border border-gray-100 bg-white dark:border-gray-800 dark:bg-gray-800/50 w-full">
                    <Feather name="file-text" size={32} color="#9CA3AF" className="mb-3" />
                    <Text className="text-gray-500 dark:text-gray-400 text-center text-sm">
                        Aucun relevé quotidien n'a été enregistré pour ce lot.
                    </Text>
                </View>
            </View>
        );
    }

    return (
        <ScrollView className="flex-1 px-5 pt-2" showsVerticalScrollIndicator={false}>
            <View className={`p-5 mt-4 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>

                <View className="flex-row items-center justify-between mb-5 pb-4 border-b border-gray-100 dark:border-gray-700">
                    <View className="flex-row items-center">
                        <View className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 items-center justify-center mr-3">
                            <Feather name="file-text" size={20} color="#3B82F6" />
                        </View>
                        <View>
                            <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>Dernier relevé</Text>
                            <Text className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                Le {formatDate(latestRecord.date)}
                            </Text>
                        </View>
                    </View>
                    <View className={`px-2 py-1 rounded-md ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                        <Text className={`text-xs font-medium ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Âge: {latestRecord.age_in_days}j</Text>
                    </View>
                </View>

                <View className="flex-row flex-wrap justify-between items-start">
                    <DetailStat label="Aliment" value={`${latestRecord.feed_consumed} g`} isDark={isDark} />
                    <DetailStat label="Eau" value={`${latestRecord.water_consumed} ml`} isDark={isDark} />
                    <DetailStat label="Mortalité" value={latestRecord.mortality} isDark={isDark} />
                    <DetailStat label="Sujets écartés" value={latestRecord.culling} isDark={isDark} />
                </View>

                <View className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex-row items-center">
                    <Feather name="user" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} className="mr-2" />
                    <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Enregistré par <Text className={`font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{latestRecord.user?.fullname || 'Utilisateur inconnu'}</Text>
                    </Text>
                </View>
            </View>

            {/* BOUTON VOIR TOUT LES RELEVÉS */}
            <TouchableOpacity
                onPress={() => router.push(`/batches/${batch?.id}/records` as RelativePathString)}
                className={`mt-4 mb-8 flex-row items-center justify-center p-4 rounded-xl border ${isDark ? 'border-blue-900/30 bg-blue-900/10' : 'border-blue-100 bg-blue-50'}`}
            >
                <Text className={`font-semibold mr-2 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                    Voir les relevés
                </Text>
                <Feather name="arrow-right" size={18} color={isDark ? '#60A5FA' : '#2563EB'} />
            </TouchableOpacity>
        </ScrollView>
    );
};

// ==========================================
// 2. ONGLET : SESSIONS DE PESÉE (Dernière Pesée)
// ==========================================
const WeighingsRoute = ({ batch, isDark }: { batch: Batch | undefined, isDark: boolean }) => {
    const weighingSessions = batch && batch.weighingSessions.length > 0
        ? [...batch.weighingSessions].reverse() : [];

    const latestSession = weighingSessions.length > 0
        ? [...weighingSessions].sort((a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        )[0] : null;

    if (!latestSession) {
        return (
            <View className="flex-1 p-6 items-center justify-start bg-transparent">
                <View className="p-6 mt-2 rounded-2xl items-center border border-gray-100 bg-white dark:border-gray-800 dark:bg-gray-800/50 w-full">
                    <Feather name="bar-chart-2" size={32} color="#9CA3AF" className="mb-3" />
                    <Text className="text-gray-500 dark:text-gray-400 text-center text-sm">
                        Aucune session de pesée n'a été enregistrée pour ce lot.
                    </Text>
                </View>
            </View>
        );
    }

    let gapUI = { text: '---', bgClass: 'bg-gray-100 dark:bg-gray-800', textClass: 'text-gray-600 dark:text-gray-400' };

    if (latestSession.gap !== null && latestSession.gap !== undefined) {
        const gapValue = Number(latestSession.gap);
        const isPositive = gapValue > 0;
        const isNegative = gapValue < 0;

        gapUI = {
            text: `${isPositive ? '+' : ''}${gapValue.toFixed(2)} g`,
            bgClass: isPositive
                ? 'bg-emerald-50 dark:bg-emerald-900/30'
                : isNegative
                    ? 'bg-red-50 dark:bg-red-900/30'
                    : 'bg-gray-100 dark:bg-gray-800',
            textClass: isPositive
                ? 'text-emerald-600 dark:text-emerald-400'
                : isNegative
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-gray-600 dark:text-gray-400'
        };
    }

    return (
        <ScrollView className="flex-1 px-5 pt-2" showsVerticalScrollIndicator={false}>
            <View className={`p-5 mt-4 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>

                <View className="flex-row items-center justify-between mb-5 pb-4 border-b border-gray-100 dark:border-gray-700">
                    <View className="flex-row items-center">
                        <View className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 items-center justify-center mr-3">
                            <Feather name="bar-chart-2" size={20} color="#059669" />
                        </View>
                        <View>
                            <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>Dernière pesée</Text>
                            <Text className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                Le {formatDate(latestSession.date)}
                            </Text>
                        </View>
                    </View>
                    <View className={`px-2 py-1 rounded-md ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                        <Text className={`text-xs font-medium ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Âge: {latestSession.age_in_days}j</Text>
                    </View>
                </View>

                <View className="flex-row flex-wrap justify-between items-start">
                    <DetailStat label="Poids moyen" value={`${Number(latestSession.average_weight).toFixed(2)} g`} isDark={isDark} />
                    <DetailStat label="Uniformité" value={`${Number(latestSession.uniformity_score).toFixed(2)} %`} isDark={isDark} />

                    <View className="w-[48%] mb-4 items-start">
                        <Text className={`text-xs mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Gap</Text>
                        <View className={`px-2.5 py-1 rounded-md ${gapUI.bgClass}`}>
                            <Text className={`font-semibold text-lg ${gapUI.textClass}`}>
                                {gapUI.text}
                            </Text>
                        </View>
                    </View>

                    <DetailStat label="CV" value={`${Number(latestSession.cv).toFixed(2)} %`} isDark={isDark} />
                </View>

                <View className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex-row items-center">
                    <Feather name="user" size={14} color={isDark ? '#9CA3AF' : '#6B7280'} className="mr-2" />
                    <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Enregistré par <Text className={`font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{latestSession.user?.fullname || 'Utilisateur inconnu'}</Text>
                    </Text>
                </View>
            </View>

            {/* BOUTON VOIR TOUTES LES PESÉES */}
            <TouchableOpacity
                onPress={() => router.push(`/batches/${batch?.id}/weighings` as RelativePathString)}
                className={`mt-4 mb-8 flex-row items-center justify-center p-4 rounded-xl border ${isDark ? 'border-emerald-900/30 bg-emerald-900/10' : 'border-emerald-100 bg-emerald-50'}`}
            >
                <Text className={`font-semibold mr-2 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                    Voir les pesées
                </Text>
                <Feather name="arrow-right" size={18} color={isDark ? '#34D399' : '#059669'} />
            </TouchableOpacity>
        </ScrollView>
    );
};

// ==========================================
// 3. ÉCRAN PRINCIPAL
// ==========================================
export default function BatchDetails() {
    const { id } = useLocalSearchParams<{ id: string }>();

    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    const layout = useWindowDimensions();
    const [index, setIndex] = useState(0);
    const [routes] = useState([
        { key: 'records', title: 'Relevés' },
        { key: 'weighings', title: 'Pesées' },
    ]);

    const { data: batch, isLoading, isError } = useBatch(id);

    const metrics = useMemo(() => {
        const totalMortality = batch?.total_mortality || 0;
        const totalFeed = batch?.total_feed_consumed || 0;

        const mortalityRate = (batch?.initial_quantity || 0) > 0 ? ((totalMortality / (batch?.initial_quantity || 1)) * 100) : 0;

        return {
            mortalityRate: mortalityRate.toFixed(1),
            survivalRate: (100 - mortalityRate).toFixed(1),
            feedPerBird: (batch?.current_quantity || 0) > 0 ? ((totalFeed * 1000) / (batch?.current_quantity || 1)).toFixed(0) : '0',
        };
    }, [batch]);

    const renderScene = ({ route }: any) => {
        switch (route.key) {
            case 'records':
                return <RecordsRoute batch={batch} isDark={isDark} />;
            case 'weighings':
                return <WeighingsRoute batch={batch} isDark={isDark} />;
            default:
                return null;
        }
    };

    if (isLoading) return <SafeAreaView className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}><ActivityIndicator size="large" color="#059669" /></SafeAreaView>;
    if (isError || !batch) return <SafeAreaView className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}><Text>Erreur.</Text></SafeAreaView>;

    const currentAge = calculateCurrentAge(batch.start_date, batch.age);

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>

            {/* Header */}
            <View className={`px-5 py-4 flex-row items-center justify-between border-b ${isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-white'}`}>
                <View className="flex-row items-center">
                    <TouchableOpacity onPress={() => router.back()} className="mr-4 p-2 -ml-2">
                        <Feather name="arrow-left" size={24} color={isDark ? '#FFF' : '#111827'} />
                    </TouchableOpacity>
                    <View>
                        <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Lot #{batch.id}</Text>
                        <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{batch.building?.site?.name} • {batch.building?.name}</Text>
                    </View>
                </View>
                <View className={`px-3 py-1 rounded-full ${batch.status === 'active' ? 'bg-emerald-100' : 'bg-gray-200 dark:bg-gray-800'}`}>
                    <Text className={`text-xs font-bold uppercase ${batch.status === 'active' ? 'text-emerald-700' : 'text-gray-500'}`}>Actif</Text>
                </View>
            </View>

            {/* Haut de la page statique (KPIs) */}
            <View className="px-5 pt-5 pb-2">
                <Text className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Race : <Text className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{batch.breed?.name}</Text>  |
                    Âge actuel : <Text className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{currentAge} jours</Text>
                </Text>

                <View className="flex-row flex-wrap justify-between">
                    <StatCard title="Sujets actuels" value={batch.current_quantity} icon="users" color="#3B82F6" isDark={isDark} />
                    <StatCard title="Taux de survie" value={`${metrics?.survivalRate} %`} icon="activity" color="#10B981" isDark={isDark} />
                    <StatCard title="Aliment total" value={`${batch.total_feed_consumed} g`} icon="box" color="#F59E0B" isDark={isDark} />
                    <StatCard title="Eau totale" value={`${batch.total_water_consumed} ml`} icon="droplet" color="#0EA5E9" isDark={isDark} />
                </View>
            </View>

            {/* 2. LE PLUGIN TAB VIEW */}
            <TabView
                navigationState={{ index, routes }}
                renderScene={renderScene}
                onIndexChange={setIndex}
                initialLayout={{ width: layout.width }}
                commonOptions={{
                    labelStyle: {
                        fontWeight: 'bold',
                        textTransform: 'capitalize'
                    }
                }}
                renderTabBar={props => (
                    <TabBar
                        {...props}
                        indicatorStyle={{ backgroundColor: '#059669', height: 3, borderRadius: 3 }}
                        style={{
                            backgroundColor: isDark ? '#111827' : '#FFFFFF',
                            elevation: 0,
                            shadowOpacity: 0,
                            borderBottomWidth: 1,
                            borderBottomColor: isDark ? '#1f2937' : '#f3f4f6'
                        }}
                        activeColor="#059669"
                        inactiveColor={isDark ? '#9CA3AF' : '#6B7280'}
                    />
                )}
            />

            {/* Barre d'actions fixe */}
            {batch.status == 'active' && (
                <View className={`px-5 py-4 border-t ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                    <View className="flex-row gap-x-3">
                        <Button title="Nouveau relevé" variant="secondary" className="flex-1" onPress={() => router.push(`/batches/${id}/records/create` as RelativePathString)} />
                        <Button title="Nouvelle pesée" variant="primary" className="flex-1" onPress={() => router.push(`/batches/${id}/weighings/create` as RelativePathString)} />
                    </View>
                </View>
            )}
        </SafeAreaView>
    );
}

function StatCard({ title, value, icon, color, isDark }: any) {
    return (
        <View className={`w-[48%] p-4 mb-4 rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
            <View className="flex-row items-center mb-3">
                <View className="w-8 h-8 rounded-full items-center justify-center mr-2" style={{ backgroundColor: `${color}15` }}>
                    <Feather name={icon} size={16} color={color} />
                </View>
                <Text className={`text-xs font-medium flex-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} numberOfLines={1}>{title}</Text>
            </View>
            <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{value}</Text>
        </View>
    );
}