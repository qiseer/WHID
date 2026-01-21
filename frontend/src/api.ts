import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';

// ============ Types ============
export interface WorkLog {
    id: number;
    content: string;
    date: string;
    category: string;
    createdAt: string;
    updatedAt: string;
}

export interface User {
    id: number;
    username: string;
    settings?: Record<string, any>;
}

export interface AuthResponse {
    token: string;
    username: string;
}

export interface ExportResponse {
    year: number;
    month: number;
    logs: Record<string, WorkLog[]>;
}

export interface AIResponse {
    content: string;
}

export interface ApiError {
    error: string;
}

export interface Template {
    id: number;
    name: string;
    content: string;
}

// ============ API Client ============
class ApiClient {
    private instance: AxiosInstance;

    constructor(baseURL: string) {
        this.instance = axios.create({
            baseURL,
            timeout: 10000,
            headers: {
                'Content-Type': 'application/json',
            },
        });

        // Request interceptor - add auth token
        this.instance.interceptors.request.use(
            (config) => {
                const token = localStorage.getItem('token');
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
                return config;
            },
            (error) => Promise.reject(error)
        );

        // Response interceptor - handle errors
        this.instance.interceptors.response.use(
            (response) => response,
            (error) => {
                if (error.response?.status === 401) {
                    // Token expired or invalid
                    localStorage.removeItem('token');
                    localStorage.removeItem('username');
                    window.location.href = '/login';
                }
                return Promise.reject(error);
            }
        );
    }

    // Generic request methods
    async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
        const response: AxiosResponse<T> = await this.instance.get(url, config);
        return response.data;
    }

    async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
        const response: AxiosResponse<T> = await this.instance.post(url, data, config);
        return response.data;
    }

    async put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
        const response: AxiosResponse<T> = await this.instance.put(url, data, config);
        return response.data;
    }

    async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
        const response: AxiosResponse<T> = await this.instance.delete(url, config);
        return response.data;
    }
}

// Create API instance
const apiClient = new ApiClient('http://localhost:3000/api');

// ============ Auth API ============
export const authApi = {
    login: (username: string, password: string) =>
        apiClient.post<AuthResponse>('/auth/login', { username, password }),

    register: (username: string, password: string) =>
        apiClient.post<{ message: string }>('/auth/register', { username, password }),
};

// ============ Logs API ============
export const logsApi = {
    getAll: (start?: string, end?: string) =>
        apiClient.get<WorkLog[]>('/logs', { params: { start, end } }),

    create: (content: string, date: string, category?: string) =>
        apiClient.post<WorkLog>('/logs', { content, date, category }),

    update: (id: number, content: string, date?: string, category?: string) =>
        apiClient.put<WorkLog>(`/logs/${id}`, { content, date, category }),

    delete: (id: number) =>
        apiClient.delete<{ message: string }>(`/logs/${id}`),

    export: (year: number, month: number) =>
        apiClient.get<ExportResponse>('/logs/export', { params: { year, month } }),

    deleteBatch: (year: number, month?: number) =>
        apiClient.delete<{ message: string; count: number }>('/logs/batch', { data: { year, month } }),
};

// ============ AI API ============
export const aiApi = {
    generateSummary: (logs: WorkLog[], apiPassword: string, model?: string) =>
        apiClient.post<AIResponse>('/ai/generate', { logs, apiPassword, model }, { timeout: 120000 }), // 2 minutes

    generateSummaryStream: async (
        logs: WorkLog[],
        apiPassword: string,
        model: string | undefined,
        onChunk: (text: string) => void
    ) => {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:3000/api/ai/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ logs, apiPassword, model })
        });

        if (!response.ok) {
            throw new Error(response.statusText);
        }

        const reader = response.body?.getReader();
        if (!reader) return;

        const decoder = new TextDecoder();
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            onChunk(chunk);
        }
    }
};

// ============ User API (Settings) ============
export const userApi = {
    getSettings: () =>
        apiClient.get<Record<string, any>>('/user/settings'),

    updateSettings: (settings: Record<string, any>) =>
        apiClient.put<User>('/user/settings', { settings }),
};

// ============ Template API ============
export const templateApi = {
    getAll: () =>
        apiClient.get<Template[]>('/templates'),

    create: (name: string, content: string) =>
        apiClient.post<Template>('/templates', { name, content }),

    update: (id: number, name: string, content: string) =>
        apiClient.put<Template>(`/templates/${id}`, { name, content }),

    delete: (id: number) =>
        apiClient.delete<{ message: string }>(`/templates/${id}`),
};

// Export default for backward compatibility
export default apiClient;
