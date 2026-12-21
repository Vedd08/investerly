import axios from 'axios';

// Remove session tokens saved by earlier versions of the site. The session now
// lives in an HttpOnly cookie that JavaScript cannot read.
localStorage.removeItem('investerly_token');

const api = axios.create({
  // Same-origin by default: Vercel (and the Vite dev server) forward /api to
  // the backend, which keeps the session cookie first-party.
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
