import { useTheme } from "@/context/theme-context";
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from "react-native-safe-area-context";
import { saveTempCalculation } from '../../../constants/utils';

export default function CalculatorForm() {
    const router = useRouter();
    const { type } = useLocalSearchParams<{ type: string }>();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    // Données globales
    const [flockSize, setFlockSize] = useState('');
    const [weightsList, setWeightsList] = useState<number[]>([]);
    const [currentWeight, setCurrentWeight] = useState('');

    // Performances spécifiques
    const [feedConsumed, setFeedConsumed] = useState('');
    const [weightGain, setWeightGain] = useState('');
    const [eggsProduced, setEggsProduced] = useState('');
    const [days, setDays] = useState('');

    // Configuration et pré-remplissage conforme aux normes d'élevage
    useEffect(() => {
        if (type === 'poulet_chair') {
            setFlockSize('500');
            // Échantillon standard d'un lot de 38-42 jours (poids cible ~1.85 kg)
            setWeightsList([1.82, 1.88, 1.76, 1.91, 1.84, 1.80, 1.87, 1.81, 1.79, 1.85]);
            setFeedConsumed('1550'); // ~3.1 kg d'aliment total par poulet pour le cycle
            setWeightGain('910');   // Prise de poids totale du lot (~1.82 kg moyen)
        } else if (type === 'poule_pondeuse') {
            setFlockSize('1000');
            // Poids standard poulette avant entrée en ponte (semaine 18, ~1.42 kg)
            setWeightsList([1.41, 1.45, 1.39, 1.43, 1.40, 1.42, 1.44, 1.38, 1.46, 1.41]);
            setEggsProduced('870'); // 87% de ponte journalière
        } else if (type === 'porc') {
            setFlockSize('100');
            // Poids moyens en finition (proche de 105-110 kg)
            setWeightsList([106, 112, 108, 104, 110, 107, 111, 105, 109, 108]);
            setFeedConsumed('22500'); // 225 kg d'aliment par porc sur 90 jours
            setWeightGain('8000');   // Gain de 80 kg par sujet (30 kg -> 110 kg)
            setDays('95');           // ~842 g de GMQ
        }
    }, [type]);

    // Calcul de l'uniformité en temps réel pour feedback direct
    const quickStats = useMemo(() => {
        if (weightsList.length === 0) return null;
        const total = weightsList.reduce((acc, curr) => acc + curr, 0);
        const avg = total / weightsList.length;
        const lower = avg * 0.9;
        const upper = avg * 1.1;
        const inRange = weightsList.filter(w => w >= lower && w <= upper).length;
        const uniformity = Math.round((inRange / weightsList.length) * 100);

        return {
            average: avg.toFixed(2),
            uniformity,
            count: weightsList.length
        };
    }, [weightsList]);

    const handleAddWeight = () => {
        const parsed = parseFloat(currentWeight.replace(',', '.'));
        if (!isNaN(parsed) && parsed > 0) {
            setWeightsList(prev => [...prev, parsed]);
            setCurrentWeight('');
        } else {
            Alert.alert("Format incorrect", "Veuillez entrer un nombre positif (ex: 1.85 ou 105).");
        }
    };

    const handleRemoveWeight = (index: number) => {
        setWeightsList(prev => prev.filter((_, i) => i !== index));
    };

    const handleResetAll = () => {
        Alert.alert(
            "Réinitialiser la simulation",
            "Voulez-vous réinitialiser tous les champs et effacer les pesées ?",
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Tout effacer",
                    style: "destructive",
                    onPress: () => {
                        setFlockSize('');
                        setWeightsList([]);
                        setCurrentWeight('');
                        setFeedConsumed('');
                        setWeightGain('');
                        setEggsProduced('');
                        setDays('');
                    }
                }
            ]
        );
    };

    const handleCalculate = async () => {
        const totalFlock = parseInt(flockSize, 10);
        const hasFlockSize = !isNaN(totalFlock) && totalFlock > 0;

        if (!hasFlockSize && weightsList.length === 0) {
            Alert.alert("Données insuffisantes", "Veuillez renseigner au moins l'effectif ou un échantillon de pesée.");
            return;
        }

        // 1. Uniformité et statistiques de pesée
        let uniformityResult;
        if (weightsList.length > 0) {
            const totalWeighed = weightsList.length;
            const avgWeight = weightsList.reduce((a, b) => a + b, 0) / totalWeighed;
            const minRange = avgWeight * 0.9;
            const maxRange = avgWeight * 1.1;
            const withinRange = weightsList.filter(w => w >= minRange && w <= maxRange).length;
            const uniformityVal = Math.round((withinRange / totalWeighed) * 100);

            let label = "À surveiller";
            let color = "text-red-500";
            if (uniformityVal >= 85) {
                label = "Excellente";
                color = "text-emerald-500";
            } else if (uniformityVal >= 80) {
                label = "Bonne";
                color = "text-amber-500";
            }

            uniformityResult = {
                value: uniformityVal,
                label,
                color,
                averageWeight: avgWeight.toFixed(2),
                totalWeighed,
                unit: type === 'porc' ? 'kg' : 'kg'
            };
        }

        // 2. Ratios technico-économiques
        const feed = parseFloat(feedConsumed.replace(',', '.'));
        const weight = parseFloat(weightGain.replace(',', '.'));
        const eggs = parseInt(eggsProduced, 10);
        const duration = parseInt(days, 10);

        let calcResults: any = { uniformity: uniformityResult };

        if (type === 'poulet_chair') {
            // Normes Poulet : ~140g aliment/sujet/j en finition, ratio eau/aliment de 1.9
            const feedEstDaily = hasFlockSize ? Math.round(totalFlock * 0.14) : null;
            const waterEstDaily = hasFlockSize ? Math.round(totalFlock * 0.26) : null;
            const icValue = (!isNaN(feed) && !isNaN(weight) && weight > 0) ? (feed / weight).toFixed(2) : undefined;

            calcResults = {
                ...calcResults,
                title: 'Bilan Poulets de Chair',
                animalType: 'poulet_chair',
                feedEstimate: feedEstDaily ? `${feedEstDaily.toLocaleString('fr-FR')} kg / jour` : 'N/A',
                waterEstimate: waterEstDaily ? `${waterEstDaily.toLocaleString('fr-FR')} L / jour` : 'N/A',
                ic: icValue,
                benchmarks: {
                    icTarget: '1.50 - 1.70',
                    uniformityTarget: '> 80%',
                    waterFeedRatio: '1.8 - 2.0 L/kg'
                }
            };
        } else if (type === 'poule_pondeuse') {
            // Normes Pondeuse : ~115g aliment/sujet/j, ~230 ml d'eau/sujet/j
            const feedEstDaily = hasFlockSize ? Math.round(totalFlock * 0.115) : null;
            const waterEstDaily = hasFlockSize ? Math.round(totalFlock * 0.23) : null;
            const layingRate = (!isNaN(eggs) && hasFlockSize) ? ((eggs / totalFlock) * 100).toFixed(1) : undefined;

            calcResults = {
                ...calcResults,
                title: 'Bilan Poules Pondeuses',
                animalType: 'poule_pondeuse',
                feedEstimate: feedEstDaily ? `${feedEstDaily.toLocaleString('fr-FR')} kg / jour` : 'N/A',
                waterEstimate: waterEstDaily ? `${waterEstDaily.toLocaleString('fr-FR')} L / jour` : 'N/A',
                eggEstimate: eggs ? `${eggs.toLocaleString('fr-FR')} œufs / jour` : `${Math.round((totalFlock || 0) * 0.85)} œufs / jour (est. 85%)`,
                layingRate,
                benchmarks: {
                    peakLayingTarget: '90 - 94%',
                    uniformityTarget: '> 85%',
                    dailyFeedPerHen: '110 - 120 g'
                }
            };
        } else {
            // Normes Porcs : ~2.5 kg aliment/j en engraissement, ~8-10 L d'eau/j
            const feedEstDaily = hasFlockSize ? Math.round(totalFlock * 2.5) : null;
            const waterEstDaily = hasFlockSize ? Math.round(totalFlock * 9) : null;
            const icValue = (!isNaN(feed) && !isNaN(weight) && weight > 0) ? (feed / weight).toFixed(2) : undefined;
            const gmqValue = (!isNaN(weight) && !isNaN(duration) && duration > 0 && hasFlockSize)
                ? (((weight / totalFlock) * 1000) / duration).toFixed(0)
                : undefined;

            calcResults = {
                ...calcResults,
                title: 'Bilan Porcs (Engraissement)',
                animalType: 'porc',
                feedEstimate: feedEstDaily ? `${feedEstDaily.toLocaleString('fr-FR')} kg / jour` : 'N/A',
                waterEstimate: waterEstDaily ? `${waterEstDaily.toLocaleString('fr-FR')} L / jour` : 'N/A',
                ic: icValue,
                gmq: gmqValue,
                benchmarks: {
                    gmqTarget: '750 - 850 g/j',
                    icTarget: '2.60 - 2.85',
                    waterIntake: '7 - 10 L/porc/j'
                }
            };
        }

        // Sauvegarde asynchrone sécurisée
        await saveTempCalculation({ animalType: type, headCount: flockSize, results: calcResults });
        router.push('/calculator/result');
    };

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 20 }} keyboardShouldPersistTaps="handled">
                    
                    {/* Header */}
                    <View className="flex-row items-center justify-between mb-6">
                        <TouchableOpacity
                            onPress={() => router.back()}
                            className="flex-row items-center px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800"
                        >
                            <Feather name="arrow-left" size={18} color={isDark ? '#34d399' : '#059669'} />
                            <Text className="text-emerald-700 dark:text-emerald-400 font-semibold ml-2 text-sm">Changer de filière</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={handleResetAll}
                            className="flex-row items-center px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40"
                        >
                            <Feather name="trash-2" size={16} color="#EF4444" />
                            <Text className="text-red-600 dark:text-red-400 text-xs font-semibold ml-1.5">Effacer</Text>
                        </TouchableOpacity>
                    </View>

                    <Text className={`text-2xl font-extrabold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Paramètres de la Bande
                    </Text>
                    <Text className={`text-xs mb-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Saisissez les données mesurées dans vos bâtiments pour obtenir une projection zootechnique certifiée.
                    </Text>

                    {/* Bloc 1 : Effectif */}
                    <View className={`p-5 rounded-3xl mb-5 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <View className="flex-row items-center justify-between mb-2">
                            <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                1. Effectif du bâtiment
                            </Text>
                            <Feather name="users" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} />
                        </View>
                        <Text className={`text-xs mb-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Nombre total de sujets présents. Permet de calibrer le cubage d'eau et les silos d'aliment.
                        </Text>
                        <TextInput
                            className={`border rounded-2xl p-4 text-base font-semibold ${
                                isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
                            }`}
                            keyboardType="numeric"
                            placeholder="Ex: 1000"
                            placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                            value={flockSize}
                            onChangeText={setFlockSize}
                        />
                    </View>

                    {/* Bloc 2 : Échantillonnage des pesées */}
                    <View className={`p-5 rounded-3xl mb-5 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <View className="flex-row items-center justify-between mb-1">
                            <Text className={`font-bold text-base ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                2. Échantillon de pesée ({type === 'porc' ? 'kg' : 'kg'})
                            </Text>
                            <Feather name="target" size={18} color="#059669" />
                        </View>
                        <Text className={`text-xs mb-3 leading-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            L'uniformité reflète le % d'animaux situés dans une fourchette de ±10% autour de la moyenne.
                        </Text>

                        {/* Barre d'ajout */}
                        <View className="flex-row items-center mb-3">
                            <TextInput
                                className={`flex-1 border rounded-2xl p-3.5 text-base font-semibold mr-2 ${
                                    isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
                                }`}
                                keyboardType="numeric"
                                placeholder={type === 'porc' ? "Ex: 108" : "Ex: 1.85"}
                                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                                value={currentWeight}
                                onChangeText={setCurrentWeight}
                                onSubmitEditing={handleAddWeight}
                            />
                            <TouchableOpacity
                                onPress={handleAddWeight}
                                className="h-14 px-5 bg-emerald-600 rounded-2xl items-center justify-center shadow-sm"
                            >
                                <Feather name="plus" size={22} color="#FFF" />
                            </TouchableOpacity>
                        </View>

                        {/* Aperçu direct de l'uniformité */}
                        {quickStats && (
                            <View className="p-3 mb-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 flex-row justify-between items-center">
                                <Text className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                                    Échantillon : <Text className="font-bold">{quickStats.count} pesées</Text>
                                </Text>
                                <Text className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                                    Poids moy. : <Text className="font-bold">{quickStats.average} kg</Text>
                                </Text>
                                <Text className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                    {quickStats.uniformity}%
                                </Text>
                            </View>
                        )}

                        {/* Liste des poids */}
                        {weightsList.length > 0 && (
                            <View className="flex-row flex-wrap gap-2 pt-1">
                                {weightsList.map((weight, idx) => (
                                    <View
                                        key={idx}
                                        className={`flex-row items-center px-3 py-1.5 rounded-full border ${
                                            isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-100 border-gray-200'
                                        }`}
                                    >
                                        <Text className={`text-xs font-bold mr-1.5 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                                            {weight} kg
                                        </Text>
                                        <TouchableOpacity onPress={() => handleRemoveWeight(idx)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                            <Feather name="x" size={14} color="#EF4444" />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>

                    {/* Bloc 3 : Performances de consommation et production */}
                    <View className={`p-5 rounded-3xl mb-8 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                        <Text className={`font-bold text-base mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            3. Consommations & Indices de croissance
                        </Text>
                        <Text className={`text-xs mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Données cumulées sur la période ou le lot complet.
                        </Text>

                        {type !== 'poule_pondeuse' && (
                            <View className="gap-y-4 mb-3">
                                <View>
                                    <Text className={`text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                        Aliment total distribué sur le lot (kg)
                                    </Text>
                                    <TextInput
                                        className={`border rounded-2xl p-3.5 text-base ${
                                            isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
                                        }`}
                                        keyboardType="numeric"
                                        placeholder="Ex: 1550"
                                        placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                                        value={feedConsumed}
                                        onChangeText={setFeedConsumed}
                                    />
                                </View>
                                <View>
                                    <Text className={`text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                        Gain de poids total produit par le lot (kg)
                                    </Text>
                                    <TextInput
                                        className={`border rounded-2xl p-3.5 text-base ${
                                            isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
                                        }`}
                                        keyboardType="numeric"
                                        placeholder="Ex: 910"
                                        placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                                        value={weightGain}
                                        onChangeText={setWeightGain}
                                    />
                                </View>
                            </View>
                        )}

                        {type === 'porc' && (
                            <View className="mt-2">
                                <Text className={`text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                    Durée de la période d'engraissement (jours)
                                </Text>
                                <TextInput
                                    className={`border rounded-2xl p-3.5 text-base ${
                                        isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
                                    }`}
                                    keyboardType="numeric"
                                    placeholder="Ex: 95"
                                    placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                                    value={days}
                                    onChangeText={setDays}
                                />
                            </View>
                        )}

                        {type === 'poule_pondeuse' && (
                            <View className="mt-2">
                                <Text className={`text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                    Nombre total d'œufs ramassés (sur 24h)
                                </Text>
                                <TextInput
                                    className={`border rounded-2xl p-3.5 text-base ${
                                        isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
                                    }`}
                                    keyboardType="numeric"
                                    placeholder="Ex: 870"
                                    placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                                    value={eggsProduced}
                                    onChangeText={setEggsProduced}
                                />
                            </View>
                        )}
                    </View>

                    {/* Bouton de calcul */}
                    <TouchableOpacity
                        onPress={handleCalculate}
                        activeOpacity={0.8}
                        className="rounded-2xl py-4 bg-emerald-600 items-center justify-center shadow-md mb-8"
                    >
                        <Text className="font-bold text-base text-white">
                            Générer l'Analyse Technico-Économique
                        </Text>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}