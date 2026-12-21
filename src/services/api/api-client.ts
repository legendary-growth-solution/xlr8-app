import axios from 'axios';
import { BASE_URL } from './endpoints';

export const authExpiredEvent = 'staff-auth-expired';

export function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('accessToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const createApiClient = () => {
  const api = axios.create({ baseURL: BASE_URL });

  api.interceptors.request.use((config) => {
    if (config.url !== '/api/auth/login') {
      config.headers.set(authHeaders());
    }
    return config;
  });

  api.interceptors.response.use(undefined, (error) => {
    if (
      [401, 422].includes(error.response?.status) &&
      error.config?.headers?.Authorization &&
      error.config.headers.Authorization === authHeaders().Authorization &&
      (error.response.status === 401 || error.config.url === '/api/auth/me')
    ) {
      localStorage.removeItem('accessToken');
      window.dispatchEvent(new Event(authExpiredEvent));
    }
    return Promise.reject(error);
  });

  return api;
};

export const apiClient = createApiClient();
