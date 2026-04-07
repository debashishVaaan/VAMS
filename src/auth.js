import axios from 'axios';

const DJANGO_AUTH_PATHS = ['/auth/login/', '/auth/logout/', '/auth/me/'];

let axiosAuthSetup = false;

export function getAuthToken() {
  return localStorage.getItem('user-token');
}

export function getApiBaseUrl() {
  return localStorage.getItem('api') || '';
}

export function isDjangoApiRequest(url) {
  if (!url) {
    return false;
  }

  const apiBase = getApiBaseUrl();
  if (apiBase && url.startsWith(apiBase)) {
    return true;
  }

  return DJANGO_AUTH_PATHS.some((path) => url.includes(path));
}

export function buildAuthHeaders(headers = {}) {
  const token = getAuthToken();
  if (!token) {
    return headers;
  }

  return {
    ...headers,
    Authorization: `Bearer ${token}`,
  };
}

export function clearStoredAuth() {
  localStorage.removeItem('user-token');
  localStorage.removeItem('token_expires_at');
  localStorage.removeItem('username');
  localStorage.removeItem('role');
  localStorage.removeItem('role_rights');
  localStorage.removeItem('camera_access');
  localStorage.removeItem('page_access');
  localStorage.removeItem('temp_role_rights');
}

export function setupAxiosAuth() {
  if (axiosAuthSetup) {
    return;
  }

  axios.interceptors.request.use(
    (config) => {
      if (!isDjangoApiRequest(config.url || '')) {
        return config;
      }

      const token = getAuthToken();
      if (!token) {
        return config;
      }

      config.headers = {
        ...(config.headers || {}),
        Authorization: `Bearer ${token}`,
      };
      return config;
    },
    (error) => Promise.reject(error)
  );

  axios.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error?.response?.status;
      const url = error?.config?.url || '';
      const isLoginRequest = url.includes('/auth/login/');

      if (status === 401 && isDjangoApiRequest(url) && !isLoginRequest) {
        clearStoredAuth();
        if (window.location.pathname !== '/Login') {
          window.location.assign('/Login');
        }
      }

      return Promise.reject(error);
    }
  );

  axiosAuthSetup = true;
}
