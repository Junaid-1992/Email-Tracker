import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_URL } from '../constants';

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach access token
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await SecureStore.getItemAsync('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — auto-refresh on 401
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = await SecureStore.getItemAsync('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
        await SecureStore.setItemAsync('accessToken', data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (_) {
        await SecureStore.deleteItemAsync('accessToken');
        await SecureStore.deleteItemAsync('refreshToken');
        // Emit logout event
        authEventEmitter.emit('logout');
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

// Simple event emitter for auth events
class AuthEventEmitter {
  private listeners: Record<string, (() => void)[]> = {};

  on(event: string, cb: () => void) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(cb);
  }

  off(event: string, cb: () => void) {
    this.listeners[event] = (this.listeners[event] || []).filter((l) => l !== cb);
  }

  emit(event: string) {
    (this.listeners[event] || []).forEach((cb) => cb());
  }
}

export const authEventEmitter = new AuthEventEmitter();

// ── Auth API ──────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; password: string }) =>
    api.post('/auth/register', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

// ── IMAP Accounts API ─────────────────────────────────────────────────────────
export const imapApi = {
  getAll: () => api.get('/imap-accounts').then((r) => r.data),
  create: (data: any) => api.post('/imap-accounts', data).then((r) => r.data),
  update: (id: string, data: any) => api.put(`/imap-accounts/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/imap-accounts/${id}`).then((r) => r.data),
  sync: (id: string) => api.post(`/imap-accounts/${id}/sync`).then((r) => r.data),
};

// ── Emails API ────────────────────────────────────────────────────────────────
export const emailApi = {
  getAll: (params?: any) => api.get('/emails', { params }).then((r) => r.data),
  getById: (id: string) => api.get(`/emails/${id}`).then((r) => r.data),
  send: (data: any) => api.post('/emails/send', data).then((r) => r.data),
  createManual: (data: any) => api.post('/emails/manual', data).then((r) => r.data),
  markRead: (id: string, isRead: boolean) =>
    api.put(`/emails/${id}/read`, { isRead }).then((r) => r.data),
  updateTags: (id: string, tags: string[]) =>
    api.put(`/emails/${id}/tags`, { tags }).then((r) => r.data),
  delete: (id: string) => api.delete(`/emails/${id}`).then((r) => r.data),
  getAttachmentUrl: (emailId: string, index: number) =>
    `${API_URL}/emails/${emailId}/attachments/${index}`,
};

// ── Notifications API ─────────────────────────────────────────────────────────
export const notificationsApi = {
  registerToken: (token: string) =>
    api.post('/notifications/register-token', { token }).then((r) => r.data),
  removeToken: (token: string) =>
    api.delete('/notifications/remove-token', { data: { token } }).then((r) => r.data),
};

export default api;
