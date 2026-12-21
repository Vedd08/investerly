import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
});

// When the session ends mid-use, reload so the app shows the login screen
api.interceptors.response.use(undefined, (error) => {
  const url = error.config?.url || '';
  if (error.response?.status === 401 && !url.startsWith('/auth/')) {
    window.location.reload();
  }
  return Promise.reject(error);
});

export default api;
