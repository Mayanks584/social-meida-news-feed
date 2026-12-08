import { api } from './api';
import { API_ENDPOINTS } from './apiContract';

export const interactionService = {
  async toggleLike(targetId, targetType = 'post') {
    const response = await api.post(API_ENDPOINTS.TOGGLE_LIKE, {
      targetId,
      targetType,
    });
    return response.data?.data;
  },

  async getLikedPosts({ page = 1, limit = 20 } = {}) {
    const response = await api.get(API_ENDPOINTS.LIKED_POSTS, {
      params: { page, limit },
    });
    return response.data?.data || { posts: [], pagination: { page, limit, totalCount: 0, hasMore: false } };
  },

  async getLikesByTarget(targetType, targetId, { page = 1, limit = 20 } = {}) {
    const response = await api.get(API_ENDPOINTS.LIKES_BY_TARGET(targetType, targetId), {
      params: { page, limit },
    });
    return response.data?.data;
  },

  async getComments(postId, options = {}) {
    const params =
      typeof options === 'number'
        ? { page: options, limit: 50 }
        : {
            page: options.page ?? 1,
            limit: options.limit ?? 50,
            ...(options.parentCommentId !== undefined
              ? { parentCommentId: options.parentCommentId }
              : {}),
          };

    const response = await api.get(API_ENDPOINTS.COMMENTS(postId), { params });
    return response.data?.data || [];
  },

  async addComment(postId, content, parentCommentId = null) {
    const response = await api.post(API_ENDPOINTS.COMMENTS(postId), {
      content,
      parentCommentId,
    });
    return response.data?.data;
  },

  async updateComment(postId, commentId, content) {
    const endpoint = postId
      ? API_ENDPOINTS.COMMENT_DETAIL(postId, commentId)
      : API_ENDPOINTS.COMMENT_BY_ID(commentId);
    const response = await api.patch(endpoint, { content });
    return response.data?.data;
  },

  async deleteComment(postId, commentId) {
    const endpoint = postId
      ? API_ENDPOINTS.COMMENT_DETAIL(postId, commentId)
      : API_ENDPOINTS.COMMENT_BY_ID(commentId);
    const response = await api.delete(endpoint);
    return response.data?.data;
  },

  async toggleFollow(userId) {
    const response = await api.post(API_ENDPOINTS.TOGGLE_FOLLOW(userId));
    return response.data?.data;
  },
};
