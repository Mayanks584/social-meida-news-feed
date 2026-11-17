import React, { useState } from 'react';
import { FeedTabs } from './FeedTabs';
import { PostComposer } from '../post/PostComposer';
import { PostCard } from './PostCard';
import { FeedSkeleton } from './FeedSkeleton';
import { EmptyFeed } from './EmptyFeed';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loader } from '../common/Loader';
import { useFeed } from '../../hooks/useFeed';
import { useInfiniteScroll } from '../../hooks/useInfiniteScroll';

export function Feed() {
  const [activeTab, setActiveTab] = useState('for-you');
  const {
    posts,
    isLoading,
    isLoadingMore,
    error,
    hasMore,
    loadMore,
    refresh,
    addOptimisticPost,
    removePost,
  } = useFeed(activeTab);

  // Connect infinite scroll intersection target
  const scrollTargetRef = useInfiniteScroll({
    onIntersect: loadMore,
    hasMore,
    isLoading: isLoadingMore,
  });

  return (
    <div className="w-full">
      {/* Sticky Tab Switcher */}
      <FeedTabs activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Post Composer */}
      <PostComposer onPostCreated={addOptimisticPost} />

      {/* Feed Content */}
      {isLoading ? (
        <FeedSkeleton count={4} />
      ) : error ? (
        <div className="p-4">
          <ErrorMessage
            title="Unable to load feed"
            message={error}
            onRetry={refresh}
          />
        </div>
      ) : posts.length === 0 ? (
        <EmptyFeed type={activeTab} onRefresh={refresh} />
      ) : (
        <div className="divide-y divide-neutral-800/80">
          {posts.map((post) => (
            <PostCard
              key={post._id || post.id}
              post={post}
              onDelete={removePost}
            />
          ))}

          {/* Infinite Scroll Trigger & Loader */}
          {hasMore && (
            <div ref={scrollTargetRef} className="py-6 flex justify-center">
              {isLoadingMore && <Loader size="sm" />}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

