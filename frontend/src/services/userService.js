import { api } from './api';
import { API_ENDPOINTS } from './apiContract';

export const userService = {
  async getProfile(userId) {
    const response = await api.get(API_ENDPOINTS.PROFILE(userId));
    return response.data?.data;
  },

  async getSuggestedUsers() {
    const response = await api.get(API_ENDPOINTS.SUGGESTED_USERS);
    return response.data?.data || [];
  },

  async getTrending() {
    const response = await api.get(API_ENDPOINTS.TRENDING);
    return response.data?.data || [];
  },

  async searchPosts(query) {
    const response = await api.get(API_ENDPOINTS.SEARCH_POSTS, {
      params: { q: query },
    });
    return response.data?.data || [];
  },

  async searchUsers(query) {
    const response = await api.get(API_ENDPOINTS.SEARCH_USERS, {
      params: { q: query },
    });
    return response.data?.data || [];
  },
};

