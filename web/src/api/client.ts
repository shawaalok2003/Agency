import axios from 'axios';

// Resolve base URL based on runtime environment:
// 1. In browser: use NEXT_PUBLIC_API_URL if configured, or default to relative '/api'
// 2. On server (SSR / Server Component): use bound internal SERVER_URL from Vercel services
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
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    // If executing in Node.js server environment, ensure URL points to bound SERVER_URL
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
        if (error.response?.status === 403 && error.response?.data?.error === 'Free Plan Limit Reached') {
            if (typeof window !== 'undefined') {
                alert(error.response.data.message);
            }
        }
        return Promise.reject(error);
    }
);
