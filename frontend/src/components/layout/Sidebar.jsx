import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Compass,
  Bell,
  Bookmark,
  User,
  Settings,
  Feather,
  LogOut,
  Rss,
  MoreHorizontal,
  LogIn,
} from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { PostModal } from '../post/PostModal';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';

// ponytail: responsive nav items styled to Twitter/X specs
const NAV_ITEMS = [
  { label: 'Home', path: '/', icon: Home },
  { label: 'Explore', path: '/explore', icon: Compass },
  { label: 'Notifications', path: '/notifications', icon: Bell },
  { label: 'Bookmarks', path: '/bookmarks', icon: Bookmark },
  { label: 'Profile', path: '/profile', icon: User, requiresAuth: true },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export function Sidebar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handlePostClick = () => {
    if (!isAuthenticated) {
      navigate('/login');
    } else {
      setIsPostModalOpen(true);
    }
  };

  return (
    <>
      <div className="h-full flex flex-col justify-between py-3 px-2 xl:px-4 select-none">
        {/* Top: Brand & Nav */}
        <div className="flex flex-col items-center xl:items-start space-y-1 w-full">
          {/* Brand Logo */}
          <NavLink
            to="/"
            className="w-13 h-13 p-3 flex items-center gap-3 rounded-full text-white hover:bg-neutral-900/80 transition-all mb-1 group"
            aria-label="NewsFeed Home"
          >
            <div className="w-10 h-10 rounded-xl bg-white text-black flex items-center justify-center group-hover:scale-105 transition-transform">
              <Rss className="w-6 h-6 stroke-[2.4]" />
            </div>
            <span className="hidden xl:inline text-xl font-bold tracking-tight text-white">
              NewsFeed
            </span>
          </NavLink>

          {/* Navigation Links */}
          <nav className="w-full space-y-1 pt-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const targetPath =
                item.requiresAuth && user
                  ? `/profile/${user._id || user.id}`
                  : item.path;

              return (
                <NavLink
                  key={item.label}
                  to={targetPath}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-4 px-4 py-3 rounded-full transition-all group w-max xl:w-full',
                      isActive
                        ? 'font-bold text-white bg-neutral-900'
                        : 'text-neutral-300 hover:text-white hover:bg-neutral-900/60'
                    )
                  }
                >
                  <Icon className="w-7 h-7 stroke-[1.9] group-hover:scale-105 transition-transform shrink-0" />
                  <span className="hidden xl:inline text-[19px] tracking-tight">
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
          </nav>

          {/* Post Action Button */}
          <div className="w-full pt-4">
            <button
              onClick={handlePostClick}
              className="w-13 h-13 xl:w-full xl:h-auto xl:py-3.5 xl:px-8 rounded-full bg-white text-black font-bold text-[17px] hover:bg-neutral-200 active:scale-[0.98] transition-all flex items-center justify-center shadow-lg shadow-white/5"
            >
              <Feather className="w-6 h-6 xl:hidden" />
              <span className="hidden xl:inline">Post</span>
            </button>
          </div>
        </div>

        {/* Bottom: User Card / Auth */}
        <div className="relative w-full pt-4">
          {isAuthenticated && user ? (
            <>
              <button
                onClick={() => setShowUserMenu((prev) => !prev)}
                className="w-full flex items-center justify-between p-2.5 rounded-full hover:bg-neutral-900/80 transition-colors text-left"
              >
                <div className="flex items-center gap-3 truncate">
                  <Avatar
                    src={user.avatarUrl}
                    name={user.name}
                    username={user.username}
                    size="md"
                    className="w-10 h-10"
                  />
                  <div className="hidden xl:block truncate text-xs">
                    <p className="font-bold text-sm text-neutral-100 truncate leading-tight">
                      {user.name}
                    </p>
                    <p className="text-neutral-500 text-xs truncate leading-tight">
                      @{user.username}
                    </p>
                  </div>
                </div>
                <MoreHorizontal className="hidden xl:block w-4 h-4 text-neutral-500 shrink-0" />
              </button>

              {/* Popover User Menu */}
              {showUserMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowUserMenu(false)}
                  />
                  <div className="absolute bottom-16 left-0 w-64 rounded-2xl border border-neutral-800 bg-neutral-950 p-2 shadow-2xl z-20">
                    <button
                      onClick={() => {
                        logout();
                        setShowUserMenu(false);
                      }}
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
            <div className="flex flex-col gap-2 p-1">
              <button
                onClick={() => navigate('/login')}
                className="w-12 h-12 xl:w-full xl:h-auto xl:py-3 rounded-full border border-neutral-700 hover:border-neutral-500 bg-neutral-950 hover:bg-neutral-900 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all"
                title="Sign In"
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden xl:inline">Sign In</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Post Modal */}
      <PostModal
        isOpen={isPostModalOpen}
        onClose={() => setIsPostModalOpen(false)}
      />
    </>
  );
}
