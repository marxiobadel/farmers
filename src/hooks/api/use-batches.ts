// src/hooks/api/useBatches.ts
import axiosInstance from '@/config/axios-config';
import { Batch } from '@/types';
import { useQuery } from '@tanstack/react-query';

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