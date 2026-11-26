import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { userService } from '../services/userService';
import { PostCard } from '../components/feed/PostCard';
import { FeedSkeleton } from '../components/feed/FeedSkeleton';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Avatar } from '../components/common/Avatar';

export function Explore() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState([]);
  const [userResults, setUserResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Live search as user types (debounced 300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = query.trim();
      const currentQ = searchParams.get('q') || '';
      if (trimmed !== currentQ) {
        if (trimmed) {
          setSearchParams({ q: trimmed }, { replace: true });
        } else {
          setSearchParams({}, { replace: true });
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const activeQ = searchParams.get('q');
    if (!activeQ) {
      setResults([]);
      setUserResults([]);
      return;
    }

    let isMounted = true;
    async function executeSearch() {
      setIsLoading(true);
      setError(null);
      try {
        const [postData, userData] = await Promise.allSettled([
          userService.searchPosts(activeQ),
          userService.searchUsers(activeQ),
        ]);

        if (isMounted) {
          if (postData.status === 'fulfilled') setResults(postData.value || []);
          if (userData.status === 'fulfilled') setUserResults(userData.value || []);
        }
      } catch (err) {
        if (isMounted) {
          setError('Search service unavailable. Please check backend connection.');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    executeSearch();
    return () => {
      isMounted = false;
    };
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchParams({ q: query.trim() });
    }
  };

  return (
    <div className="w-full">
      {/* Sticky Search Header */}
      <div className="sticky top-0 z-20 bg-black/80 backdrop-blur-md p-3 border-b border-neutral-800">
        <form onSubmit={handleSubmit} className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts, topics, or creators"
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-neutral-700"
          />
        </form>
      </div>

      <div className="p-4">
        {isLoading ? (
          <FeedSkeleton count={3} />
        ) : error ? (
          <ErrorMessage message={error} />
        ) : !searchParams.get('q') ? (
          <div className="text-center py-16 text-neutral-500 text-sm">
            Type a query or hashtag above to search the news feed.
          </div>
        ) : results.length === 0 && userResults.length === 0 ? (
          <div className="text-center py-16 text-neutral-500 text-sm">
            No matching posts or creators found for "{searchParams.get('q')}".
          </div>
        ) : (
          <div>
            {userResults.length > 0 && (
              <div className="mb-6 space-y-2">
                <h3 className="text-xs uppercase tracking-wider text-neutral-500 font-semibold px-2">
                  People
                </h3>
                <div className="divide-y divide-neutral-800/80 rounded-2xl border border-neutral-800 bg-neutral-950/60 overflow-hidden">
                  {userResults.map((u) => (
                    <div
                      key={u._id}
                      onClick={() => navigate(`/profile/${u._id}`)}
                      className="flex items-center gap-3 p-3 hover:bg-neutral-900/60 cursor-pointer transition-colors"
                    >
                      <Avatar
                        src={u.avatarUrl}
                        name={u.name}
                        username={u.username}
                        size="md"
                      />
                      <div>
                        <p className="font-semibold text-sm text-neutral-200">
                          {u.name}
                        </p>
                        <p className="text-xs text-neutral-500">@{u.username}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {results.length > 0 && (
              <div className="divide-y divide-neutral-800/80">
                {results.map((post) => (
                  <PostCard key={post._id} post={post} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

