// src/utils/api.js
import axios from 'axios';

/**
 * Mengambil URL dasar API backend secara dinamis:
 * 1. Jika ada environment variable VITE_API_BASE_URL, gunakan itu.
 * 2. Di mode produksi, gunakan origin domain (Apache Reverse Proxy).
 * 3. Jika di browser (dev), arahkan ke hostname yang sama port 5000.
 * 4. Fallback ke http://localhost:5000.
 */
export const getApiBaseUrl = () => {
  if (import.meta.env?.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  // Di mode produksi (setelah npm run build), gunakan origin domain (Apache Reverse Proxy)
  if (import.meta.env?.PROD && typeof window !== 'undefined' && window.location) {
    return window.location.origin;
  }
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname } = window.location;
    return `${protocol}//${hostname}:5000`;
  }
  return 'http://localhost:5000';
};

export const API_BASE_URL = getApiBaseUrl();

/**
 * Helper untuk mengambil header Authorization dari localStorage
 */
export const getAuthHeaders = () => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('qc_auth_token');
    if (token) {
      return { Authorization: `Bearer ${token}` };
    }
  }
  return {};
};

// Global Axios Request Interceptor:
// Otomatis menyematkan Authorization Bearer token ke SEMUA request Axios jika user sudah login
axios.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('qc_auth_token');
      if (token && !config.headers?.Authorization) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);


