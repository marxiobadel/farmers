import { useTheme } from "@/context/theme-context";
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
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

    // Gestion dynamique des pesées
    const [weightsList, setWeightsList] = useState<number[]>([]);
    const [currentWeight, setCurrentWeight] = useState('');

    // Performances spécifiques
    const [feedConsumed, setFeedConsumed] = useState('');
    const [weightGain, setWeightGain] = useState('');
    const [eggsProduced, setEggsProduced] = useState('');
    const [days, setDays] = useState('');

    // --- Attribution des données par défaut ---
    useEffect(() => {
        if (type === 'poulet_chair') {
            setFlockSize('500');
            setWeightsList([1.8, 1.85, 1.75, 1.9, 1.82, 1.78, 1.88, 1.81, 1.79, 1.83]); // Poids cible abattage standard
            setFeedConsumed('3'); // 3 kg par sujet
            setWeightGain('1.8'); // 1.8 kg moyen
        } else if (type === 'poule_pondeuse') {
            setFlockSize('1000');
            setWeightsList([1.4, 1.45, 1.38, 1.42, 1.41, 1.39, 1.44, 1.4, 1.43, 1.46]); // Poids standard poulette avant ponte
            setEggsProduced('880'); // Taux de ponte autour de 88%
        } else if (type === 'porc') {
            setFlockSize('500');
            setWeightsList([105, 110, 108, 112, 104, 109, 107, 111, 106, 110]); // Poids standard charcutier
            setFeedConsumed('224'); // 250 kg par sujet sur le cycle
            setWeightGain('80'); // 100 kg pris
            setDays('110'); // Cycle d'engraissement classique
        }
    }, [type]);

    // --- Fonction de réinitialisation totale ---
    const handleResetAll = () => {
        Alert.alert(
            "Réinitialiser le formulaire",
            "Êtes-vous sûr de vouloir effacer toutes les données saisies ?",
            [
                { text: "Annuler", style: "cancel" },
                { 
                    text: "Oui, effacer", 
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

    // --- Fonction d'ajout ergonomique d'une pesée ---
    const handleAddWeight = () => {
        const parsedWeight = parseFloat(currentWeight.replace(',', '.'));
        if (!isNaN(parsedWeight) && parsedWeight > 0) {
            setWeightsList((prev) => [...prev, parsedWeight]);
            setCurrentWeight('');
        } else {
            Alert.alert("Erreur", "Veuillez entrer un poids valide.");
        }
    };

    const handleRemoveWeight = (indexToRemove: number) => {
        setWeightsList((prev) => prev.filter((_, index) => index !== indexToRemove));
    };

    const handleCalculate = () => {
        const totalFlock = parseInt(flockSize, 10);
        const hasFlockSize = !isNaN(totalFlock) && totalFlock > 0;
        
        if (!hasFlockSize && weightsList.length === 0) return;

        // 1. Calcul Automatique de l'Uniformité
        let uniformityResult;
        
        if (weightsList.length > 0) {
            const totalWeighed = weightsList.length;
            const averageWeight = weightsList.reduce((a, b) => a + b, 0) / totalWeighed;
            const minRange = averageWeight * 0.9;
            const maxRange = averageWeight * 1.1;
            
            const withinRangeCount = weightsList.filter(w => w >= minRange && w <= maxRange).length;
            const uniformityValue = (withinRangeCount / totalWeighed) * 100;
            
            let label = uniformityValue >= 85 ? "Excellente" : uniformityValue >= 80 ? "Bonne" : "À améliorer";
            let color = uniformityValue >= 85 ? "text-emerald-500" : uniformityValue >= 80 ? "text-amber-500" : "text-red-500";

            uniformityResult = { 
                value: Math.round(uniformityValue), 
                label, 
                color, 
                averageWeight: averageWeight.toFixed(2), 
                totalWeighed 
            };
        }

        // 2. Calculs spécifiques
        const feed = parseFloat(feedConsumed.replace(',', '.'));
        const weight = parseFloat(weightGain.replace(',', '.'));
        const eggs = parseInt(eggsProduced, 10);
        const duration = parseInt(days, 10);

        let calcResults: any = { uniformity: uniformityResult };

        const feedEst = hasFlockSize ? (totalFlock * (type === 'poule_pondeuse' ? 0.12 : type === 'porc' ? 2.5 : 3.5)) : null;
        const waterEst = hasFlockSize ? (totalFlock * (type === 'porc' ? 10 : 7)) : null;
        const eggEst = hasFlockSize ? Math.round(totalFlock * 0.85) : null;

        if (type === 'poulet_chair') {
            calcResults = {
                ...calcResults,
                title: 'Bilan Poulets de Chair',
                feedEstimate: feedEst ? `${feedEst.toLocaleString('fr-FR')} kg` : 'N/A',
                waterEstimate: waterEst ? `${waterEst.toLocaleString('fr-FR')} L / jour` : 'N/A',
                ic: (!isNaN(feed) && !isNaN(weight) && weight > 0) ? (feed / weight).toFixed(2) : undefined,
                interpretation: 'L\'uniformité est calculée sur la base de vos pesées. Un bon IC se situe entre 1.5 et 1.8 pour les poulets.',
            };
        } else if (type === 'poule_pondeuse') {
            calcResults = {
                ...calcResults,
                title: 'Bilan Poules Pondeuses',
                feedEstimate: feedEst ? `${feedEst.toLocaleString('fr-FR')} kg / jour` : 'N/A',
                eggEstimate: eggEst ? `${eggEst.toLocaleString('fr-FR')} œufs / jour` : 'N/A',
                layingRate: (!isNaN(eggs) && hasFlockSize) ? ((eggs / totalFlock) * 100).toFixed(1) : undefined,
                interpretation: 'Le taux de ponte est calculé sur la taille totale du lot. L\'uniformité des poulettes est vitale avant l\'entrée en ponte.',
            };
        } else {
            calcResults = {
                ...calcResults,
                title: 'Bilan Porcs (Engraissement)',
                feedEstimate: feedEst ? `${feedEst.toLocaleString('fr-FR')} kg / jour` : 'N/A',
                waterEstimate: waterEst ? `${waterEst.toLocaleString('fr-FR')} L / jour` : 'N/A',
                ic: (!isNaN(feed) && !isNaN(weight) && weight > 0) ? (feed / weight).toFixed(2) : undefined,
                gmq: (!isNaN(weight) && !isNaN(duration) && duration > 0) ? ((weight * 1000) / duration).toFixed(0) : undefined,
                interpretation: 'Le GMQ cible est de 750g à 850g/jour en engraissement. Un IC autour de 2.6 à 2.8 est optimal.',
            };
        }

        saveTempCalculation({ animalType: type, headCount: flockSize, results: calcResults });
        router.push('/calculator/result');
    };

    return (
        <SafeAreaView edges={["top", "bottom"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }} keyboardShouldPersistTaps="handled">
                    
                    {/* Header avec Retour et Bouton Réinitialiser */}
                    <View className="flex-row items-center justify-between mb-8">
                        <TouchableOpacity onPress={() => router.back()} className="flex-row items-center" hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                            <Feather name="arrow-left" size={20} color={isDark ? '#34d399' : '#059669'} />
                            <Text className="text-emerald-600 dark:text-emerald-400 font-semibold ml-2">Retour</Text>
                        </TouchableOpacity>

                        <TouchableOpacity 
                            onPress={handleResetAll} 
                            className="flex-row items-center bg-gray-200 dark:bg-gray-800 px-3 py-2 rounded-lg"
                        >
                            <Feather name="trash-2" size={16} color={isDark ? '#f87171' : '#ef4444'} />
                            <Text className="text-red-500 dark:text-red-400 text-sm font-semibold ml-2">Vider</Text>
                        </TouchableOpacity>
                    </View>

                    <Text className={`text-2xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Paramètres du lot
                    </Text>

                    {/* Taille du lot */}
                    <View className={`p-5 rounded-2xl shadow-sm mb-6 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                        <Text className={`font-bold mb-2 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>Taille totale du lot</Text>
                        <Text className={`text-xs mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Nécessaire pour estimer l'eau et l'aliment globaux.</Text>
                        <TextInput
                            className={`border rounded-xl p-4 text-base ${isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                            keyboardType="numeric" 
                            placeholder="Ex: 5000"
                            placeholderTextColor={isDark ? '#6b7280' : '#9ca3af'}
                            value={flockSize} 
                            onChangeText={setFlockSize}
                        />
                    </View>

                    {/* Saisie ergonomique des pesées */}
                    <View className={`p-5 rounded-2xl shadow-sm mb-6 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                        <View className="flex-row justify-between items-center mb-2">
                            <Text className={`font-bold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>Échantillon de pesée (kg)</Text>
                            <Text className={`text-xs font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                                {weightsList.length} sujet(s) pesé(s)
                            </Text>
                        </View>
                        <Text className={`text-xs mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Entrez le poids d'un sujet et appuyez sur "+" pour l'ajouter au calcul d'uniformité.</Text>
                        
                        <View className="flex-row items-center mb-4 space-x-2">
                            <TextInput
                                className={`flex-1 border rounded-xl p-3 text-base ${isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                                keyboardType="numeric" 
                                placeholder="Poids (ex: 1.25)"
                                placeholderTextColor={isDark ? '#6b7280' : '#9ca3af'}
                                value={currentWeight} 
                                onChangeText={setCurrentWeight}
                                onSubmitEditing={handleAddWeight}
                                blurOnSubmit={false} 
                            />
                            <TouchableOpacity 
                                onPress={handleAddWeight}
                                className="w-12 h-12 ml-2 bg-emerald-600 rounded-xl items-center justify-center"
                            >
                                <Feather name="plus" size={24} color="white" />
                            </TouchableOpacity>
                        </View>

                        {weightsList.length > 0 && (
                            <View className="flex-row flex-wrap mt-2">
                                {weightsList.map((weight, index) => (
                                    <View 
                                        key={index} 
                                        className={`flex-row items-center rounded-full px-3 py-1 mr-2 mb-2 border ${
                                            isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-100 border-gray-200'
                                        }`}
                                    >
                                        <Text className={`text-sm mr-2 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>
                                            {weight}
                                        </Text>
                                        <TouchableOpacity onPress={() => handleRemoveWeight(index)} hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
                                            <Feather name="x-circle" size={16} color={isDark ? '#f87171' : '#ef4444'} />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>

                    {/* Autres performances */}
                    <View className={`p-5 rounded-2xl shadow-sm mb-8 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                        <Text className={`font-bold mb-4 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>Indicateurs de Performance</Text>
                        
                        {type !== 'poule_pondeuse' && (
                            <View className="flex-row mb-4">
                                <View className="flex-1 pr-2">
                                    <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Aliment cumulé (kg)</Text>
                                    <TextInput
                                        className={`border rounded-xl p-3 ${isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                                        keyboardType="numeric" placeholder="Ex: 450" placeholderTextColor="#9ca3af"
                                        value={feedConsumed} onChangeText={setFeedConsumed}
                                    />
                                </View>
                                <View className="flex-1 pl-2">
                                    <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Prise de poids globale (kg)</Text>
                                    <TextInput
                                        className={`border rounded-xl p-3 ${isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                                        keyboardType="numeric" placeholder="Ex: 280" placeholderTextColor="#9ca3af"
                                        value={weightGain} onChangeText={setWeightGain}
                                    />
                                </View>
                            </View>
                        )}

                        {type === 'porc' && (
                            <View className="mb-4">
                                <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Durée d'engraissement (jours)</Text>
                                <TextInput
                                    className={`border rounded-xl p-3 ${isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                                    keyboardType="numeric" placeholder="Ex: 90" placeholderTextColor="#9ca3af"
                                    value={days} onChangeText={setDays}
                                />
                            </View>
                        )}

                        {type === 'poule_pondeuse' && (
                            <View className="mb-4">
                                <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Œufs pondus (jour J)</Text>
                                <TextInput
                                    className={`border rounded-xl p-3 ${isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                                    keyboardType="numeric" placeholder="Ex: 4500" placeholderTextColor="#9ca3af"
                                    value={eggsProduced} onChangeText={setEggsProduced}
                                />
                            </View>
                        )}
                    </View>

                    <TouchableOpacity
                        onPress={handleCalculate}
                        disabled={!flockSize && weightsList.length === 0}
                        className={`rounded-xl py-4 items-center mb-6 ${(!flockSize && weightsList.length === 0) ? 'bg-gray-300 dark:bg-gray-700' : 'bg-emerald-600'}`}
                    >
                        <Text className={`font-bold text-lg ${(!flockSize && weightsList.length === 0) ? 'text-gray-500' : 'text-white'}`}>Générer le rapport</Text>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}