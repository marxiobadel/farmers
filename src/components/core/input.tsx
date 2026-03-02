import { useTheme } from "@/context/theme-context";
import { Feather, Ionicons } from '@expo/vector-icons';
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
}: InputProps) {
    const [isFocused, setIsFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const { currentTheme } = useTheme();

    const isPasswordField = secureTextEntry;

    return (
        <View className="w-full mb-4">
            <View className="relative">
                <TextInput
                    className={`w-full h-12 border rounded-lg px-3 pr-10 mb-1 ${currentTheme === 'dark' ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'
                        } ${isFocused ? 'border-primary' : currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-300'
                        } ${error ? 'border-red-500' : ''} ${disabled ? 'opacity-50' : ''}`}
                    value={value}
                    placeholder={placeholder}
                    placeholderTextColor={currentTheme === 'dark' ? "gray" : "#9CA3AF"}
                    keyboardType={keyboardType}
                    secureTextEntry={isPasswordField && !showPassword}
                    onChangeText={disabled ? undefined : onChangeText}
                    onFocus={() => !disabled && setIsFocused(true)}
                    onBlur={() => !disabled && setIsFocused(false)}
                    editable={!disabled}  // désactive la saisie
                />

                {isPasswordField && (
                    <TouchableOpacity
                        onPress={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-3"
                    >
                        <Feather
                            name={!showPassword ? 'eye-off' : 'eye'}
                            size={20}
                            color={currentTheme === 'dark' ? '#ccc' : '#555'}
                        />
                    </TouchableOpacity>
                )}
            </View>

            {!!error && (
                <View className="flex-row items-center space-x-2">
                    <Ionicons name="warning-outline" className="mr-2" size={14} color="red" />
                    <Text className="text-left text-red-500 text-sm">{error}</Text>
                </View>
            )}
        </View>
    );
}
