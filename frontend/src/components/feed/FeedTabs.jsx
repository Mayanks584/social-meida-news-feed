import React from 'react';
import { cn } from '../../utils/cn';

const TABS = [
  { id: 'for-you', label: 'For You' },
  { id: 'following', label: 'Following' },
];

export function FeedTabs({ activeTab = 'for-you', onTabChange, className }) {
  return (
    <div
      className={cn(
        'sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-zinc-800',
        className
      )}
    >
      <div className="grid grid-cols-2">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange?.(tab.id)}
              className={cn(
                'relative flex items-center justify-center py-3.5 text-sm font-semibold transition-colors hover:bg-zinc-900/60',
                isActive ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              )}
              aria-selected={isActive}
              role="tab"
            >
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-0 h-0.5 w-14 rounded-full bg-sky-500" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default FeedTabs;
