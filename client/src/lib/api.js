import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.response.use(
  res => res,
  err => {
    const isAuthRoute = window.location.pathname === '/login' || window.location.pathname === '/register';
    const isAuthCheck = err.config?.url === '/auth/me';
    if (err.response?.status === 401 && !isAuthRoute && !isAuthCheck) {
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
