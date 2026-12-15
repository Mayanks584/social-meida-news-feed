import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Compass,
  Bell,
  Bookmark,
  User,
  Settings,
  Feather,
  LogOut,
  Zap,
  MoreHorizontal,
  LogIn,
} from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { PostModal } from '../post/PostModal';
import { useAuth } from '../../hooks/useAuth';
import { notificationService } from '../../services/notificationService';
import { cn } from '../../utils/cn';

const NAV_ITEMS = [
  { label: 'Home', path: '/', icon: Home, end: true },
  { label: 'Explore', path: '/explore', icon: Compass },
  { label: 'Notifications', path: '/notifications', icon: Bell, showBadge: true },
  { label: 'Bookmarks', path: '/bookmarks', icon: Bookmark },
  { label: 'Profile', path: '/profile', icon: User, requiresAuth: true },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export function Sidebar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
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
      // Gracefully ignore if notifications endpoint is temporarily unavailable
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

  const handlePostClick = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setIsPostModalOpen(true);
  };

  const handleLogout = async () => {
    setShowUserMenu(false);
    await logout();
    navigate('/login');
  };

  const userId = user?._id || user?.id;

  return (
    <>
      <div className="h-full flex flex-col justify-between py-3 px-2 xl:px-4 select-none">
        {/* Top: Brand & Navigation */}
        <div className="flex flex-col items-center xl:items-start gap-1 w-full">
          {/* Brand Logo */}
          <NavLink
            to="/"
            className="flex items-center gap-3 p-2.5 xl:px-3 rounded-full text-white hover:bg-zinc-900 transition-colors mb-1 group"
            aria-label="NewsFeed Home"
          >
            <div className="w-9 h-9 rounded-xl bg-sky-500 text-white flex items-center justify-center shadow-sm shadow-sky-500/20 group-hover:scale-105 transition-transform">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <span className="hidden xl:inline text-xl font-bold tracking-tight text-white">
              NewsFeed
            </span>
          </NavLink>

          {/* Navigation Links */}
          <nav className="w-full space-y-1 pt-1" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const targetPath = item.requiresAuth
                ? userId
                  ? `/profile/${userId}`
                  : '/login'
                : item.path;

              return (
                <NavLink
                  key={item.label}
                  to={targetPath}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-4 px-3.5 py-3 rounded-full transition-colors group w-max xl:w-full',
                      isActive
                        ? 'font-bold text-white bg-zinc-900'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
                    )
                  }
                >
                  <div className="relative shrink-0">
                    <Icon className="w-6 h-6 stroke-[2] group-hover:scale-105 transition-transform" />
                    {item.showBadge && unreadCount > 0 && (
                      <span
                        aria-label={`${unreadCount} unread notifications`}
                        className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-sky-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-black"
                      >
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </div>
                  <span className="hidden xl:inline text-[17px] tracking-tight">
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
          </nav>

          {/* Post CTA Button */}
          <div className="w-full pt-4 flex justify-center xl:justify-start">
            <button
              type="button"
              onClick={handlePostClick}
              aria-label="Create post"
              className="w-12 h-12 xl:w-full xl:h-auto xl:py-3 xl:px-6 rounded-full bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-white font-semibold text-[15px] transition-all flex items-center justify-center gap-2 shadow-lg shadow-sky-500/15"
            >
              <Feather className="w-5 h-5 xl:hidden" />
              <span className="hidden xl:inline">Post</span>
            </button>
          </div>
        </div>

        {/* Bottom: User Profile Pill / Auth */}
        <div className="relative w-full pt-4">
          {isAuthenticated && user ? (
            <>
              <button
                type="button"
                onClick={() => setShowUserMenu((prev) => !prev)}
                className="w-full flex items-center justify-center xl:justify-between p-2 xl:p-2.5 rounded-full hover:bg-zinc-900 transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    src={user.avatarUrl}
                    name={user.name}
                    username={user.username}
                    size="md"
                  />
                  <div className="hidden xl:block min-w-0">
                    <p className="font-semibold text-sm text-zinc-100 truncate leading-tight">
                      {user.name || user.username}
                    </p>
                    <p className="text-zinc-500 text-xs truncate leading-tight">
                      @{user.username}
                    </p>
                  </div>
                </div>
                <MoreHorizontal className="hidden xl:block w-4 h-4 text-zinc-500 shrink-0" />
              </button>

              {showUserMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowUserMenu(false)}
                  />
                  <div className="absolute bottom-16 left-0 w-60 rounded-2xl border border-zinc-800 bg-zinc-950 p-1.5 shadow-2xl z-20">
                    {userId && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          navigate(`/profile/${userId}`);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-zinc-200 hover:bg-zinc-900 rounded-xl transition-colors"
                      >
                        <User className="w-4 h-4 text-zinc-400 shrink-0" />
                        View profile
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        navigate('/settings');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-zinc-200 hover:bg-zinc-900 rounded-xl transition-colors"
                    >
                      <Settings className="w-4 h-4 text-zinc-400 shrink-0" />
                      Settings
                    </button>
                    <div className="my-1 border-t border-zinc-800" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      Log out @{user.username}
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-2 items-center xl:items-stretch">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-12 h-12 xl:w-full xl:h-auto xl:py-2.5 rounded-full border border-zinc-700 hover:border-zinc-500 bg-zinc-950 hover:bg-zinc-900 text-zinc-100 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                title="Sign in"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span className="hidden xl:inline">Sign in</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <PostModal
        isOpen={isPostModalOpen}
        onClose={() => setIsPostModalOpen(false)}
      />
    </>
  );
}
