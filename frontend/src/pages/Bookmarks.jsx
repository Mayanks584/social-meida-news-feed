import React, { useState, useEffect } from 'react';
import { Bookmark } from 'lucide-react';
import { api } from '../services/api';
import { API_ENDPOINTS } from '../services/apiContract';
import { PostCard } from '../components/feed/PostCard';
import { FeedSkeleton } from '../components/feed/FeedSkeleton';
import { ErrorMessage } from '../components/common/ErrorMessage';

export function Bookmarks() {
  const [bookmarks, setBookmarks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadBookmarks() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await api.get(API_ENDPOINTS.BOOKMARKS);
        setBookmarks(response.data?.data || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            'Bookmarks endpoint /api/v1/bookmarks is pending backend implementation.'
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadBookmarks();
  }, []);

  return (
    <div className="w-full">
      <div className="sticky top-0 z-20 bg-black/80 backdrop-blur-md px-4 py-3.5 border-b border-neutral-800">
        <h1 className="text-lg font-bold text-neutral-100">Saved Bookmarks</h1>
      </div>

      <div className="divide-y divide-neutral-800/80">
        {isLoading ? (
          <FeedSkeleton count={2} />
        ) : error ? (
          <div className="p-4">
            <ErrorMessage message={error} />
          </div>
        ) : bookmarks.length === 0 ? (
          <div className="text-center py-20 px-4 max-w-sm mx-auto">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-neutral-900 flex items-center justify-center text-neutral-400">
              <Bookmark className="w-6 h-6 stroke-[1.5]" />
            </div>
            <h2 className="text-base font-semibold text-neutral-100 mb-1">
              Save posts for later
            </h2>
            <p className="text-xs text-neutral-400">
              Do not let the good ones fly away! Bookmark posts to easily find them again.
            </p>
          </div>
        ) : (
          bookmarks.map((post) => <PostCard key={post._id} post={post} />)
        )}
      </div>
    </div>
  );
}

