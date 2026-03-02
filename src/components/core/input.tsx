import { useTheme } from "@/context/theme-context";
import { Feather } from '@expo/vector-icons';
import { useState } from "react";
import { Text, TextInput, TextInputProps, TouchableOpacity, View } from "react-native";

interface InputProps extends TextInputProps {
    error?: string;
    disabled?: boolean;
}

export default function Input({
    value,
    placeholder,
    keyboardType,
    secureTextEntry,
    onChangeText,
    error = '',
    disabled = false,
    ...rest
}: InputProps) {
    const [isFocused, setIsFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    const isPasswordField = secureTextEntry;

    return (
        <View className="w-full mb-4">
            <View className="relative justify-center">
                <TextInput
                    {...rest}
                    className={`w-full h-14 border rounded-xl px-4 text-base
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