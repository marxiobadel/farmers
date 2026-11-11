import { useTheme } from "@/context/theme-context";
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from "react-native-safe-area-context";
import { clearTempCalculation, getTempCalculation } from '../../../constants/utils';

interface CalculationResult {
    title: string;
    animalType: 'poulet_chair' | 'poule_pondeuse' | 'porc';
    feedEstimate?: string;
    waterEstimate?: string;
    eggEstimate?: string;
    uniformity?: {
        value: number;
        label: string;
        color: string;
        averageWeight: string;
        totalWeighed: number;
        unit: string;
    };
    ic?: string;
    layingRate?: string;
    gmq?: string;
    benchmarks?: Record<string, string>;
}

export default function CalculatorResult() {
    const router = useRouter();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    const [results, setResults] = useState<CalculationResult | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            const savedData = await getTempCalculation();
            if (savedData && savedData.results) {
                setResults(savedData.results);
            } else {
                router.replace('/calculator');
            }
            setLoading(false);
        };
        loadData();
    }, []);

    const handleReset = async () => {
        await clearTempCalculation();
        router.replace('/calculator');
    };

    // Moteur d'interprétation et de diagnostic zootechnique intelligent
    const diagnostic = useMemo(() => {
        if (!results) return null;

        const adviceList: { title: string; desc: string; type: 'success' | 'warning' | 'alert' }[] = [];

        // 1. Analyse de l'Uniformité
        if (results.uniformity) {
            const u = results.uniformity.value;
            if (u >= 85) {
                adviceList.push({
                    title: `Uniformité Excellente (${u}%)`,
                    desc: "Le troupeau grandit de manière très synchrone. L'accès aux mangeoires et abreuvoirs est suffisant. Risque minimal de déclassement à l'abattoir.",
                    type: 'success'
                });
            } else if (u >= 80) {
                adviceList.push({
                    title: `Uniformité Satisfaisante (${u}%)`,
                    desc: "Le lot est dans la moyenne commerciale. Veillez à maintenir une bonne répartition de la lumière et évitez la surdensité au sol.",
                    type: 'warning'
                });
            } else {
                adviceList.push({
                    title: `Hétérogénéité Élevée (${u}%)`,
                    desc: "Écart de poids important entre sujets. Action conseillée : créer un parc de rattrapage pour les petits calibres et vérifier le débit des pipettes.",
                    type: 'alert'
                });
            }
        }

        // 2. Analyse de l'Indice de Consommation (Poulet / Porc)
        if (results.ic) {
            const icNum = parseFloat(results.ic);
            if (results.animalType === 'poulet_chair') {
                if (icNum <= 1.65) {
                    adviceList.push({
                        title: `Efficacité Alimentaire Remarquable (IC ${results.ic})`,
                        desc: "Vos poulets valorisent très bien l'aliment. Excellente rentabilité sur le poste nutritionnel.",
                        type: 'success'
                    });
                } else if (icNum <= 1.80) {
                    adviceList.push({
                        title: `IC Standard (${results.ic})`,
                        desc: "Performances correctes. Vous pouvez optimiser le réglage de la hauteur des mangeoires pour limiter le gaspillage d'aliment au sol.",
                        type: 'warning'
                    });
                } else {
                    adviceList.push({
                        title: `Surconsommation Détectée (IC ${results.ic})`,
                        desc: "Consommation excessive par rapport au gain de viande. Pistes à auditer : transition alimentaire brutale, parasitisme interne ou coup de chaleur.",
                        type: 'alert'
                    });
                }
            } else if (results.animalType === 'porc') {
                if (icNum <= 2.75) {
                    adviceList.push({
                        title: `Très Bon Indice Porcin (${results.ic})`,
                        desc: "Conversion optimale pour un engraissement standard. La formulation d'aliment convient au potentiel génétique.",
                        type: 'success'
                    });
                } else {
                    adviceList.push({
                        title: `Efficacité Perfectible (IC ${results.ic})`,
                        desc: "Contrôlez l'usure des nourrisseurs et vérifiez la balance énergétique de la ration de finition.",
                        type: 'warning'
                    });
                }
            }
        }

        // 3. Analyse du Taux de Ponte
        if (results.layingRate) {
            const rate = parseFloat(results.layingRate);
            if (rate >= 85) {
                adviceList.push({
                    title: `Pic de Ponte Idéal (${results.layingRate}%)`,
                    desc: "Production très performante. Assurez-vous d'apporter un complément de carbonate de calcium (coquilles d'huîtres) en fin d'après-midi pour la solidité des coquilles.",
                    type: 'success'
                });
            } else if (rate >= 75) {
                adviceList.push({
                    title: `Production Modérée (${results.layingRate}%)`,
                    desc: "La ponte est stable mais sous le potentiel maximal. Vérifiez la photopériode (16h de lumière continue par jour requises).",
                    type: 'warning'
                });
            } else {
                adviceList.push({
                    title: `Alerte Baisse de Ponte (${results.layingRate}%)`,
                    desc: "Chute de ponte constatée. Causes fréquentes : stress thermique, carence hydrique même de quelques heures, ou mycotoxines dans l'aliment.",
                    type: 'alert'
                });
            }
        }

        // 4. Analyse du GMQ (Porcs)
        if (results.gmq) {
            const gmqNum = parseInt(results.gmq, 10);
            if (gmqNum >= 750) {
                adviceList.push({
                    title: `Vitesse de Croissance Excellente (${results.gmq} g/j)`,
                    desc: "Les porcs atteindront leur poids d'abattage (105-115 kg) dans les délais cibles, maximisant les rotations du bâtiment.",
                    type: 'success'
                });
            } else {
                adviceList.push({
                    title: `Croissance Ralentie (${results.gmq} g/j)`,
                    desc: "Le GMQ est inférieur à l'objectif de 750g/j. Surveillez la température ambiante (au-dessus de 24°C, le porc réduit son ingestion).",
                    type: 'warning'
                });
            }
        }

        return adviceList;
    }, [results]);

    if (loading || !results) {
        return (
            <View className={`flex-1 justify-center items-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <ActivityIndicator size="large" color="#059669" />
                <Text className={`mt-4 font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Édition du rapport technico-économique...
                </Text>
            </View>
        );
    }

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 20 }} showsVerticalScrollIndicator={false}>

                {/* En-tête Rapport */}
                <View className="items-center mb-6 mt-2">
                    <View className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/50 rounded-3xl items-center justify-center mb-3">
                        <Feather name="award" size={32} color="#059669" />
                    </View>
                    <Text className={`text-2xl font-black text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {results.title}
                    </Text>
                    <Text className={`text-xs mt-1 font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Rapport Zootechnique Automatisé • Modern Farmers
                    </Text>
                </View>

                {/* Section 1 : Indicateurs Clés */}
                <View className={`p-5 rounded-3xl mb-5 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                    <Text className={`font-bold text-base mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Indicateurs Techniques Validés
                    </Text>

                    {/* Uniformité */}
                    {results.uniformity && (
                        <View className="mb-4 pb-4 border-b border-gray-100 dark:border-gray-700">
                            <View className="flex-row justify-between items-center mb-2">
                                <View className="flex-row items-center">
                                    <Feather name="target" size={16} color="#059669" />
                                    <Text className={`ml-2 text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                        Uniformité du lot :
                                    </Text>
                                </View>
                                <View className="flex-row items-center">
                                    <Text className={`font-black text-lg mr-2 ${results.uniformity.color}`}>
                                        {results.uniformity.value}%
                                    </Text>
                                    <View className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700">
                                        <Text className={`text-[10px] font-bold ${results.uniformity.color}`}>
                                            {results.uniformity.label}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                            <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                Poids moyen calculé : <Text className="font-bold text-emerald-600">{results.uniformity.averageWeight} {results.uniformity.unit}</Text> sur {results.uniformity.totalWeighed} sujets pesés.
                            </Text>
                        </View>
                    )}

                    {/* IC */}
                    {results.ic && (
                        <View className="flex-row justify-between items-center mb-3">
                            <View>
                                <Text className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                    Indice de Consommation (IC)
                                </Text>
                                <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    Kg d'aliment requis pour 1 kg de gain
                                </Text>
                            </View>
                            <Text className={`text-xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {results.ic}
                            </Text>
                        </View>
                    )}

                    {/* GMQ */}
                    {results.gmq && (
                        <View className="flex-row justify-between items-center mb-3">
                            <View>
                                <Text className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                    Gain Moyen Quotidien (GMQ)
                                </Text>
                                <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    Croissance journalière par animal
                                </Text>
                            </View>
                            <Text className={`text-xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {results.gmq} g/j
                            </Text>
                        </View>
                    )}

                    {/* Taux de ponte */}
                    {results.layingRate && (
                        <View className="flex-row justify-between items-center">
                            <View>
                                <Text className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                    Taux de ponte constaté
                                </Text>
                                <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    Rendement de ponte sur effectif présent
                                </Text>
                            </View>
                            <Text className={`text-xl font-black text-amber-500`}>
                                {results.layingRate}%
                            </Text>
                        </View>
                    )}
                </View>

                {/* Section 2 : Besoins Logistiques Journaliers */}
                <Text className={`font-bold text-sm uppercase tracking-wider mb-3 ml-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Plan d'Approvisionnement Quotidien
                </Text>
                <View className="flex-row mb-6 gap-3">
                    {/* Carte Silo Aliment */}
                    <View className={`flex-1 p-4 rounded-3xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <View className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/50 items-center justify-center mb-2">
                            <Feather name="box" size={18} color="#D97706" />
                        </View>
                        <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Ration Aliment</Text>
                        <Text className={`font-black text-base mt-0.5 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {results.feedEstimate}
                        </Text>
                    </View>

                    {/* Carte Abreuvement ou Œufs */}
                    <View className={`flex-1 p-4 rounded-3xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <View className={`w-9 h-9 rounded-xl items-center justify-center mb-2 ${results.eggEstimate ? 'bg-amber-100 dark:bg-amber-950/50' : 'bg-blue-100 dark:bg-blue-950/50'}`}>
                            <Feather name={results.eggEstimate ? "sun" : "droplet"} size={18} color={results.eggEstimate ? "#D97706" : "#2563EB"} />
                        </View>
                        <Text className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {results.eggEstimate ? 'Ramassage œufs' : 'Volume d\'eau'}
                        </Text>
                        <Text className={`font-black text-base mt-0.5 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {results.eggEstimate || results.waterEstimate}
                        </Text>
                    </View>
                </View>

                {/* Section 3 : Recommandations Zootechniques Dynamiques */}
                <Text className={`font-bold text-sm uppercase tracking-wider mb-3 ml-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Conseils Pratiques de l'Agronome
                </Text>
                <View className="gap-y-3 mb-8">
                    {diagnostic && diagnostic.map((item, idx) => {
                        const isSuccess = item.type === 'success';
                        const isWarning = item.type === 'warning';
                        const borderColor = isSuccess ? 'border-emerald-500/40' : isWarning ? 'border-amber-500/40' : 'border-red-500/40';
                        const iconColor = isSuccess ? '#059669' : isWarning ? '#D97706' : '#EF4444';

                        return (
                            <View
                                key={idx}
                                className={`p-4 rounded-2xl border ${borderColor} ${
                                    isDark ? 'bg-gray-800/80' : 'bg-white shadow-sm'
                                }`}
                            >
                                <View className="flex-row items-center mb-1.5">
                                    <Feather
                                        name={isSuccess ? "check-circle" : isWarning ? "alert-circle" : "alert-triangle"}
                                        size={18}
                                        color={iconColor}
                                    />
                                    <Text className={`font-bold ml-2 text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                        {item.title}
                                    </Text>
                                </View>
                                <Text className={`text-xs leading-5 ml-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                    {item.desc}
                                </Text>
                            </View>
                        );
                    })}
                </View>

                {/* Boutons d'action */}
                <View className="gap-y-3 mb-6">
                    <TouchableOpacity
                        onPress={handleReset}
                        activeOpacity={0.8}
                        className="py-4 bg-emerald-600 rounded-2xl items-center justify-center flex-row shadow-sm"
                    >
                        <Feather name="refresh-cw" size={18} color="#FFF" />
                        <Text className="text-white font-bold text-base ml-2">
                            Effectuer une nouvelle simulation
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => router.replace('/login')}
                        activeOpacity={0.8}
                        className={`py-4 rounded-2xl items-center justify-center flex-row border ${
                            isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-100'
                        }`}
                    >
                        <Feather name="arrow-left" size={18} color={isDark ? '#D1D5DB' : '#374151'} />
                        <Text className={`font-semibold text-sm ml-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                            Retourner à la page de connexion
                        </Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}