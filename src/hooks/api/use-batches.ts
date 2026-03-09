// src/hooks/api/useBatches.ts
import axiosInstance from '@/config/axios-config';
import { Batch, DailyRecord, PaginationMeta, WeighingSession } from '@/types';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Interface pour typer la réponse paginée de Laravel
export interface PaginatedResponse<T> {
    data: T[];
    meta: PaginationMeta;
}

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
            const { data } = await axiosInstance.delete(`dailyRecords/${recordId}`);
            return data;
        },
        onSuccess: () => {
            // Invalider la requête de la liste pour forcer React Query 
            // à re-télécharger les données et faire disparaître l'élément supprimé
            queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
            queryClient.invalidateQueries({ queryKey: ['batch-records', batchId] });
        },
    });
}

export function useCreateBatchRecord(batchId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        // On accepte un objet partiel contenant les données du formulaire
        mutationFn: async (recordData: Partial<DailyRecord>) => {
            const { data } = await axiosInstance.post(`batches/${batchId}/dailyRecords`, recordData);
            return data;
        },
        onSuccess: () => {
            // Rafraîchir la liste des relevés après une création réussie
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
            const { data } = await axiosInstance.put(`batches/${batchId}/dailyRecords/${recordId}`, recordData);
            return data;
        },
        onSuccess: (_, variables) => {
            // Rafraîchir la liste et le détail du relevé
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
        mutationFn: async (weighingData: Partial<WeighingSession>) => {
            const { data } = await axiosInstance.post(`batches/${batchId}/weighingSessions`, weighingData);
            return data;
        },
        onSuccess: () => {
            // Rafraîchir la liste des pesées après une création réussie
            queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
            queryClient.invalidateQueries({ queryKey: ['batch-weighings', batchId] });
        },
    });
}

export function useUpdateBatchWeighing(batchId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ weighingId, payload }: { weighingId: string, payload: any }) => {
            const { data } = await axiosInstance.put(`/batches/${batchId}/weighingSessions/${weighingId}`, payload);
            return data;
        },
        onSuccess: (_, variables) => {
            // Rafraîchir la liste et les détails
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
            const { data } = await axiosInstance.delete(`batches/${batchId}/weighingSessions/${weighingId}`);
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
            queryClient.invalidateQueries({ queryKey: ['batch-weighings', batchId] });
        },
    });
}