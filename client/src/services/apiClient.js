
import axios from 'axios';

const getApiBaseUrl = () => {
  if (
    typeof window !== 'undefined' &&
    window.location.hostname === 'localhost'
  ) {
    return 'http://localhost:5000/api';
  }

  return '/api';
};

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically attach the logged-in user's JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('nexusflow_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);
