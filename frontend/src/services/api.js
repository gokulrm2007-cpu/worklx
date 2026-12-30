import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') : window.location.origin);

const readCookie = (name) => {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
};

// Keep access token in memory + session/local storage only for auth persistence (NOT app database data)
let accessTokenMem = null;

export const getAccessToken = () => {
  if (accessTokenMem) return accessTokenMem;
  return sessionStorage.getItem('wlx_access') || localStorage.getItem('wlx_access') || null;
};

export const setTokens = ({ accessToken, refreshToken, remember = true }) => {
  accessTokenMem = accessToken || null;
  if (accessToken) {
    if (remember) {
      localStorage.setItem('wlx_access', accessToken);
      sessionStorage.removeItem('wlx_access');
    } else {
      sessionStorage.setItem('wlx_access', accessToken);
      localStorage.removeItem('wlx_access');
    }
  }
  if (refreshToken) {
    if (remember) localStorage.setItem('wlx_refresh', refreshToken);
    else sessionStorage.setItem('wlx_refresh', refreshToken);
  }
};

export const clearTokens = () => {
  accessTokenMem = null;
  localStorage.removeItem('wlx_access');
  localStorage.removeItem('wlx_refresh');
  sessionStorage.removeItem('wlx_access');
  sessionStorage.removeItem('wlx_refresh');
};

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const csrf = readCookie('worklx_csrf');
  if (csrf) {
    config.headers['X-CSRF-Token'] = csrf;
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status === 401 &&
      !original?._retry &&
      !original?.url?.includes('/auth/login') &&
      !original?.url?.includes('/auth/refresh')
    ) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          const storedRefresh =
            localStorage.getItem('wlx_refresh') || sessionStorage.getItem('wlx_refresh');
          refreshPromise = axios
            .post(
              `${API_BASE_URL}/auth/refresh`,
              storedRefresh ? { refreshToken: storedRefresh } : {},
              {
                withCredentials: true,
                headers: readCookie('worklx_csrf')
                  ? { 'X-CSRF-Token': readCookie('worklx_csrf') }
                  : {},
              }
            )
            .finally(() => {
              refreshPromise = null;
            });
        }
        const { data } = await refreshPromise;
        if (data?.accessToken) {
          const remember = Boolean(localStorage.getItem('wlx_access') || localStorage.getItem('wlx_refresh'));
          setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken, remember });
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(original);
        }
      } catch {
        clearTokens();
      }
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || err?.message || fallback;

export default api;
