import { useState, useEffect, useCallback, useRef } from 'react';
import { feedService } from '../services/feedService';

export function useFeed(feedType = 'for-you') {
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);

  const abortControllerRef = useRef(null);

  const fetchFeed = useCallback(
    async (cursor = null, isRefresh = false) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      if (cursor) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
        setError(null);
      }

      try {
        const data = await feedService.getFeed({
          type: feedType,
          cursor,
          limit: 10,
          signal: abortControllerRef.current.signal,
        });

        const fetchedPosts = Array.isArray(data.posts) ? data.posts : [];
        setPosts((prev) => (cursor && !isRefresh ? [...prev, ...fetchedPosts] : fetchedPosts));
        setNextCursor(data.nextCursor || null);
        setHasMore(Boolean(data.hasMore));
        setError(null);
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          // If backend doesn't have feed endpoint yet, don't block the UI
          if (err.response?.status === 404) {
            setPosts([]);
            setError(null);
          } else {
            setError(
              err.response?.data?.message ||
                err.message ||
                'Unable to connect to the feed service. Please ensure the backend is running.'
            );
          }
        }
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [feedType]
  );

  useEffect(() => {
    setPosts([]);
    setNextCursor(null);
    setHasMore(false);
    fetchFeed();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchFeed]);

  const loadMore = useCallback(() => {
    if (!isLoadingMore && hasMore && nextCursor) {
      fetchFeed(nextCursor);
    }
  }, [isLoadingMore, hasMore, nextCursor, fetchFeed]);

  const refresh = useCallback(() => {
    fetchFeed(null, true);
  }, [fetchFeed]);

  const addOptimisticPost = useCallback((newPost) => {
    setPosts((prev) => [newPost, ...prev]);
  }, []);

  const updatePost = useCallback((postId, updateFn) => {
    setPosts((prev) =>
      prev.map((p) => (p._id === postId ? updateFn(p) : p))
    );
  }, []);

  const removePost = useCallback((postId) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
  }, []);

  return {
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
  };
}

