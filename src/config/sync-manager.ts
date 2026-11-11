import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import axiosInstance from './axios-config';

const QUEUE_KEY = '@offline_mutation_queue';

export interface QueuedRequest {
    id: string;
    method: 'post' | 'put' | 'delete';
    url: string;
    data?: any;
}

let isSyncing = false; // Verrou d'exécution en mémoire

export const addToSyncQueue = async (request: Omit<QueuedRequest, 'id'>) => {
    try {
        const existingQueueStr = await AsyncStorage.getItem(QUEUE_KEY);
        const queue: QueuedRequest[] = existingQueueStr ? JSON.parse(existingQueueStr) : [];
        
        // Assure que l'URL ne commence pas par un slash pour respecter la baseURL Axios
        const normalizedUrl = request.url.startsWith('/') ? request.url.slice(1) : request.url;
        
        queue.push({ ...request, url: normalizedUrl, id: `${Date.now()}_${Math.random().toString(36).substring(2, 9)}` });
        await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
        console.error("Erreur lors de l'enregistrement dans la file hors-ligne :", error);
    }
};

export const processSyncQueue = async () => {
    if (isSyncing) return; // Empêche deux exécutions concurrentes

    const state = await NetInfo.fetch();
    if (!state.isConnected || !state.isInternetReachable) return;

    isSyncing = true;
    try {
        const existingQueueStr = await AsyncStorage.getItem(QUEUE_KEY);
        if (!existingQueueStr) return;

        const queue: QueuedRequest[] = JSON.parse(existingQueueStr);
        if (queue.length === 0) return;

        const remainingQueue: QueuedRequest[] = [];

        for (const item of queue) {
            try {
                await axiosInstance({
                    method: item.method,
                    url: item.url,
                    data: item.data,
                });
            } catch (error: any) {
                // Si erreur 4xx (hors 408/429), abandonner car la requête est invalide
                // Si erreur serveur 5xx ou problème réseau, conserver dans la file
                if (!error.response || error.response.status >= 500 || error.response.status === 429) {
                    remainingQueue.push(item);
                }
            }
        }

        await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remainingQueue));
    } catch (err) {
        console.error("Erreur globale lors du traitement de la file :", err);
    } finally {
        isSyncing = false;
    }
};