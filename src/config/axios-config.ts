import axios from 'axios';
import { router } from 'expo-router';
import * as SecureStorage from 'expo-secure-store';
import { API_BASE_URL } from './env';

const axiosInstance = axios.create({
    baseURL: `${API_BASE_URL}/api/`,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
    withCredentials: false
});

axiosInstance.interceptors.request.use(
    async (config) => {
        const token = await SecureStorage.getItemAsync('session');

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (error.response && error.response.status === 401) {
            await SecureStorage.deleteItemAsync('session');
            await SecureStorage.deleteItemAsync('user');

            router.replace('/login');
        }
        return Promise.reject(error);
    }
);

export default axiosInstance;