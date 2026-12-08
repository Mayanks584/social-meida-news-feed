import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Search, X, TrendingUp, UserPlus, Check, Users, Sparkles } from 'lucide-react';
import { userService } from '../services/userService';
import { interactionService } from '../services/interactionService';
import { useAuth } from '../hooks/useAuth';
import { Avatar } from '../components/common/Avatar';
import { Button } from '../components/common/Button';
import { Loader } from '../components/common/Loader';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { EmptyState } from '../components/common/EmptyState';

const TRENDING_TOPICS = [
  { tag: 'AI & Engineering', category: 'Technology', posts: '12.4K posts' },
  { tag: 'Open Source', category: 'Developers', posts: '8.9K posts' },
  { tag: 'Web Performance', category: 'Frontend', posts: '5.2K posts' },
  { tag: 'Design Systems', category: 'Product', posts: '4.1K posts' },
];

export function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user: currentUser, isAuthenticated } = useAuth();

  const urlQuery = searchParams.get('q') || '';
  const [inputValue, setInputValue] = useState(urlQuery);

  const [users, setUsers] = useState([]);
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingFollowIds, setPendingFollowIds] = useState({});

  useEffect(() => {
    setInputValue(urlQuery);
  }, [urlQuery]);

  const fetchResults = useCallback(async (query) => {
    setIsLoading(true);
    setError('');
    try {
      if (query.trim()) {
        const data = await userService.searchUsers(query.trim());
        setUsers(Array.isArray(data) ? data : []);
      } else {
        const suggested = await userService.getSuggestedUsers(10);
        setSuggestedUsers(Array.isArray(suggested) ? suggested : []);
        setUsers([]);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load explore results.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResults(urlQuery);
  }, [urlQuery, fetchResults]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = inputValue.trim();
      if (trimmed !== urlQuery.trim()) {
        if (trimmed) {
          setSearchParams({ q: trimmed }, { replace: true });
        } else if (urlQuery) {
          setSearchParams({}, { replace: true });
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [inputValue, urlQuery, setSearchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (trimmed) {
      setSearchParams({ q: trimmed });
    } else {
      setSearchParams({});
    }
  };

  const handleClear = () => {
    setInputValue('');
    setSearchParams({});
  };

  const handleToggleFollow = async (targetUserId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setPendingFollowIds((prev) => ({ ...prev, [targetUserId]: true }));

    const toggleInList = (list) =>
      list.map((u) =>
        u._id === targetUserId ? { ...u, isFollowing: !u.isFollowing } : u
      );

    setUsers(toggleInList);
    setSuggestedUsers(toggleInList);

    try {
      const res = await interactionService.toggleFollow(targetUserId);
      const nextFollowing = res?.isFollowing;
      if (typeof nextFollowing === 'boolean') {
        const syncInList = (list) =>
          list.map((u) =>
            u._id === targetUserId ? { ...u, isFollowing: nextFollowing } : u
          );
        setUsers(syncInList);
        setSuggestedUsers(syncInList);
      }
    } catch {
      // Revert on failure
      setUsers(toggleInList);
      setSuggestedUsers(toggleInList);
    } finally {
      setPendingFollowIds((prev) => ({ ...prev, [targetUserId]: false }));
    }
  };

  const renderUserRow = (person) => {
    const isSelf = currentUser?._id && currentUser._id === person._id;
    const isPending = Boolean(pendingFollowIds[person._id]);

    return (
      <div
        key={person._id}
        className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-zinc-950/80 transition-colors border-b border-zinc-800/70"
      >
        <Link
          to={`/profile/${person._id}`}
          className="flex items-center gap-3 min-w-0 flex-1"
        >
          <Avatar
            src={person.avatarUrl}
            name={person.name}
            username={person.username}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate hover:underline">
              {person.name || person.username}
            </p>
            <p className="text-xs text-zinc-500 truncate">@{person.username}</p>
            {person.bio && (
              <p className="text-xs text-zinc-400 truncate mt-0.5">{person.bio}</p>
            )}
          </div>
        </Link>

        {!isSelf && (
          <Button
            variant={person.isFollowing ? 'outline' : 'primary'}
            size="sm"
            disabled={isPending}
            onClick={() => handleToggleFollow(person._id)}
            className="shrink-0"
          >
            {person.isFollowing ? (
              <>
                <Check className="w-3.5 h-3.5 mr-1" />
                Following
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5 mr-1" />
                Follow
              </>
            )}
          </Button>
        )}
      </div>
    );
  };

  const hasQuery = Boolean(urlQuery.trim());

  return (
    <div className="min-h-screen">
      {/* Sticky Search Header */}
      <header className="sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-zinc-800 px-4 py-3">
        <form onSubmit={handleSubmit} className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search people or topics..."
            aria-label="Search people or topics"
            className="w-full rounded-full bg-zinc-900 border border-zinc-800 pl-10 pr-10 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 focus:bg-black transition-colors"
          />
          {inputValue && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-sky-500/20 text-sky-400 hover:bg-sky-500/30 flex items-center justify-center transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </form>
      </header>

      {isLoading ? (
        <div className="py-12">
          <Loader size="md" label="Searching..." />
        </div>
      ) : error ? (
        <div className="p-4">
          <ErrorMessage message={error} onRetry={() => fetchResults(urlQuery)} />
        </div>
      ) : hasQuery ? (
        <div>
          {/* People Results */}
          <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" />
              People matching &ldquo;{urlQuery}&rdquo;
            </h2>
            <span className="text-xs text-zinc-500">{users.length} found</span>
          </div>

          {users.length > 0 ? (
            <div>{users.map(renderUserRow)}</div>
          ) : (
            <EmptyState
              icon={Users}
              title="No matching people"
              description={`No accounts matched "${urlQuery}". Try another name or username.`}
            />
          )}

          {/* Graceful Post Search Fallback */}
          <div className="p-4 border-t border-zinc-800 bg-zinc-950/40">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-sky-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Post search coming soon</h3>
                <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                  Full-text post search is not yet available on the backend. Use user search
                  above to find creators and browse their posts directly.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div>
          {/* Trending Topics */}
          <section className="border-b border-zinc-800">
            <div className="px-4 py-3 border-b border-zinc-800/70 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-semibold text-white">Trending topics</h2>
            </div>
            <div className="divide-y divide-zinc-800/70">
              {TRENDING_TOPICS.map((topic) => (
                <button
                  key={topic.tag}
                  type="button"
                  onClick={() => setSearchParams({ q: topic.tag.split(' ')[0] })}
                  className="w-full text-left px-4 py-3.5 hover:bg-zinc-950/80 transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs text-zinc-500">{topic.category} · Trending</p>
                    <p className="text-sm font-semibold text-white mt-0.5">{topic.tag}</p>
                  </div>
                  <span className="text-xs text-zinc-500">{topic.posts}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Suggested People */}
          <section>
            <div className="px-4 py-3 border-b border-zinc-800/70 flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-semibold text-white">Who to follow</h2>
            </div>

            {suggestedUsers.length > 0 ? (
              <div>{suggestedUsers.map(renderUserRow)}</div>
            ) : (
              <EmptyState
                icon={Users}
                title="No suggestions yet"
                description="Check back later for people to follow."
              />
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default Explore;
