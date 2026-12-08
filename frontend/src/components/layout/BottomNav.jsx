import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Compass, Bell, Bookmark, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { notificationService } from '../../services/notificationService';
import { cn } from '../../utils/cn';

export function BottomNav() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const count = await notificationService.getUnreadCount();
      setUnreadCount(typeof count === 'number' ? count : 0);
    } catch {
      // Ignore transient errors
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount, location.pathname]);

  useEffect(() => {
    const handleUpdate = () => fetchUnreadCount();
    window.addEventListener('notifications:updated', handleUpdate);
    return () => window.removeEventListener('notifications:updated', handleUpdate);
  }, [fetchUnreadCount]);

  const userId = user?._id || user?.id;

  const items = [
    { path: '/', icon: Home, label: 'Home', end: true },
    { path: '/explore', icon: Compass, label: 'Explore' },
    { path: '/notifications', icon: Bell, label: 'Notifications', showBadge: true },
    { path: '/bookmarks', icon: Bookmark, label: 'Bookmarks' },
    {
      path: userId ? `/profile/${userId}` : '/login',
      icon: User,
      label: 'Profile',
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-black/90 backdrop-blur-lg border-t border-zinc-800 flex justify-around items-center h-14 px-2 select-none"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.label}
            to={item.path}
            end={item.end}
            aria-label={item.label}
            className={({ isActive }) =>
              cn(
                'relative flex items-center justify-center p-2.5 rounded-full transition-colors',
                isActive ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              )
            }
          >
            <div className="relative">
              <Icon className="w-5 h-5 stroke-[2]" />
              {item.showBadge && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-sky-500 ring-2 ring-black" />
              )}
            </div>
          </NavLink>
        );
      })}
    </nav>
  );
}
