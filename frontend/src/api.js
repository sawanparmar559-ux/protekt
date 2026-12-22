import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// One shared promise so parallel 401s trigger only one refresh call
let refreshPromise = null;

function refreshAccessToken() {
  const refresh = localStorage.getItem('refresh');
  if (!refresh) return Promise.reject(new Error('No refresh token'));

  if (!refreshPromise) {
    // Plain axios (not `api`) so this call skips our own interceptor
    refreshPromise = axios
      .post(`${BASE_URL}/auth/refresh/`, { refresh })
      .then((res) => {
        localStorage.setItem('access', res.data.access);
        if (res.data.refresh) {
          localStorage.setItem('refresh', res.data.refresh);
        }
        return res.data.access;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const isAuthCall =
      original?.url?.includes('/auth/login/') ||
      original?.url?.includes('/auth/refresh/');

    if (
      error.response?.status === 401 &&
      !original._retry &&
      !isAuthCall &&
      localStorage.getItem('access')
    ) {
      original._retry = true;
      try {
        const newAccess = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${newAccess}`;
        return api(original);
      } catch {
        // Refresh failed: session is over. Clear tokens and retry without
        // auth so public pages still work; protected pages go to login.
        localStorage.removeItem('access');
        localStorage.removeItem('refresh');
        delete original.headers.Authorization;

        
        // Never replay requests that change data. Send the user to login.
        if (original.method !== 'get') {
          window.location.href = '/login';
          return Promise.reject(error);
        }
        delete original.headers.Authorization;
        try {
          return await api(original);
        } catch (retryError) {
          if (retryError.response?.status === 401) {
            window.location.href = '/login';
          }
          return Promise.reject(retryError);
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;