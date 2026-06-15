import axios from 'axios';
import { useAuthStore } from '../store/auth';

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';
export const api = axios.create({ baseURL: `${baseURL}/api`, timeout: 15_000 });

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const store = useAuthStore.getState();
      if (!store.refreshToken) { store.logout(); return Promise.reject(error); }
      if (!refreshing) {
        refreshing = axios
          .post(`${baseURL}/api/auth/refresh`, { refreshToken: store.refreshToken })
          .then((r) => { store.setTokens(r.data.accessToken, r.data.refreshToken); return r.data.accessToken as string; })
          .catch(() => { store.logout(); return null; })
          .finally(() => { refreshing = null; });
      }
      const newToken = await refreshing;
      if (newToken) { original.headers.Authorization = `Bearer ${newToken}`; return api(original); }
    }
    return Promise.reject(error);
  },
);

export const assetUrl = (path?: string | null) =>
  path ? (path.startsWith('http') ? path : `${baseURL}${path}`) : undefined;
