import React, { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { api } from '../services/api';
import { API_ENDPOINTS } from '../services/apiContract';
import { Avatar } from '../components/common/Avatar';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loader } from '../components/common/Loader';
import { formatDate } from '../utils/cn';

export function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadNotifications() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await api.get(API_ENDPOINTS.NOTIFICATIONS);
        setNotifications(response.data?.data || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            'Notifications endpoint /api/v1/notifications is not ready on backend.'
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadNotifications();
  }, []);

  return (
    <div className="w-full">
      <div className="sticky top-0 z-20 bg-black/80 backdrop-blur-md px-4 py-3.5 border-b border-neutral-800">
        <h1 className="text-lg font-bold text-neutral-100">Notifications</h1>
      </div>

      <div className="divide-y divide-neutral-800/80">
        {isLoading ? (
          <div className="py-12 flex justify-center">
            <Loader />
          </div>
        ) : error ? (
          <div className="p-4">
            <ErrorMessage message={error} />
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-20 px-4 max-w-sm mx-auto">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-neutral-900 flex items-center justify-center text-neutral-400">
              <Bell className="w-6 h-6 stroke-[1.5]" />
            </div>
            <h2 className="text-base font-semibold text-neutral-100 mb-1">
              No notifications yet
            </h2>
            <p className="text-xs text-neutral-400">
              When people like your posts, comment, or follow you, you will see alerts here.
            </p>
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item._id}
              className={`p-4 flex gap-3 transition-colors ${
                !item.read ? 'bg-neutral-950' : 'bg-black'
              }`}
            >
              <Avatar
                src={item.initiatorId?.avatarUrl}
                name={item.initiatorId?.name}
                username={item.initiatorId?.username}
                size="md"
              />
              <div className="flex-1 text-xs text-neutral-300">
                <p>
                  <span className="font-semibold text-neutral-100">
                    {item.initiatorId?.name || 'Someone'}
                  </span>{' '}
                  {item.type === 'like' && 'liked your post'}
                  {item.type === 'comment' && 'commented on your post'}
                  {item.type === 'follow' && 'followed you'}
                  {item.type === 'mention' && 'mentioned you'}
                </p>
                <span className="text-neutral-500 mt-1 inline-block">
                  {formatDate(item.createdAt)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

