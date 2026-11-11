import { useTheme } from "@/context/theme-context";
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from "react-native-safe-area-context";

type FeatherIconName = keyof typeof Feather.glyphMap;

interface AnimalOption {
    id: 'poulet_chair' | 'poule_pondeuse' | 'porc';
    title: string;
    subtitle: string;
    cycleInfo: string;
    desc: string;
    icon: FeatherIconName;
    metrics: string[];
    accentColor: string;
    accentBg: string;
}

const animalOptions: AnimalOption[] = [
    {
        id: 'poulet_chair',
        title: 'Poulets de Chair',
        subtitle: 'Production de viande / Finition',
        cycleInfo: 'Cycle de 35 à 45 jours',
        desc: 'Mesurez l\'Indice de Consommation (IC), l\'uniformité des carcasses et les rations journalières.',
        icon: 'trending-up',
        metrics: ['Uniformité ±10%', 'IC cible 1.5 - 1.7', 'Eau & Aliment'],
        accentColor: '#059669',
        accentBg: 'bg-emerald-500/10'
    },
    {
        id: 'poule_pondeuse',
        title: 'Poules Pondeuses',
        subtitle: 'Production d\'œufs de table',
        cycleInfo: 'Phase de ponte (18 à 75+ sem.)',
        desc: 'Évaluez le pic de ponte, l\'homogénéité des poulettes et le calibrage de l\'apport en calcium.',
        icon: 'sun',
        metrics: ['Taux de ponte %', 'Homogénéité lot', 'Prévision ponte/j'],
        accentColor: '#D97706',
        accentBg: 'bg-amber-500/10'
    },
    {
        id: 'porc',
        title: 'Porcs à l\'Engraissement',
        subtitle: 'Élevage porcin / Charcutiers',
        cycleInfo: 'Engraissement (30 à 110 kg)',
        desc: 'Analysez le Gain Moyen Quotidien (GMQ), l\'efficacité alimentaire et le plan d\'abreuvement.',
        icon: 'layers',
        metrics: ['GMQ (g/jour)', 'IC cible 2.6 - 2.8', 'Besoins en eau'],
        accentColor: '#2563EB',
        accentBg: 'bg-blue-500/10'
    }
];

export default function CalculatorSelection() {
    const router = useRouter();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <ScrollView
                contentContainerStyle={{ flexGrow: 1, padding: 24 }}
                showsVerticalScrollIndicator={false}
            >
                {/* Bouton retour */}
                <TouchableOpacity
                    onPress={() => router.back()}
                    className="flex-row items-center mb-6 self-start px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800"
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityRole="button"
                >
                    <Feather name="arrow-left" size={18} color={isDark ? '#34d399' : '#059669'} />
                    <Text className="text-emerald-700 dark:text-emerald-400 font-semibold ml-2 text-sm">
                        Retour à la connexion
                    </Text>
                </TouchableOpacity>

                {/* En-tête de section */}
                <View className="mb-6">
                    <View className="flex-row items-center gap-2 mb-2">
                        <View className="h-2 w-2 rounded-full bg-emerald-500" />
                        <Text className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                            Simulateur Technico-Économique
                        </Text>
                    </View>
                    <Text className={`text-2xl sm:text-3xl font-extrabold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Quelle filière souhaitez-vous piloter ?
                    </Text>
                    <Text className={`text-sm leading-5 mt-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        Sélectionnez votre atelier pour initialiser des calculs adaptés aux normes zootechniques de votre élevage.
                    </Text>
                </View>

                {/* Liste des filières */}
                <View className="gap-y-4">
                    {animalOptions.map((option) => (
                        <TouchableOpacity
                            key={option.id}
                            activeOpacity={0.8}
                            onPress={() => router.push({
                                pathname: '/calculator/form',
                                params: { type: option.id }
                            })}
                            className={`p-5 rounded-3xl border ${
                                isDark
                                    ? 'bg-gray-800 border-gray-700'
                                    : 'bg-white border-gray-200/70 shadow-sm'
                            }`}
                        >
                            {/* Titre et icône */}
                            <View className="flex-row items-center justify-between mb-3">
                                <View className="flex-row items-center flex-1 pr-3">
                                    <View
                                        className="w-12 h-12 rounded-2xl items-center justify-center mr-3"
                                        style={{ backgroundColor: `${option.accentColor}1A` }}
                                    >
                                        <Feather name={option.icon} size={22} color={option.accentColor} />
                                    </View>
                                    <View className="flex-1">
                                        <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                            {option.title}
                                        </Text>
                                        <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                            {option.subtitle}
                                        </Text>
                                    </View>
                                </View>
                                <Feather name="chevron-right" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                            </View>

                            <Text className={`text-xs leading-5 mb-3 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                {option.desc}
                            </Text>

                            {/* Tags et badges */}
                            <View className="flex-row flex-wrap gap-1.5 pt-2 border-t border-gray-100 dark:border-gray-700/60">
                                <View className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-700">
                                    <Text className={`text-[11px] font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                        ⏱ {option.cycleInfo}
                                    </Text>
                                </View>
                                {option.metrics.map((metric, idx) => (
                                    <View key={idx} className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40">
                                        <Text className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                            ✓ {metric}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}