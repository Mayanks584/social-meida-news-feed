import { api } from './api';
import { API_ENDPOINTS } from './apiContract';

export const notificationService = {
  async getNotifications({ page = 1, limit = 50, unread, type } = {}) {
    const params = { page, limit };
    if (unread !== undefined) {
      params.unread = String(Boolean(unread));
    }
    if (type) {
      params.type = type;
    }
    const response = await api.get(API_ENDPOINTS.NOTIFICATIONS, { params });
    return response.data?.data || [];
  },

  async getUnreadCount() {
    const response = await api.get(API_ENDPOINTS.NOTIFICATIONS_UNREAD_COUNT);
    return response.data?.data?.unreadCount ?? 0;
  },

  async markAsRead(notificationId) {
    const response = await api.patch(API_ENDPOINTS.NOTIFICATION_READ(notificationId));
    return response.data?.data;
  },

  async markAllAsRead() {
    const response = await api.patch(API_ENDPOINTS.NOTIFICATIONS_READ_ALL);
    return response.data?.data;
  },

  async deleteNotification(notificationId) {
    const response = await api.delete(API_ENDPOINTS.NOTIFICATION_DELETE(notificationId));
    return response.data;
  },
};

