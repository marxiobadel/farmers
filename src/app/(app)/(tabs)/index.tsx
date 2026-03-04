import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { Building, Site } from "@/types";
import { Feather } from '@expo/vector-icons';
import { router } from "expo-router";
import { MotiView } from "moti";
import React, { useMemo } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeDashboard() {
    const { user } = useSession();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    // Typage strict : l'utilisateur a un "site" selon votre interface
    const currentSite: Site | undefined = user?.site;

    // Calcul dynamique des statistiques basé sur les bâtiments
    const stats = useMemo(() => {
        let totalCapacity = 0;
        let currentOccupancy = 0;
        let activeBuildings: Building[] = [];

        if (currentSite?.buildings) {
            currentSite.buildings.forEach((building) => {
                totalCapacity += building.capacity || 0;
                currentOccupancy += building.current_quantity || 0;
                
                // On filtre pour ne garder que les bâtiments actifs
                if (building.is_active) {
                    activeBuildings.push(building);
                }
            });
        }

        return {
            buildingCount: currentSite?.buildings?.length || 0,
            totalCapacity,

            activeBuildings,
            occupancyRate: totalCapacity > 0 ? ((currentOccupancy / totalCapacity) * 100).toFixed(1) : "0"
        };
    }, [currentSite]);

    if (!currentSite) {
        return (
            <SafeAreaView className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <Feather name="alert-circle" size={48} color={isDark ? '#9CA3AF' : '#6B7280'} />
                <Text className={`mt-4 text-lg font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Aucune ferme associée à ce compte.
                </Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView edges={["top"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            {/* Header Personnalisé */}
            <View className="px-6 pt-4 pb-6 flex-row justify-between items-center bg-white dark:bg-gray-800 rounded-b-3xl shadow-sm z-10">
                <View className="flex-1">
                    <Text className={`text-sm font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                        Bienvenue, {user?.fullname} 👋
                    </Text>
                    <Text className={`text-2xl font-bold mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`} numberOfLines={1}>
                        {currentSite.name}
                    </Text>
                    <View className="flex-row items-center mt-1">
                        <Feather name="map-pin" size={12} color={isDark ? '#9CA3AF' : '#6B7280'} />
                        <Text className={`text-xs ml-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {currentSite.address || 'Adresse non définie'}
                        </Text>
                    </View>
                </View>
                <TouchableOpacity className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-full items-center justify-center border-2 border-emerald-500 overflow-hidden">
                    {user?.avatar_url ? (
                        <View className="w-full h-full bg-emerald-100" /> /* Remplacer par Image si avatar_url existe */
                    ) : (
                        <Feather name="user" size={24} color={isDark ? '#D1D5DB' : '#4B5563'} />
                    )}
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
                
                {/* Section Statistiques de la ferme */}
                <MotiView 
                    from={{ opacity: 0, translateY: 10 }} 
                    animate={{ opacity: 1, translateY: 0 }} 
                    transition={{ delay: 100, type: 'timing' }}
                    className="flex-row px-6 mt-6 justify-between"
                >
                    <StatCard 
                        title="Bâtiments" 
                        value={stats.buildingCount.toString()} 
                        icon="home" 
                        color="bg-blue-100 dark:bg-blue-900/40" 
                        iconColor="#3B82F6" 
                        isDark={isDark} 
                    />
                    
                    {/* Carte modifiée : Capacité totale */}
                    <StatCard 
                        title="Capacité Max" 
                        value={stats.totalCapacity.toString()} 
                        icon="maximize" 
                        color="bg-amber-100 dark:bg-amber-900/40" 
                        iconColor="#F59E0B" 
                        isDark={isDark} 
                    />

                    <StatCard 
                        title="Taux d'occup." 
                        value={`${stats.occupancyRate}%`} 
                        icon="pie-chart" 
                        color="bg-emerald-100 dark:bg-emerald-900/40" 
                        iconColor="#10B981" 
                        isDark={isDark} 
                    />
                </MotiView>

                {/* Section Actions Rapides */}
                <MotiView 
                    from={{ opacity: 0, translateY: 10 }} 
                    animate={{ opacity: 1, translateY: 0 }} 
                    transition={{ delay: 200, type: 'timing' }}
                    className="px-6 mt-8"
                >
                    <Text className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Actions rapides
                    </Text>
                    <View className="flex-row flex-wrap justify-between">
                        <QuickAction icon="home" label="Bâtiments" color="#3B82F6" route="/buildings" />
                        <QuickAction icon="edit-3" label="Rapport Jour." color="#10B981" route="/" />
                        <QuickAction icon="bar-chart-2" label="Pesée" color="#8B5CF6" route="/" />
                        <QuickAction icon="settings" label="Gérer Ferme" color="#64748B" route="/" />
                    </View>
                </MotiView>

                {/* Section Bâtiments Actifs */}
                <MotiView 
                    from={{ opacity: 0, translateY: 10 }} 
                    animate={{ opacity: 1, translateY: 0 }} 
                    transition={{ delay: 300, type: 'timing' }}
                    className="mt-8"
                >
                    <View className="px-6 flex-row justify-between items-center mb-4">
                        <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Bâtiments
                        </Text>
                        <TouchableOpacity>
                            <Text className="text-emerald-600 font-semibold text-sm">Tout voir</Text>
                        </TouchableOpacity>
                    </View>

                    {stats.activeBuildings.length > 0 ? (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24 }}>
                            {stats.activeBuildings.map((building) => (
                                <BuildingCard 
                                    key={building.id} 
                                    building={building} 
                                    isDark={isDark} 
                                />
                            ))}
                        </ScrollView>
                    ) : (
                        <View className="px-6 py-8 items-center justify-center border border-dashed border-gray-300 dark:border-gray-700 rounded-2xl mx-6">
                            <Text className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                Aucun bâtiment actif pour le moment.
                            </Text>
                        </View>
                    )}
                </MotiView>
            </ScrollView>
        </SafeAreaView>
    );
}

// --- SOUS-COMPOSANTS ---

function StatCard({ title, value, icon, color, iconColor, isDark }: any) {
    return (
        <View className={`w-[30%] p-4 rounded-2xl items-center shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
            <View className={`w-10 h-10 rounded-full items-center bg-transparent justify-center mb-2 ${color}`}>
                <Feather name={icon} size={20} color={iconColor} />
            </View>
            <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{value}</Text>
            <Text className={`text-[10px] mt-1 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{title}</Text>
        </View>
    );
}

function QuickAction({ icon, label, color, route }: any) {
    return (
        <TouchableOpacity onPress={() => router.push(route)} className="items-center mb-4" style={{ width: '22%' }}>
            <View 
                className="w-14 h-14 rounded-2xl items-center justify-center mb-2 shadow-sm"
                style={{ backgroundColor: `${color}15` }}
            >
                <Feather name={icon} size={24} color={color} />
            </View>
            <Text className="text-xs text-center font-medium text-gray-600 dark:text-gray-300">
                {label}
            </Text>
        </TouchableOpacity>
    );
}

// Nouveau composant : Carte de Bâtiment
function BuildingCard({ building, isDark }: { building: Building, isDark: boolean }) {
    // Calcul du pourcentage d'occupation pour la barre de progression
    const occupancyRatio = building.capacity > 0 
        ? (building.current_quantity / building.capacity) * 100 
        : 0;

    return (
        <View className={`w-64 p-4 rounded-2xl mr-4 border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
            <View className="flex-row justify-between items-start mb-3">
                <View className="bg-emerald-100 dark:bg-emerald-900/40 px-2 py-1 rounded-md">
                    <Text className="text-emerald-700 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                        {building.type}
                    </Text>
                </View>
                <View className={`px-2 py-1 rounded-md ${building.is_active ? 'bg-blue-100' : 'bg-gray-100'}`}>
                    <Text className={`text-[10px] font-bold ${building.is_active ? 'text-blue-700' : 'text-gray-500'}`}>
                        {building.is_active ? 'Actif' : 'Inactif'}
                    </Text>
                </View>
            </View>
            
            <Text className={`text-lg font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`} numberOfLines={1}>
                {building.name}
            </Text>
            
            {/* Barre de progression de capacité */}
            <View className="mt-4">
                <View className="flex-row justify-between mb-1">
                    <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Occupation</Text>
                    <Text className={`text-xs font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>
                        {building.current_quantity} / {building.capacity}
                    </Text>
                </View>
                <View className="w-full h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <View 
                        className="h-full bg-emerald-500 rounded-full" 
                        style={{ width: `${Math.min(occupancyRatio, 100)}%` }} 
                    />
                </View>
            </View>

            {/* Infos supplémentaires */}
            <View className="flex-row mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 justify-between items-center">
                <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Bandes rattachées
                </Text>
                <Text className={`text-sm font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>
                    {building.batches?.length || 0}
                </Text>
            </View>
        </View>
    );
}