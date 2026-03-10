import axiosInstance from "@/config/axios-config";
import { useStorageState } from "@/hooks/use-storage-state";
import { AuthContextType, User } from "@/types";
import axios from "axios";
import { router } from "expo-router";
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo } from "react";

const AuthContext = createContext<AuthContextType>({
    signIn: () => null,
    signOut: () => null,
    session: null,
    user: null,
    isLoading: false,
    updateUser: async () => { }
});

export function useSession() {
    const value = useContext(AuthContext);

    if (process.env.NODE_ENV !== 'production') {
        if (!value) {
            throw new Error('useSession must be wrapped in a <SessionProvider>');
        }
    }

    return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
    const [[isLoading, session], setSession] = useStorageState('session');
    const [[, user], setUser] = useStorageState('user');

    const handleSignOut = async () => {
        try {
            if (session) {
                await axiosInstance.post('logout', null, {
                    headers: { Authorization: `Bearer ${session}` }
                });
            }
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            // This ensures the user is logged out locally even if the network fails
            setSession(null);
            setUser(null);
            router.replace('/login');
        }
    };

    const loadUserInfo = async (token: string) => {
        try {
            const response = await axiosInstance.get('user', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setUser(JSON.stringify(response.data));
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                setSession(null);
                setUser(null);
                router.replace('/login');

                console.log("Un problème d'authentification", error);
            } else {
                console.log('Error fetching user info:', error);
            }
        }
    };

    useEffect(() => {
        if (session) {
            loadUserInfo(session);
        }
    }, [session]);

    const parsedUser = useMemo(() => {
        if (!user) return null;
        try {
            return JSON.parse(user);
        } catch (error) {
            console.log('Failed to parse user data:', error);
            return null;
        }
    }, [user]);

    const handleUpdateUser = useCallback(async (userData: any) => {
        try {
            await setUser(JSON.stringify(userData));
        } catch (error) {
            console.error('Failed to update user:', error);
            throw error;
        }
    }, [setUser]);

    const handleSignIn = useCallback(async (token: string, userData: User) => {
        try {
            // Exécuter les deux promesses simultanément
            await Promise.all([
                setSession(token),
                setUser(JSON.stringify(userData))
            ]);
        } catch (error) {
            console.error('Failed to sign in:', error);
            throw error;
        }
    }, [setSession, setUser]);

    const contextValue = useMemo(() => ({
        signIn: handleSignIn,
        signOut: handleSignOut,
        session,
        user: parsedUser,
        isLoading,
        updateUser: handleUpdateUser
    }), [handleSignIn, handleSignOut, session, parsedUser, isLoading, handleUpdateUser]);

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
}