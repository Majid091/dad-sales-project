import { getCookie } from "@/utils/helpers";
import axios, { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios";

const http: AxiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        Accept: "application/json",
        'Content-Type': 'application/json'
    },
    timeout: 10000,
    withCredentials: true,
});

// Add request interceptor for auth token (JWT or OAuth)
http.interceptors.request.use(
    (config) => {
        const token = getCookie("access_token") || '';
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        config.withCredentials = true;
        return config;
    },
    async (error: AxiosError) => Promise.reject(error)
);

// Add response interceptor for error handling
http.interceptors.response.use(
    (response: AxiosResponse) => {
        return response;
    },
    async (error: AxiosError) => {
        const status = error?.response?.status;
        const requestUrl = error.config?.url;
        if (status === 401) {
            window.location.href = "/signin";
        }
        return Promise.reject(error);
    }
);

export default http;
