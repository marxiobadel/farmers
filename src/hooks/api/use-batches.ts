// src/hooks/api/useBatches.ts
import axiosInstance from '@/config/axios-config';
import { addToSyncQueue } from '@/config/sync-manager';
import { Batch, DailyRecord, PaginatedResponse, WeighingSession } from '@/types';
import NetInfo from '@react-native-community/netinfo';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';

export function useBatch(id: string) {
    return useQuery({
        queryKey: ['batch', id],
        queryFn: async () => {
            const { data } = await axiosInstance.get<Batch>(`batches/${id}`);
            return data;
        },
        enabled: !!id,
    });
}

export function useBatchRecords(batchId: string) {
    return useInfiniteQuery({
        queryKey: ['batch-records', batchId],
        queryFn: async ({ pageParam = 1 }) => {
            const { data } = await axiosInstance.get<PaginatedResponse<DailyRecord>>(
                `batches/${batchId}/dailyRecords?page=${pageParam}`
            );
            return data;
        },
        // React Query v5 exige un initialPageParam
        initialPageParam: 1, 
        // Logique pour déterminer la page suivante basée sur les métadonnées de Laravel
        getNextPageParam: (lastPage) => {
            if (lastPage.meta.current_page < lastPage.meta.last_page) {
                return lastPage.meta.current_page + 1;
            }
            return undefined; // Plus de pages à charger
        },
        enabled: !!batchId,
    });
}

export function useDeleteBatchRecord(batchId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (recordId: number) => {
            const state = await NetInfo.fetch();
            
            // SI HORS LIGNE : Sauvegarde en local
            if (!state.isConnected) {
                await addToSyncQueue({ 
                    method: 'delete', 
                    url: `/dailyRecords/${recordId}` 
                });
                return { offline: true };
            }

            // SI EN LIGNE
            const { data } = await axiosInstance.delete(`dailyRecords/${recordId}`);
            return data;
        },
        onSuccess: (response) => {
            if (response?.offline) {
                Alert.alert(
                    "Mode Hors Ligne", 
                    "La suppression a été mise en attente. Elle sera effective au retour d'internet."
                );

                return;
            }

            queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
            queryClient.invalidateQueries({ queryKey: ['batch-records', batchId] });
        },
    });
}

export function useCreateBatchRecord(batchId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (recordData: Partial<DailyRecord>) => {
            const state = await NetInfo.fetch();
            
            // SI HORS LIGNE : On sauvegarde localement
            if (!state.isConnected) {
                await addToSyncQueue({ method: 'post', url: `/batches/${batchId}/dailyRecords`, data: recordData });
                return { offline: true, data: recordData }; // Retourne un faux succès pour ne pas bloquer l'UI
            }
            
            // SI EN LIGNE : On envoie normalement
            const { data } = await axiosInstance.post(`batches/${batchId}/dailyRecords`, recordData);
            return data;
        },
        onSuccess: (response) => {
            if (response?.offline) {
                Alert.alert(
                    "Mode Hors Ligne", 
                    "Le relevé a été sauvegardé dans le téléphone. Il sera envoyé automatiquement au retour d'internet."
                );

                return;
            }

            queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
            queryClient.invalidateQueries({ queryKey: ['batch-records', batchId] });
        },
    });
}

export function useBatchRecord(batchId: string, recordId: string) {
    return useQuery({
        queryKey: ['batch-record', batchId, recordId],
        queryFn: async () => {
            const { data } = await axiosInstance.get<{data: DailyRecord}>(`batches/${batchId}/dailyRecords/${recordId}`);
            // Gère le cas où Laravel renvoie les données enveloppées dans 'data' (Resource)
            return data.data || data; 
        },
        enabled: !!batchId && !!recordId,
    });
}

