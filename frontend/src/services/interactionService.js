import { api } from './api';
import { API_ENDPOINTS } from './apiContract';

export const interactionService = {
  async toggleLike(targetId, targetType = 'post') {
    const response = await api.post(API_ENDPOINTS.TOGGLE_LIKE, { targetId, targetType });
    return response.data?.data;
  },

  async getComments(postId, page = 1) {
    const response = await api.get(API_ENDPOINTS.COMMENTS(postId), {
      params: { page },
    });
    return response.data?.data || [];
  },

  async addComment(postId, content, parentCommentId = null) {
    const response = await api.post(API_ENDPOINTS.COMMENTS(postId), {
      content,
      parentCommentId,
    });
    return response.data?.data;
  },

  async toggleFollow(userId) {
    const response = await api.post(API_ENDPOINTS.TOGGLE_FOLLOW(userId));
    return response.data?.data;
  },
};

