import { api } from './api';
import { API_ENDPOINTS } from './apiContract';

export const authService = {
  async register({ username, name, email, password }) {
    const response = await api.post(API_ENDPOINTS.REGISTER, {
      username,
      name,
      email,
      password,
    });
    return response.data;
  },

  async login(credentials) {
    const response = await api.post(API_ENDPOINTS.LOGIN, credentials);
    const { accessToken, user } = response.data?.data || {};
    if (accessToken) {
      localStorage.setItem('accessToken', accessToken);
    }
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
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
    const user = response.data?.data?.user ?? null;
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    }
    return user;
  },
};
