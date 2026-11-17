import { api } from './api';
import { API_ENDPOINTS } from './apiContract';

export const authService = {
  async register(data) {
    const response = await api.post(API_ENDPOINTS.REGISTER, data);
    return response.data;
  },

  async login(credentials) {
    const response = await api.post(API_ENDPOINTS.LOGIN, credentials);
    if (response.data?.data?.accessToken) {
      localStorage.setItem('accessToken', response.data.data.accessToken);
    }
    if (response.data?.data?.user) {
      localStorage.setItem('user', JSON.stringify(response.data.data.user));
    }
    return response.data;
  },

  async logout() {
    try {
      await api.post(API_ENDPOINTS.LOGOUT);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
    }
  },

  async getCurrentUser() {
    const response = await api.get(API_ENDPOINTS.CURRENT_USER);
    if (response.data?.data?.user) {
      localStorage.setItem('user', JSON.stringify(response.data.data.user));
    }
    return response.data?.data?.user;
  },
};

