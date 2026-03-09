import { useTheme } from "@/context/theme-context";
import { Feather } from '@expo/vector-icons';
import { ReactNode, useState } from "react";
import { Text, TextInput, TextInputProps, TouchableOpacity, View } from "react-native";

interface InputProps extends TextInputProps {
    label?: string;
    error?: string;
    disabled?: boolean;
    icon?: ReactNode;
    className?: string;
}

export default function Input({
    label,
    value,
    placeholder,
    keyboardType,
    secureTextEntry,
    onChangeText,
    error = '',
    disabled = false,
    icon,
    className = '',
    multiline = false, // <-- On récupère multiline des props
    ...rest
}: InputProps) {
    const [isFocused, setIsFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    const isPasswordField = secureTextEntry;

    return (
        <View className={`mb-4 ${className}`}>
            {label && (
                <Text className={`mb-1.5 ml-1 text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {label}
                </Text>
            )}

            <View className="relative justify-center">
                {icon && (
                    <View className={`absolute left-4 z-10 ${multiline ? 'top-4' : 'justify-center h-full'}`}>
                        {icon}
                    </View>
                )}

                <TextInput
                    {...rest}
                    multiline={multiline} // <-- On le passe au TextInput natif
                    textAlignVertical={multiline ? "top" : "center"} // <-- Aligne le texte en haut pour les zones de texte sur Android
                    className={`w-full border rounded-xl text-base
                        ${multiline ? 'min-h-[100px] py-4' : 'h-14'} /* Hauteur dynamique : h-14 si normal, 100px min si multiline */
                        ${icon ? 'pl-12' : 'pl-4'}
                        ${isPasswordField ? 'pr-12' : 'pr-4'}
                        ${isDark ? 'bg-gray-800 text-white border-gray-700' : 'bg-gray-50 text-gray-900 border-gray-200'}
                        ${isFocused ? 'border-emerald-600 bg-white dark:bg-gray-900' : ''}
                        ${error ? 'border-red-500' : ''} 
                        ${disabled ? 'opacity-50' : ''}
                    `}
                    value={value}
                    placeholder={placeholder}
                    placeholderTextColor={isDark ? "#9CA3AF" : "#9CA3AF"}
                    keyboardType={keyboardType}
                    secureTextEntry={isPasswordField && !showPassword}
                    onChangeText={disabled ? undefined : onChangeText}
                    onFocus={() => !disabled && setIsFocused(true)}
                    onBlur={() => !disabled && setIsFocused(false)}
                    editable={!disabled}
                />

                {isPasswordField && (
                    <TouchableOpacity
                        onPress={() => setShowPassword(!showPassword)}
                        className="absolute right-0 h-full px-4 justify-center"
                        disabled={disabled}
                    >
                        <Feather
                            name={showPassword ? 'eye-off' : 'eye'}
                            size={20}
                            color={isDark ? '#9CA3AF' : '#6B7280'}
                        />
                    </TouchableOpacity>
                )}
            </View>

            {!!error && (
                <Text className="text-red-500 text-sm mt-1.5 ml-1 font-medium">{error}</Text>
            )}
        </View>
    );
}