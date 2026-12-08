import { api } from './api';
import { API_ENDPOINTS } from './apiContract';

export const feedService = {
  async getFeed({ type = 'for-you', cursor = null, limit = 10, signal } = {}) {
    const params = { type, limit };
    if (cursor) {
      params.cursor = cursor;
    }
    const response = await api.get(API_ENDPOINTS.FEED, {
      params,
      signal,
    });
    return response.data?.data || { posts: [], nextCursor: null, hasMore: false };
  },
};
