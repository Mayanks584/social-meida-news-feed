import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Compass, Bell, Bookmark, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';

// ponytail: responsive mobile dock navigation
export function BottomNav() {
  const { user } = useAuth();

  const items = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/explore', icon: Compass, label: 'Explore' },
    { path: '/notifications', icon: Bell, label: 'Alerts' },
    { path: '/bookmarks', icon: Bookmark, label: 'Saved' },
    {
      path: user ? `/profile/${user._id || user.id}` : '/login',
      icon: User,
      label: 'Profile',
    },
  ];

  return (
    <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-black/90 backdrop-blur-lg border-t border-neutral-800/80 flex justify-around items-center h-14 px-2 select-none">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.label}
            to={item.path}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center p-2 rounded-full transition-all duration-150',
                isActive
                  ? 'text-white scale-110 font-bold'
                  : 'text-neutral-500 hover:text-neutral-300'
              )
            }
            aria-label={item.label}
          >
            <Icon className="w-5 h-5 stroke-[2]" />
          </NavLink>
        );
      })}
    </nav>
  );
}
