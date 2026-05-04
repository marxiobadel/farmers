import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, type Route } from "expo-router";
import { Alert } from "react-native";

export const PRIMARY_COLOR = "#075a21";
const TEMP_DATA_KEY = '@agri_calc_temp_data';
const EXPIRATION_TIME_MS = 24 * 60 * 60 * 1000; // 24 heures en millisecondes

export const FARMING_TYPES = [
    { value: 'layer', label: 'Poules Pondeuses' },
    { value: 'broiler', label: 'Poulets de chair' },
    { value: 'pig', label: 'Porcs' },
];

export function currencyFormatter(
    amount: number,
    currency: string = 'XAF',
    locale: string = 'fr'
): string {
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency
    }).format(amount);
}

export function decimalFormatter(
    number: number,
    locale: string = 'fr',
    decimals: number = 2
): string {
    return new Intl.NumberFormat(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    }).format(number);
}

export function formatInteger(
    number: number,
    locale: string = 'fr'
): string {
    return new Intl.NumberFormat(locale, {
        maximumFractionDigits: 0
    }).format(number);
}

export const showAlertAndRedirect = (title: string, message: string, route: Route) => {
    Alert.alert(
        title,
        message,
        [
            {
                text: 'OK',
                onPress: () => {
                    router.push(route);
                },
            },
        ],
        { cancelable: false }
    );
};

export const formatName = (name: string): string => {
    if (!name) return '';

    // Séparer les mots et filtrer les vides
    const words = name
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (words.length === 1) {
        // Un seul mot : première lettre en majuscule
        return words[0][0].toUpperCase() + words[0].slice(1).toLowerCase();
    }

    // Deux mots max
    const firstWord = words[0][0].toUpperCase() + '.';
    const secondWord = words[1][0].toUpperCase() + words[1].slice(1).toLowerCase();

    return `${firstWord} ${secondWord}`;
};

export const calculateCurrentAge = (startDateString: string, initialAge: number) => {
    if (!startDateString) return initialAge || 0;

    const start = new Date(startDateString);
    const now = new Date();

    // On remet les heures à zéro pour comparer des jours entiers
    start.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);

    const diffInMs = now.getTime() - start.getTime();
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    // Si la date d'arrivée est dans le futur, on ne rajoute pas de jours négatifs
    return (initialAge || 0) + Math.max(0, diffInDays);
};

export const formatDateForDisplay = (dateString: string) => {
    if (!dateString) return "Sélectionner une date";
    const parts = dateString.split('-');
    if (parts.length !== 3) return dateString;
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
};

export const formatDate = (dateString?: string | null): string => {
    if (!dateString) return 'N/A';

    try {
        const date = new Date(dateString);

        // Vérifie si la date est valide
        if (isNaN(date.getTime())) return dateString;

        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0'); // Les mois commencent à 0
        const year = date.getFullYear();

        return `${day}/${month}/${year}`;
    } catch (error) {
        return dateString; // Fallback sécurisé en cas d'erreur
    }
};

export const saveTempCalculation = async (data: any) => {
    try {
        const payload = {
            data,
            timestamp: Date.now(),
        };
        await AsyncStorage.setItem(TEMP_DATA_KEY, JSON.stringify(payload));
    } catch (error) {
        console.error('Erreur lors de la sauvegarde temporaire', error);
    }
};

export const getTempCalculation = async () => {
    try {
        const jsonValue = await AsyncStorage.getItem(TEMP_DATA_KEY);
        if (jsonValue != null) {
            const payload = JSON.parse(jsonValue);
            const now = Date.now();
            // Vérifier si le temps a expiré
            if (now - payload.timestamp < EXPIRATION_TIME_MS) {
                return payload.data;
            } else {
                // Nettoyer si expiré
                await AsyncStorage.removeItem(TEMP_DATA_KEY);
                return null;
            }
        }
    } catch (error) {
        console.error('Erreur lors de la récupération des données', error);
    }
    return null;
};

export const clearTempCalculation = async () => {
    await AsyncStorage.removeItem(TEMP_DATA_KEY);
};