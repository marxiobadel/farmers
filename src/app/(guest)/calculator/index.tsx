import { useTheme } from "@/context/theme-context";
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from "react-native-safe-area-context";

// 1. Typage strict pour garantir l'intégrité des données
type FeatherIconName = keyof typeof Feather.glyphMap;

interface AnimalOption {
    id: 'poulet_chair' | 'poule_pondeuse' | 'porc';
    title: string;
    desc: string;
    icon: FeatherIconName;
}

const animalOptions: AnimalOption[] = [
    { 
        id: 'poulet_chair', 
        title: 'Poulets de chair', 
        desc: 'Estimation des besoins et calcul de l\'IC', 
        icon: 'twitter' 
    },
    { 
        id: 'poule_pondeuse', 
        title: 'Poules pondeuses', 
        desc: 'Prévision de production et taux de ponte', 
        icon: 'sun' 
    },
    { 
        id: 'porc', 
        title: 'Porcs (Engraissement)', 
        desc: 'Analyse du GMQ et rentabilité globale', 
        icon: 'database' 
    },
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
                {/* Bouton de retour avec zone de clic élargie (hitSlop) */}
                <TouchableOpacity 
                    onPress={() => router.back()} 
                    className="flex-row items-center mb-8 self-start"
                    hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                    accessibilityRole="button"
                    accessibilityLabel="Retour"
                    accessibilityHint="Retourne à l'écran de connexion"
                >
                    <Feather name="arrow-left" size={20} color={isDark ? '#34d399' : '#059669'} />
                    <Text className="text-emerald-600 dark:text-emerald-400 font-semibold ml-2 text-base">
                        Retour
                    </Text>
                </TouchableOpacity>

                {/* En-tête de la page */}
                <View className="mb-10">
                    <Text className={`text-3xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Que souhaitez-vous simuler ?
                    </Text>
                    <Text className={`text-base leading-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Sélectionnez votre domaine d'élevage pour accéder à un module d'analyse sur mesure.
                    </Text>
                </View>

                {/* Liste des options */}
                <View>
                    {animalOptions.map((option, index) => {
                        const isLastItem = index === animalOptions.length - 1;
                        
                        return (
                            <TouchableOpacity
                                key={option.id}
                                activeOpacity={0.7}
                                onPress={() => router.push({ 
                                    pathname: '/calculator/form', 
                                    params: { type: option.id } 
                                })}
                                accessibilityRole="button"
                                accessibilityLabel={`Sélectionner ${option.title}`}
                                accessibilityHint={option.desc}
                                className={`flex-row items-center p-5 rounded-2xl border ${
                                    isLastItem ? '' : 'mb-4'
                                } ${
                                    isDark 
                                        ? 'bg-gray-800 border-gray-700 shadow-none' 
                                        : 'bg-white border-gray-100 shadow-sm'
                                }`}
                            >
                                {/* Icône */}
                                <View className="w-14 h-14 bg-emerald-100 dark:bg-emerald-900/30 rounded-full items-center justify-center mr-4">
                                    <Feather name={option.icon} size={24} color={isDark ? '#34d399' : '#059669'} />
                                </View>
                                
                                {/* Textes */}
                                <View className="flex-1 justify-center pr-2">
                                    <Text className={`text-lg font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                        {option.title}
                                    </Text>
                                    <Text 
                                        className={`text-sm leading-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                                        numberOfLines={2}
                                    >
                                        {option.desc}
                                    </Text>
                                </View>

                                {/* Chevron d'indication d'action */}
                                <Feather name="chevron-right" size={20} color={isDark ? '#4b5563' : '#9ca3af'} />
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}