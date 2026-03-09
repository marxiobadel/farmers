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

// 1. Ajouter une requête à la file d'attente
export const addToSyncQueue = async (request: Omit<QueuedRequest, 'id'>) => {
    try {
        const existingQueueStr = await AsyncStorage.getItem(QUEUE_KEY);
        const queue: QueuedRequest[] = existingQueueStr ? JSON.parse(existingQueueStr) : [];
        
        queue.push({ ...request, id: Date.now().toString() });
        
        await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
        console.error("Erreur lors de la sauvegarde hors ligne :", error);
    }
};

// 2. Traiter la file d'attente (Synchroniser avec le serveur)
export const processSyncQueue = async () => {
    const state = await NetInfo.fetch();
    if (!state.isConnected) return; // Toujours hors ligne

    const existingQueueStr = await AsyncStorage.getItem(QUEUE_KEY);
    if (!existingQueueStr) return; // Rien à synchroniser

    const queue: QueuedRequest[] = JSON.parse(existingQueueStr);
    if (queue.length === 0) return;

    let remainingQueue: QueuedRequest[] = [];

    // On tente d'envoyer chaque requête stockée
    for (const item of queue) {
        try {
            await axiosInstance({
                method: item.method,
                url: item.url,
                data: item.data,
            });
            console.log(`[SYNC SUCCESS] Requête ${item.url} synchronisée !`);
        } catch (error: any) {
            console.error(`[SYNC ERROR] Échec pour ${item.url}`, error);
            
            // Si c'est une erreur de validation (4xx), on l'abandonne pour ne pas bloquer la file
            // Si c'est une erreur serveur (5xx) ou réseau, on la garde pour réessayer plus tard
            if (!error.response || error.response.status >= 500) {
                remainingQueue.push(item);
            }
        }
    }

    // Mettre à jour la file d'attente avec ce qui n'a pas pu être envoyé
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remainingQueue));
};