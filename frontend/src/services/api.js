import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15000,
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');
        const { data } = await axios.post('/api/auth/refresh', { refreshToken });
        localStorage.setItem('accessToken', data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (_) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

// ── IMAP Accounts ────────────────────────────────────────────────────────────
export const imapApi = {
  getAll: () => api.get('/imap-accounts').then((r) => r.data),
  create: (data) => api.post('/imap-accounts', data).then((r) => r.data),
  update: (id, data) => api.put(`/imap-accounts/${id}`, data).then((r) => r.data),
  delete: (id) => api.delete(`/imap-accounts/${id}`).then((r) => r.data),
  sync: (id) => api.post(`/imap-accounts/${id}/sync`).then((r) => r.data),
};

// ── Emails ───────────────────────────────────────────────────────────────────
export const emailApi = {
  getAll: (params) => api.get('/emails', { params }).then((r) => r.data),
  getById: (id) => api.get(`/emails/${id}`).then((r) => r.data),
  send: (data) => api.post('/emails/send', data).then((r) => r.data),
  createManual: (data) => api.post('/emails/manual', data).then((r) => r.data),
  markRead: (id, isRead) => api.put(`/emails/${id}/read`, { isRead }).then((r) => r.data),
  updateTags: (id, tags) => api.put(`/emails/${id}/tags`, { tags }).then((r) => r.data),
  delete: (id) => api.delete(`/emails/${id}`).then((r) => r.data),
  getAttachmentUrl: (emailId, index) => `/api/emails/${emailId}/attachments/${index}`,
};

export default api;
