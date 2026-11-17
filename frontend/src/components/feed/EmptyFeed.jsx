import React from 'react';
import { Newspaper, Users, RefreshCw } from 'lucide-react';
import { Button } from '../common/Button';

// ponytail: clean editorial empty state without fake items
export function EmptyFeed({ type = 'for-you', onRefresh }) {
  const isFollowing = type === 'following';

  return (
    <div className="text-center py-20 px-6 max-w-sm mx-auto select-none">
      <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-400">
        {isFollowing ? (
          <Users className="w-6 h-6 stroke-[1.6]" />
        ) : (
          <Newspaper className="w-6 h-6 stroke-[1.6]" />
        )}
      </div>

      <h3 className="text-[16px] font-bold text-neutral-100 mb-1.5">
        {isFollowing ? 'No posts from followed accounts' : 'Welcome to your news feed'}
      </h3>

      <p className="text-xs text-neutral-400 mb-6 leading-relaxed">
        {isFollowing
          ? 'When creators you follow publish updates or articles, they will appear here in chronological order.'
          : 'Posts will appear here as soon as they are published by creators on the network.'}
      </p>

      {onRefresh && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRefresh}
          className="text-xs px-4 py-2 font-medium"
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Refresh Feed
        </Button>
      )}
    </div>
  );
}
