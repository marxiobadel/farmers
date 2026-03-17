import axiosInstance from "@/config/axios-config";
import { useSession } from "@/context/auth-context";
import { Breed, Building, Faq, PaginatedResponse, Site } from "@/types";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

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

export function useSiteBuildings() {
    const { user } = useSession();
    // On suppose que l'API filtre déjà par le site de l'utilisateur connecté, 
    // ou qu'on doit passer le site_id. Adaptez l'URL si besoin.
    const siteId = user?.site?.id;

    return useInfiniteQuery({
        queryKey: ['site-buildings', siteId],
        queryFn: async ({ pageParam = 1 }): Promise<PaginatedResponse<Building>> => {
            const response = await axiosInstance.get(`/buildings?page=${pageParam}`);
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