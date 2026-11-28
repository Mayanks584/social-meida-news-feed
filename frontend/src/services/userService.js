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

  async updateProfile(profileData) {
    const isFormData = profileData instanceof FormData;
    const response = await api.patch(API_ENDPOINTS.UPDATE_PROFILE, profileData, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
      timeout: isFormData ? 60000 : 10000,
    });
    return response.data?.data?.user;
  },

  async changePassword({ oldpassword, newpassword }) {
    const response = await api.post(API_ENDPOINTS.CHANGE_PASSWORD, {
      oldpassword,
      newpassword,
    });
    return response.data;
  },
};

