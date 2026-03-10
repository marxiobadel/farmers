// src/hooks/api/useAuth.ts
import axiosInstance from "@/config/axios-config";
import { useSession } from "@/context/auth-context";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";

export function useLogin() {
    const { signIn } = useSession();

    return useMutation({
        mutationFn: async (credentials: Record<'email' | 'password', string>) => {
            const response = await axiosInstance.post('login', credentials);
            return response.data;
        },
        onSuccess: async (data) => {
            // Met à jour le contexte global en cas de succès
            await signIn(data.token, data.user);
            router.replace('/');
        },
    });
}