/**
 * Exact API Contract matching backend/src/routes/*.js and backend/src/controller/*.js
 * Base URL: VITE_API_BASE_URL (default: http://localhost:8000/api/v1)
 *
 * Standard response envelope:
 *   { statusCode: number, data: any, message: string, success: boolean }
 */

export const API_ENDPOINTS = {
  // Auth & Users (/api/v1/users)
  REGISTER: '/users/register',
  LOGIN: '/users/login',
  LOGOUT: '/users/logout',
  CURRENT_USER: '/users/current-user',
  UPDATE_PROFILE: '/users/profile',
  CHANGE_PASSWORD: '/users/changepassword',
  PROFILE: (id) => `/users/profile/${id}`,
  SUGGESTED_USERS: '/users/suggested',
  SEARCH_USERS: '/users/search',
  TOGGLE_FOLLOW: (userId) => `/users/${userId}/follow`,
  FOLLOWERS: (userId) => `/users/${userId}/followers`,
  FOLLOWING: (userId) => `/users/${userId}/following`,

  // Posts & Feed (/api/v1/posts)
  FEED: '/posts/feed',
  POSTS: '/posts',
  POST_DETAIL: (id) => `/posts/${id}`,

  // Comments (/api/v1/posts/:postId/comments & /api/v1/comments/:commentId)
  COMMENTS: (postId) => `/posts/${postId}/comments`,
  COMMENT_DETAIL: (postId, commentId) => `/posts/${postId}/comments/${commentId}`,
  COMMENT_BY_ID: (commentId) => `/comments/${commentId}`,

  // Likes (/api/v1/likes)
  TOGGLE_LIKE: '/likes/toggle',
  LIKED_POSTS: '/likes/posts',
  LIKES_BY_TARGET: (targetType, targetId) => `/likes/${targetType}/${targetId}`,

  // Notifications (/api/v1/notifications)
  NOTIFICATIONS: '/notifications',
  NOTIFICATIONS_UNREAD_COUNT: '/notifications/unread-count',
  NOTIFICATION_READ: (id) => `/notifications/${id}/read`,
  NOTIFICATIONS_READ_ALL: '/notifications/read-all',
  NOTIFICATION_DELETE: (id) => `/notifications/${id}`,
};