export function useUpdateBatchRecord(batchId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ recordId, recordData }: { recordId: string, recordData: Partial<DailyRecord> }) => {
            const state = await NetInfo.fetch();
            
            // SI HORS LIGNE : Sauvegarde en local
            if (!state.isConnected) {
                await addToSyncQueue({ 
                    method: 'put', 
                    url: `/batches/${batchId}/dailyRecords/${recordId}`, 
                    data: recordData 
                });
                return { offline: true };
            }

            // SI EN LIGNE
            const { data } = await axiosInstance.put(`batches/${batchId}/dailyRecords/${recordId}`, recordData);
            return data;
        },
        onSuccess: (response, variables) => {
            if (response?.offline) {
                Alert.alert(
                    "Mode Hors Ligne", 
                    "La modification a été sauvegardée. Elle sera envoyée au retour d'internet."
                );

                return;
            }
            // Invalider le cache pour forcer le rafraîchissement au retour du réseau
            queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
            queryClient.invalidateQueries({ queryKey: ['batch-records', batchId] });
            queryClient.invalidateQueries({ queryKey: ['batch-record', batchId, variables.recordId] });
        },
    });
}

export function useBatchWeighings(batchId: string) {
    return useInfiniteQuery({
        queryKey: ['batch-weighings', batchId],
        queryFn: async ({ pageParam = 1 }) => {
            const { data } = await axiosInstance.get(
                `batches/${batchId}/weighingSessions?page=${pageParam}`
            );
            return data;
        },
        initialPageParam: 1,
        getNextPageParam: (lastPage: any) => {
            if (lastPage.meta && lastPage.meta.current_page < lastPage.meta.last_page) {
                return lastPage.meta.current_page + 1;
            }
            return undefined;
        },
        enabled: !!batchId,
    });
}

export function useBatchWeighing(batchId: string, weighingId: string) {
    return useQuery({
        queryKey: ['batch-weighing', batchId, weighingId],
        queryFn: async () => {
            const { data } = await axiosInstance.get<{data: WeighingSession}>(`batches/${batchId}/weighingSessions/${weighingId}`);
            return data.data || data; 
        },
        enabled: !!batchId && !!weighingId,
    });
}

export function useCreateBatchWeighing(batchId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (payload: any) => {
            const state = await NetInfo.fetch();
            
            if (!state.isConnected) {
                await addToSyncQueue({ method: 'post', url: `/batches/${batchId}/weighingSessions`, data: payload });
                return { offline: true };
            }

            const { data } = await axiosInstance.post(`batches/${batchId}/weighingSessions`, payload);
            return data;
        },
        onSuccess: (response) => {
            if (response?.offline) {
                Alert.alert(
                    "Mode Hors Ligne", 
                    "La pesée a été sauvegardée dans le téléphone. Elle sera envoyée automatiquement au retour d'internet."
                );

                return;
            }
            queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
            queryClient.invalidateQueries({ queryKey: ['batch-weighings', batchId] });
        },
    });
}

export function useUpdateBatchWeighing(batchId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ weighingId, payload }: { weighingId: string, payload: any }) => {
            const state = await NetInfo.fetch();

            // SI HORS LIGNE
            if (!state.isConnected) {
                await addToSyncQueue({ 
                    method: 'put', 
                    url: `/batches/${batchId}/weighingSessions/${weighingId}`, 
                    data: payload 
                });
                return { offline: true };
            }

            // SI EN LIGNE
            const { data } = await axiosInstance.put(`batches/${batchId}/weighingSessions/${weighingId}`, payload);
            return data;
        },
        onSuccess: (response, variables) => {
            if (response?.offline) {
                Alert.alert(
                    "Mode Hors Ligne", 
                    "La modification a été mise en attente de synchronisation."
                );

                return;
            }

            queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
            queryClient.invalidateQueries({ queryKey: ['batch-weighings', batchId] });
            queryClient.invalidateQueries({ queryKey: ['batch-weighing', batchId, variables.weighingId] });
        },
    });
}

export function useDeleteBatchWeighing(batchId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (weighingId: number) => {
            const state = await NetInfo.fetch();

            // SI HORS LIGNE
            if (!state.isConnected) {
                await addToSyncQueue({ 
                    method: 'delete', 
                    url: `/weighingSessions/${weighingId}` 
                });
                return { offline: true };
            }

            // SI EN LIGNE
            const { data } = await axiosInstance.delete(`weighingSessions/${weighingId}`);
            return data;
        },
        onSuccess: (response) => {
            if (response?.offline) {
                Alert.alert(
                    "Mode Hors Ligne", 
                    "La suppression de la pesée sera effectuée dès le retour d'internet."
                );

                return;
            }

            queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
            queryClient.invalidateQueries({ queryKey: ['batch-weighings', batchId] });
        },
    });
}