import { api } from './api';
import { API_ENDPOINTS } from './apiContract';

export const userService = {
  async getProfile(userId) {
    const response = await api.get(API_ENDPOINTS.PROFILE(userId));
    return response.data?.data;
  },

  async updateProfile(profileData) {
    const isFormData = profileData instanceof FormData;
    const response = await api.patch(API_ENDPOINTS.UPDATE_PROFILE, profileData, {
      timeout: isFormData ? 60000 : 15000,
    });
    const updatedUser = response.data?.data?.user;
    if (updatedUser) {
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
    return updatedUser;
  },

  async changePassword({ oldpassword, newpassword }) {
    const response = await api.post(API_ENDPOINTS.CHANGE_PASSWORD, {
      oldpassword,
      newpassword,
    });
    return response.data;
  },

  async getSuggestedUsers(limit = 5) {
    const response = await api.get(API_ENDPOINTS.SUGGESTED_USERS, {
      params: { limit },
    });
    return response.data?.data || [];
  },

  async searchUsers(query) {
    const response = await api.get(API_ENDPOINTS.SEARCH_USERS, {
      params: { q: query },
    });
    return response.data?.data || [];
  },

  async getFollowers(userId, { page = 1, limit = 20 } = {}) {
    const response = await api.get(API_ENDPOINTS.FOLLOWERS(userId), {
      params: { page, limit },
    });
    return response.data?.data || { followers: [], pagination: { page, limit, totalCount: 0, hasMore: false } };
  },

  async getFollowing(userId, { page = 1, limit = 20 } = {}) {
    const response = await api.get(API_ENDPOINTS.FOLLOWING(userId), {
      params: { page, limit },
    });
    return response.data?.data || { following: [], pagination: { page, limit, totalCount: 0, hasMore: false } };
  },
};
