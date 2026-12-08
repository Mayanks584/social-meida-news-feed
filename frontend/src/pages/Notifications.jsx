import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Heart,
  MessageCircle,
  UserPlus,
  Check,
  CheckCheck,
  Trash2,
} from 'lucide-react';
import { notificationService } from '../services/notificationService';
import { useAuth } from '../hooks/useAuth';
import { formatDate, cn } from '../utils/cn';
import { Avatar } from '../components/common/Avatar';
import { Button } from '../components/common/Button';
import { Loader } from '../components/common/Loader';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { EmptyState } from '../components/common/EmptyState';

function emitNotificationsUpdated() {
  window.dispatchEvent(new CustomEvent('notifications:updated'));
}

function getNotificationMeta(notification) {
  const type = notification?.type;
  switch (type) {
    case 'like':
      return {
        icon: Heart,
        iconClass: 'text-rose-500 bg-rose-500/15',
        actionText: notification.message || 'liked your post',
      };
    case 'comment':
    case 'reply':
      return {
        icon: MessageCircle,
        iconClass: 'text-sky-400 bg-sky-500/15',
        actionText:
          notification.message ||
          (type === 'reply' ? 'replied to your comment' : 'commented on your post'),
      };
    case 'follow':
      return {
        icon: UserPlus,
        iconClass: 'text-emerald-400 bg-emerald-500/15',
        actionText: notification.message || 'started following you',
      };
    default:
      return {
        icon: Bell,
        iconClass: 'text-zinc-300 bg-zinc-800',
        actionText: notification?.message || 'sent you a notification',
      };
  }
}

export function Notifications() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      const data = await notificationService.getNotifications({ limit: 50 });
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Failed to load notifications.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const visibleNotifications =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  const handleMarkAsRead = async (notificationId, e) => {
    e?.stopPropagation();
    setNotifications((prev) =>
      prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n))
    );
    try {
      await notificationService.markAsRead(notificationId);
      emitNotificationsUpdated();
    } catch {
      loadNotifications();
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || isMarkingAll) return;
    setIsMarkingAll(true);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await notificationService.markAllAsRead();
      emitNotificationsUpdated();
    } catch {
      loadNotifications();
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleDelete = async (notificationId, e) => {
    e?.stopPropagation();
    const prevList = notifications;
    setNotifications((prev) => prev.filter((n) => n._id !== notificationId));
    try {
      await notificationService.deleteNotification(notificationId);
      emitNotificationsUpdated();
    } catch {
      setNotifications(prevList);
    }
  };

  const handleOpenNotification = async (notification) => {
    if (!notification.isRead) {
      handleMarkAsRead(notification._id);
    }

    const initiatorId = notification.initiatorId?._id || notification.initiatorId;
    const postId = notification.postId?._id || notification.postId;
    const targetId = notification.targetId?._id || notification.targetId;

    if (notification.type === 'follow' && initiatorId) {
      navigate(`/profile/${initiatorId}`);
    } else if (postId) {
      navigate(`/post/${postId}`);
    } else if (targetId && notification.type !== 'comment') {
      navigate(`/post/${targetId}`);
    } else if (initiatorId) {
      navigate(`/profile/${initiatorId}`);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-zinc-800">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-white">Notifications</h1>
            {isAuthenticated && unreadCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30">
                {unreadCount}
              </span>
            )}
          </div>

          {isAuthenticated && unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              isLoading={isMarkingAll}
              onClick={handleMarkAllAsRead}
              className="text-sky-400 hover:text-sky-300"
            >
              <CheckCheck className="w-4 h-4 mr-1.5" />
              Mark all read
            </Button>
          )}
        </div>

        {/* Filter Tabs */}
        {isAuthenticated && (
          <div className="grid grid-cols-2 border-t border-zinc-800/70">
            {[
              { id: 'all', label: 'All' },
              { id: 'unread', label: `Unread (${unreadCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'relative py-3 text-sm font-medium transition-colors hover:bg-zinc-900/60',
                  filter === tab.id ? 'text-white font-semibold' : 'text-zinc-500'
                )}
              >
                {tab.label}
                {filter === tab.id && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-sky-500" />
                )}
              </button>
            ))}
          </div>
        )}
      </header>

      {!isAuthenticated ? (
        <EmptyState
          icon={Bell}
          title="Sign in to view notifications"
          description="Likes, replies, and new followers will appear here once you sign in."
          action={
            <Link to="/login">
              <Button variant="primary" size="md">
                Sign in
              </Button>
            </Link>
          }
        />
      ) : isLoading ? (
        <div className="py-14">
          <Loader size="md" label="Loading notifications..." />
        </div>
      ) : error ? (
        <div className="p-4">
          <ErrorMessage message={error} onRetry={loadNotifications} />
        </div>
      ) : visibleNotifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'All caught up' : 'No notifications yet'}
          description={
            filter === 'unread'
              ? 'You have no unread notifications.'
              : 'When someone likes, replies, or follows you, it will show up here.'
          }
        />
      ) : (
        <div className="divide-y divide-zinc-800/70">
          {visibleNotifications.map((notification) => {
            const initiator =
              typeof notification.initiatorId === 'object' ? notification.initiatorId : null;
            const { icon: TypeIcon, iconClass, actionText } =
              getNotificationMeta(notification);

            return (
              <div
                key={notification._id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenNotification(notification)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenNotification(notification);
                  }
                }}
                className={cn(
                  'px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer hover:bg-zinc-950/90',
                  !notification.isRead && 'bg-sky-500/[0.04]'
                )}
              >
                <div
                  className={cn(
                    'w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                    iconClass
                  )}
                >
                  <TypeIcon className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar
                        src={initiator?.avatarUrl}
                        name={initiator?.name}
                        username={initiator?.username}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm text-zinc-200 leading-snug">
                          <span className="font-semibold text-white">
                            {initiator?.name || initiator?.username || 'Someone'}
                          </span>{' '}
                          <span className="text-zinc-400">{actionText}</span>
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {formatDate(notification.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!notification.isRead && (
                        <>
                          <span
                            className="w-2 h-2 rounded-full bg-sky-500 mr-1"
                            aria-label="Unread"
                          />
                          <button
                            type="button"
                            onClick={(e) => handleMarkAsRead(notification._id, e)}
                            title="Mark as read"
                            aria-label="Mark as read"
                            className="p-1.5 rounded-full text-zinc-400 hover:text-sky-400 hover:bg-sky-500/10 transition-colors"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleDelete(notification._id, e)}
                        title="Delete notification"
                        aria-label="Delete notification"
                        className="p-1.5 rounded-full text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Notifications;
