// src/providers/query-provider.tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import React, { PropsWithChildren } from 'react';

// Configuration globale du client
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 60 * 24 * 7, // Le cache est conservé 7 jours en mémoire
      staleTime: 1000 * 60 * 5, // Les données sont considérées fraîches pendant 5 minutes
      retry: 2, // Retente 2 fois en cas d'échec réseau
      refetchOnWindowFocus: true,
      refetchOnReconnect: true, // Rafraîchit automatiquement au retour de la connexion
    },
  },
});

// Création du pont vers le stockage local de React Native
const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
});

export function QueryProvider({ children }: PropsWithChildren) {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister: asyncStoragePersister }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}