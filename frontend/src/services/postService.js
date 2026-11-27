import { api } from './api';
import { API_ENDPOINTS } from './apiContract';

export const postService = {
  async createPost(postData) {
    // Supports FormData for multipart media or standard JSON payload
    const isFormData = postData instanceof FormData;
    const response = await api.post(API_ENDPOINTS.POSTS, postData, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
      timeout: isFormData ? 180000 : 10000,
    });
    return response.data?.data;
  },

  async getPost(postId) {
    const response = await api.get(API_ENDPOINTS.POST_DETAIL(postId));
    return response.data?.data;
  },

  async deletePost(postId) {
    const response = await api.delete(API_ENDPOINTS.POST_DETAIL(postId));
    return response.data;
  },
};

