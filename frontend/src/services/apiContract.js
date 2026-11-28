/**
 * API Contract Documentation for Backend Developers
 * 
 * Base URL: http://localhost:8000/api/v1
 * 
 * 1. Auth & Users:
 *    POST /users/register       - Body: { username, email, password, name } -> { success: true, data: { user } }
 *    POST /users/login          - Body: { email|username, password }        -> { success: true, data: { user, accessToken } }
 *    POST /users/logout         - Headers: Bearer <token>                   -> { success: true }
 *    GET  /users/current-user   - Headers: Bearer <token>                   -> { success: true, data: { user } }
 *    GET  /users/profile/:id    - Headers: Bearer <token>                   -> { success: true, data: { user, stats } }
 *    GET  /users/suggested      - Returns array of recommended accounts    -> { success: true, data: [ { _id, username, name, avatarUrl, bio } ] }
 * 
 * 2. Posts & Feeds:
 *    GET  /posts/feed?type=for-you&cursor=<id>&limit=10
 *    GET  /posts/feed?type=following&cursor=<id>&limit=10
 *         -> Expected Response:
 *         {
 *           "success": true,
 *           "data": {
 *             "posts": [
 *               {
 *                 "_id": "6735a...",
 *                 "authorId": {
 *                   "_id": "6735...",
 *                   "username": "johndoe",
 *                   "name": "John Doe",
 *                   "avatarUrl": "https://..."
 *                 },
 *                 "content": "Exploring the new platform!",
 *                 "media": ["https://...", "https://..."],
 *                 "likeCount": 12,
 *                 "commentCount": 3,
 *                 "isLiked": false,
 *                 "isBookmarked": false,
 *                 "createdAt": "2026-11-17T12:00:00.000Z"
 *               }
 *             ],
 *             "nextCursor": "6735a...",
 *             "hasMore": true
 *           }
 *         }
 * 
 *    POST /posts                - Multipart/Form-Data or JSON: { content, media } -> { success: true, data: post }
 *    DELETE /posts/:id          - Headers: Bearer <token>                         -> { success: true }
 * 
 * 3. Interactions:
 *    POST /likes/toggle         - Body: { targetId, targetType: "post"|"comment" } -> { success: true, data: { isLiked, likeCount } }
 *    POST /posts/:id/comments   - Body: { content, parentCommentId? }              -> { success: true, data: comment }
 *    GET  /posts/:id/comments   - Query: page, limit                              -> { success: true, data: [comments] }
 *    POST /users/:id/follow     - Toggle follow user                              -> { success: true, data: { isFollowing } }
 * 
 * 4. Explore & Search:
 *    GET  /search/posts?q=...   - Full text search query
 *    GET  /search/users?q=...   - User search query
 *    GET  /explore/trending     - Returns list of trending hashtags/topics -> { success: true, data: [ { tag, count } ] }
 */

export const API_ENDPOINTS = {
  REGISTER: '/users/register',
  LOGIN: '/users/login',
  LOGOUT: '/users/logout',
  CURRENT_USER: '/users/current-user',
  UPDATE_PROFILE: '/users/profile',
  CHANGE_PASSWORD: '/users/changepassword',
  PROFILE: (id) => `/users/profile/${id}`,
  SUGGESTED_USERS: '/users/suggested',
  FEED: '/users/feed',
  POSTS: '/users/post',
  POST_DETAIL: (id) => `/users/posts/${id}`,
  TOGGLE_LIKE: '/likes/toggle',
  COMMENTS: (postId) => `/posts/${postId}/comments`,
  TOGGLE_FOLLOW: (userId) => `/users/${userId}/follow`,
  TRENDING: '/explore/trending',
  SEARCH_POSTS: '/search/posts',
  SEARCH_USERS: '/users/search',
  NOTIFICATIONS: '/notifications',
  BOOKMARKS: '/bookmarks',
};

