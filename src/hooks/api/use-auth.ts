// src/hooks/api/useAuth.ts
import axiosInstance from "@/config/axios-config";
import { useSession } from "@/context/auth-context";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";

export function useLogin() {
    const { signIn } = useSession();

    return useMutation({
        mutationFn: async (credentials: Record<'email' | 'password', string>) => {
            const response = await axiosInstance.post('sign-in', credentials);
            return response.data;
        },
        onSuccess: async (data) => {
            // Met à jour le contexte global en cas de succès
            await signIn(data.token, data.user);
            router.replace('/');
        },
    });
}

export function useForgotPassword() {
    return useMutation({
        mutationFn: async (data: { email: string }) => {
            const response = await axiosInstance.post('forgot-password', data);
            return response.data;
        }
    });
}

export function useResetPassword() {
    return useMutation({
        mutationFn: async (data: Record<'email' | 'token' | 'password' | 'password_confirmation', string>) => {
            const response = await axiosInstance.post('reset-password', data);
            return response.data;
        }
    });
}