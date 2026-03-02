import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";

interface ButtonProps {
    title?: string;
    className?: string;
    disabled?: boolean;
    loading?: boolean;
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    onPress?: () => void;
    children?: React.ReactNode;
}

export default function Button({
    title,
    className,
    disabled = false,
    loading = false,
    variant = 'primary',
    onPress,
    children
}: ButtonProps) {
    const getVariantStyles = () => {
        switch (variant) {
            case 'primary':
                return {
                    gradient: ['#059669', '#047857'],
                    textColor: 'text-white',
                };
            case 'secondary':
                return {
                    gradient: ['#4B5563', '#374151'],
                    textColor: 'text-white',
                };
            case 'danger':
                return {
                    gradient: ['#EF4444', '#DC2626'],
                    textColor: 'text-white',
                };
            case 'ghost':
                return {
                    gradient: ['transparent', 'transparent'],
                    textColor: 'text-white',
                };
            default:
                return {
                    gradient: ['#059669', '#047857'] as [string, string],
                    textColor: 'text-white',
                };
        }
    }

    const {gradient, textColor} = getVariantStyles();

    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={disabled || loading}
            className={`overflow-hidden rounded-2xl ${disabled ? 'opacity-50' : ''} ${className}`}
            style={{
                elevation: 3
            }}
        >
            <LinearGradient 
                colors={(disabled ? ['#9CA3AF', '#687280'] : gradient) as [string, string]}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                className="px-4 py-3.5"
            >
                <View className="flex-row items-center justify-center">
                    {loading && (
                        <ActivityIndicator size="small" color="#ffffff" className="mr-2" />
                    )}
                    {children ? (children) : (<Text className={`text-center font-semibold ${textColor}`}>{title}</Text>)}
                </View>
            </LinearGradient>
        </TouchableOpacity>
    );
}
