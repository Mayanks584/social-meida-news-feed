import React from 'react';
import { Sparkles, Users } from 'lucide-react';
import { Button } from '../common/Button';

export function EmptyFeed({ feedType = 'for-you', onSwitchToForYou, onCompose }) {
  const isFollowing = feedType === 'following';

  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 mb-4">
        {isFollowing ? <Users className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
      </div>

      <h3 className="text-lg font-semibold text-white mb-1.5">
        {isFollowing ? 'Your Following feed is quiet' : 'No posts yet'}
      </h3>

      <p className="text-sm text-zinc-400 max-w-sm mb-6 leading-relaxed">
        {isFollowing
          ? 'Follow people from For You or Explore to see their latest posts and updates here.'
          : 'Be the first to share a thought, photo, or video with the community.'}
      </p>

      <div className="flex items-center gap-3">
        {isFollowing && onSwitchToForYou && (
          <Button variant="primary" size="md" onClick={onSwitchToForYou}>
            Browse For You
          </Button>
        )}
        {onCompose && (
          <Button
            variant={isFollowing ? 'secondary' : 'primary'}
            size="md"
            onClick={onCompose}
          >
            Create Post
          </Button>
        )}
      </div>
    </div>
  );
}

export default EmptyFeed;
