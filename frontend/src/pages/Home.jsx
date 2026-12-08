import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useFeed } from '../hooks/useFeed';
import { useAuth } from '../hooks/useAuth';
import { FeedTabs } from '../components/feed/FeedTabs';
import { Feed } from '../components/feed/Feed';
import { PostComposer } from '../components/post/PostComposer';
import { Button } from '../components/common/Button';

export function Home() {
  const [feedType, setFeedType] = useState('for-you');
  const { isAuthenticated } = useAuth();
  const {
    posts,
    isLoading,
    isLoadingMore,
    error,
    hasMore,
    loadMore,
    refresh,
    addOptimisticPost,
    updatePost,
    removePost,
  } = useFeed(feedType);

  useEffect(() => {
    const handlePostCreated = (event) => {
      const createdPost = event?.detail;
      if (createdPost?._id) {
        addOptimisticPost(createdPost);
      } else {
        refresh();
      }
    };

    window.addEventListener('post:created', handlePostCreated);
    return () => window.removeEventListener('post:created', handlePostCreated);
  }, [addOptimisticPost, refresh]);

  const handlePostUpdated = (updatedPost) => {
    if (!updatedPost?._id) return;
    updatePost(updatedPost._id, () => updatedPost);
  };

  const handlePostDeleted = (postId) => {
    if (!postId) return;
    removePost(postId);
  };

  return (
    <div className="min-h-screen">
      {/* Sticky Header with Feed Tabs */}
      <header className="sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-zinc-800">
        <FeedTabs activeTab={feedType} onTabChange={setFeedType} />
      </header>

      {/* Post Composer or Sign-in Prompt */}
      {isAuthenticated ? (
        <PostComposer onPostCreated={addOptimisticPost} />
      ) : (
        <div className="border-b border-zinc-800 px-4 py-5 bg-zinc-950/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-sky-500/15 border border-sky-500/30 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-sky-400" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Join the conversation</p>
              <p className="text-xs text-zinc-400">
                Sign in to post updates, reply to threads, and follow people.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link to="/login">
              <Button variant="outline" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="accent" size="sm">
                Create account
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Feed Stream */}
      <Feed
        posts={posts}
        isLoading={isLoading}
        isLoadingMore={isLoadingMore}
        error={error}
        hasMore={hasMore}
        onLoadMore={loadMore}
        onRefresh={refresh}
        onPostUpdated={handlePostUpdated}
        onPostDeleted={handlePostDeleted}
        feedType={feedType}
        onSwitchToForYou={() => setFeedType('for-you')}
      />
    </div>
  );
}

export default Home;
