import React from 'react';
import { cn } from '../../utils/cn';

export function FeedTabs({ activeTab, onTabChange }) {
  return (
    <div className="sticky top-0 z-20 flex border-b border-neutral-800/80 bg-black/75 backdrop-blur-md">
      <button
        onClick={() => onTabChange('for-you')}
        className="relative flex-1 py-3.5 text-center text-sm font-medium transition-colors hover:bg-neutral-900/30"
      >
        <span
          className={cn(
            'inline-block transition-colors font-medium text-[15px]',
            activeTab === 'for-you'
              ? 'text-neutral-100 font-bold'
              : 'text-neutral-500 hover:text-neutral-300'
          )}
        >
          For You
        </span>
        {activeTab === 'for-you' && (
          <div className="absolute bottom-0 left-1/2 h-[3px] w-14 -translate-x-1/2 rounded-full bg-white transition-all duration-200" />
        )}
      </button>

      <button
        onClick={() => onTabChange('following')}
        className="relative flex-1 py-3.5 text-center text-sm font-medium transition-colors hover:bg-neutral-900/30"
      >
        <span
          className={cn(
            'inline-block transition-colors font-medium text-[15px]',
            activeTab === 'following'
              ? 'text-neutral-100 font-bold'
              : 'text-neutral-500 hover:text-neutral-300'
          )}
        >
          Following
        </span>
        {activeTab === 'following' && (
          <div className="absolute bottom-0 left-1/2 h-[3px] w-14 -translate-x-1/2 rounded-full bg-white transition-all duration-200" />
        )}
      </button>
    </div>
  );
}
