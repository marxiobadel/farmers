import { router, type Route } from "expo-router";
import { Alert } from "react-native";

export const PRIMARY_COLOR = "#075a21"; 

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
