import React from 'react';
import { RefreshCw } from 'lucide-react';
import { PostCard } from './PostCard';
import { FeedSkeleton } from './FeedSkeleton';
import { EmptyFeed } from './EmptyFeed';
import { Button } from '../common/Button';
import { useInfiniteScroll } from '../../hooks/useInfiniteScroll';

export function Feed({
  posts = [],
  isLoading = false,
  isLoadingMore = false,
  error = null,
  hasMore = false,
  onLoadMore,
  onRefresh,
  onPostUpdated,
  onPostDeleted,
  feedType = 'for-you',
  onSwitchToForYou,
  onCompose,
}) {
  const sentinelRef = useInfiniteScroll({
    onIntersect: onLoadMore,
    hasMore,
    isLoading: isLoading || isLoadingMore,
  });

  if (isLoading && posts.length === 0) {
    return <FeedSkeleton count={5} />;
  }

  if (error && posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-sm text-red-400 mb-4">{error}</p>
        {onRefresh && (
          <Button variant="secondary" size="sm" onClick={onRefresh}>
            <RefreshCw className="w-4 h-4" />
            Try again
          </Button>
        )}
      </div>
    );
  }

  if (!isLoading && posts.length === 0) {
    return (
      <EmptyFeed
        feedType={feedType}
        onSwitchToForYou={onSwitchToForYou}
        onCompose={onCompose}
      />
    );
  }

  return (
    <div className="divide-y divide-zinc-800/80">
      {posts.map((post) => (
        <PostCard
          key={post._id}
          post={post}
          onDelete={onPostDeleted}
          onPostUpdated={onPostUpdated}
        />
      ))}

      {hasMore && (
        <div ref={sentinelRef} className="py-6 flex justify-center">
          {isLoadingMore ? (
            <div className="w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
          ) : (
            <span className="text-xs text-zinc-600">Loading more...</span>
          )}
        </div>
      )}

      {!hasMore && posts.length > 0 && (
        <div className="py-8 text-center text-xs text-zinc-600">
          You&apos;re all caught up
        </div>
      )}
    </div>
  );
}

export default Feed;
