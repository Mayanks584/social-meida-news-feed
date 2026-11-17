import { api } from './api';
import { API_ENDPOINTS } from './apiContract';

export const feedService = {
  async getFeed({ type = 'for-you', cursor = null, limit = 10, signal }) {
    const response = await api.get(API_ENDPOINTS.FEED, {
      params: { type, cursor, limit },
      signal,
    });
    return response.data?.data || { posts: [], nextCursor: null, hasMore: false };
  },
};

