import axiosInstance from "@/config/axios-config";
import { addToSyncQueue } from '@/config/sync-manager';
import { useSession } from "@/context/auth-context";
import { Breed, Building, Faq, PaginatedResponse, Site } from "@/types";
import NetInfo from '@react-native-community/netinfo';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";

export function useCurrentSite() {
    const { user } = useSession();

    return useQuery({
        // La clé de cache dépend de l'ID de l'utilisateur pour éviter les fuites de données entre comptes
        queryKey: ['site', user?.id], 
        queryFn: async (): Promise<Site> => {
            const response = await axiosInstance.get('my-site'); 
            return response.data;
        },
        // Si l'API échoue ou n'est pas encore prête, on peut utiliser les données de session comme secours (initialData)
        initialData: user?.site, 
        // Ne pas exécuter la requête si l'utilisateur n'est pas là
        enabled: !!user,
    });
}

export function useSites() {
    const { user } = useSession();

    return useInfiniteQuery({
        queryKey: ['sites_paginated', user?.id],
        queryFn: async ({ pageParam = 1 }) => {
            const response = await axiosInstance.get(`sites?page=${pageParam}`);
            
            return response.data; 
        },
        initialPageParam: 1,
        getNextPageParam: (lastPage) => {
            if (!lastPage) return undefined;

            const meta = lastPage.meta;
            
            if (meta?.current_page && meta?.last_page && meta.current_page < meta.last_page) {
                return meta.current_page + 1;
            }

            return undefined;
        },
        enabled: !!user,
    });
}

export function useSiteBuildings() {
    const { user } = useSession();
    // On suppose que l'API filtre déjà par le site de l'utilisateur connecté, 
    // ou qu'on doit passer le site_id. Adaptez l'URL si besoin.
    const siteId = user?.site?.id;

    return useInfiniteQuery({
        queryKey: ['site-buildings', siteId],
        queryFn: async ({ pageParam = 1 }): Promise<PaginatedResponse<Building>> => {
            const response = await axiosInstance.get(`buildings?page=${pageParam}`);
            return response.data;
        },
        initialPageParam: 1,
        getNextPageParam: (lastPage) => {
            // Si la page courante est inférieure à la dernière page, on retourne la page suivante
            if (lastPage.meta.current_page < lastPage.meta.last_page) {
                return lastPage.meta.current_page + 1;
            }
            // Sinon on retourne undefined pour indiquer qu'il n'y a plus de pages
            return undefined; 
        },
        enabled: !!user, // Ne lance la requête que si l'utilisateur est connecté
    });
}

export function useBuildingBreeds(buildingId?: number) {
    return useQuery({
        queryKey: ['building-breeds', buildingId],
        queryFn: async (): Promise<Breed[]> => {
            const response = await axiosInstance.get(`buildings/${buildingId}/breeds`);
            return response.data?.data || response.data || [];
        },
        enabled: !!buildingId, // Ne s'exécute que si l'ID du bâtiment est défini
    });
}

export function useFaqs() {
    return useQuery({
        queryKey: ['faqs'],
        queryFn: async (): Promise<Faq[]> => {
            const response = await axiosInstance.get('faqs');
    
            return response.data?.data || response.data || []; 
        }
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
            queryClient.invalidateQueries({ queryKey: ['weighings'] });
        },
    });
}

export function useWeighings(filters: { site_id?: string | number | null, building_id?: string | number | null, batch_id?: string | number | null }) {
    return useInfiniteQuery({
        queryKey: ['weighings', filters],
        queryFn: async ({ pageParam = 1 }) => {
            const params = new URLSearchParams();
            
            // Ajout des filtres
            if (filters.site_id) params.append('site_id', String(filters.site_id));
            if (filters.building_id) params.append('building_id', String(filters.building_id));
            if (filters.batch_id) params.append('batch_id', String(filters.batch_id));
            
            // Ajout de la page courante
            params.append('page', String(pageParam));
            
            const response = await axiosInstance.get(`weighings?${params.toString()}`);
            
            // On retourne tout l'objet (qui contient { data, meta }) pour la pagination
            return response.data;
        },
        initialPageParam: 1,
        getNextPageParam: (lastPage: any) => {
            if (!lastPage) return undefined;
            const meta = lastPage.meta || lastPage;
            
            if (meta?.current_page && meta?.last_page && meta.current_page < meta.last_page) {
                return meta.current_page + 1;
            }
            return undefined;
        },
    });
}

export function useDeleteWeighing() {
    const queryClient = useQueryClient();
    
    return useMutation({
        mutationFn: async (id: string | number) => {
            await axiosInstance.delete(`weighings/${id}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['weighings'] });
        }
    });
}