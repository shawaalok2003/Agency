import axios from 'axios';

const getBaseApiUrl = (): string => {
    if (typeof window === 'undefined') {
        const internalUrl = process.env.SERVER_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        return internalUrl.trim().replace(/\/+$/, '');
    }
    if (process.env.NEXT_PUBLIC_API_URL) {
        return process.env.NEXT_PUBLIC_API_URL.trim().replace(/\/+$/, '');
    }
    return '/api';
};

export const api = axios.create({
    baseURL: getBaseApiUrl(),
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    if (typeof window === 'undefined' && config.baseURL?.startsWith('/')) {
        const internalUrl = process.env.SERVER_URL || 'http://localhost:4000';
        config.baseURL = internalUrl.trim().replace(/\/+$/, '');
    }

    if (typeof window !== 'undefined') {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (typeof window !== 'undefined' && error.response?.status === 401) {
            const url = String(error.config?.url || '');
            const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/google');
            const isClientPortal = window.location.pathname.startsWith('/client/access') || window.location.pathname.startsWith('/proposal/');
            if (!isAuthAttempt && !isClientPortal) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
            }
        }
        return Promise.reject(error);
    }
);

export const signOutUser = async () => {
    try {
        await api.post('/auth/logout');
    } catch {
        // Ignore network errors during logout cleanup
    }
    if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    }
};
