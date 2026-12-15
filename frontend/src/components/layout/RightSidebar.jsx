import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, TrendingUp, Sparkles, ArrowUpRight } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { Button } from '../common/Button';
import { userService } from '../../services/userService';
import { interactionService } from '../../services/interactionService';
import { useAuth } from '../../hooks/useAuth';

const CURATED_TOPICS = [
  { tag: 'Technology', category: 'Tech · Trending' },
  { tag: 'Design', category: 'Creative · Trending' },
  { tag: 'OpenSource', category: 'Engineering · Trending' },
  { tag: 'AI', category: 'Science · Trending' },
];

export function RightSidebar() {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [followingMap, setFollowingMap] = useState({});
  const [pendingFollowMap, setPendingFollowMap] = useState({});
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    let isMounted = true;

    async function loadSuggestedUsers() {
      setIsLoadingUsers(true);
      try {
        const users = await userService.getSuggestedUsers(5);
        if (isMounted && Array.isArray(users)) {
          setSuggestedUsers(users);
          const initialFollow = {};
          users.forEach((u) => {
            const id = u._id || u.id;
            if (id) initialFollow[id] = Boolean(u.isFollowing);
          });
          setFollowingMap(initialFollow);
        }
      } catch {
        if (isMounted) setSuggestedUsers([]);
      } finally {
        if (isMounted) setIsLoadingUsers(false);
      }
    }

    loadSuggestedUsers();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/explore?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/explore');
    }
  };

  const handleFollow = async (userId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (pendingFollowMap[userId]) return;

    const prevState = Boolean(followingMap[userId]);
    setFollowingMap((prev) => ({ ...prev, [userId]: !prevState }));
    setPendingFollowMap((prev) => ({ ...prev, [userId]: true }));

    try {
      const res = await interactionService.toggleFollow(userId);
      if (typeof res?.isFollowing === 'boolean') {
        setFollowingMap((prev) => ({ ...prev, [userId]: res.isFollowing }));
      }
    } catch {
      setFollowingMap((prev) => ({ ...prev, [userId]: prevState }));
    } finally {
      setPendingFollowMap((prev) => ({ ...prev, [userId]: false }));
    }
  };

  return (
    <div className="sticky top-0 h-screen flex flex-col justify-between gap-4 py-3 px-4 w-full overflow-y-auto">
      <div className="flex flex-col gap-4">
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="relative w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search creators & topics"
            aria-label="Search creators and topics"
            className="w-full pl-11 pr-4 py-2.5 rounded-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500 focus:bg-zinc-950 transition-colors"
          />
        </form>

        {/* Who to Follow */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-3.5">
          <div className="flex items-center gap-2 text-zinc-100 font-semibold text-sm">
            <Sparkles className="w-4 h-4 text-sky-400" />
            <h3>Who to follow</h3>
          </div>

          {isLoadingUsers ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="flex items-center justify-between gap-3 animate-pulse">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-zinc-800" />
                    <div className="space-y-1.5">
                      <div className="w-24 h-3 rounded bg-zinc-800" />
                      <div className="w-16 h-2.5 rounded bg-zinc-900" />
                    </div>
                  </div>
                  <div className="w-16 h-7 rounded-full bg-zinc-800" />
                </div>
              ))}
            </div>
          ) : suggestedUsers.length > 0 ? (
            <div className="space-y-3">
              {suggestedUsers.slice(0, 5).map((account) => {
                const accountId = account._id || account.id;
                const isFollowing = Boolean(followingMap[accountId]);
                return (
                  <div
                    key={accountId}
                    className="flex items-center justify-between gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => navigate(`/profile/${accountId}`)}
                      className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-90 transition-opacity"
                    >
                      <Avatar
                        src={account.avatarUrl}
                        name={account.name}
                        username={account.username}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-zinc-100 truncate leading-tight">
                          {account.name || account.username}
                        </p>
                        <p className="text-xs text-zinc-500 truncate leading-tight">
                          @{account.username}
                        </p>
                      </div>
                    </button>

                    <Button
                      variant={isFollowing ? 'outline' : 'primary'}
                      size="xs"
                      disabled={Boolean(pendingFollowMap[accountId])}
                      onClick={() => handleFollow(accountId)}
                      className="shrink-0"
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </Button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-zinc-500 leading-relaxed">
              No creator suggestions right now. Explore to discover people.
            </p>
          )}
        </section>

        {/* Trending Topics (Curated fallback until backend trending endpoint is added) */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
          <div className="flex items-center gap-2 text-zinc-100 font-semibold text-sm">
            <TrendingUp className="w-4 h-4 text-sky-400" />
            <h3>Trending</h3>
          </div>

          <div className="divide-y divide-zinc-800/70">
            {CURATED_TOPICS.map((item) => (
              <button
                key={item.tag}
                type="button"
                onClick={() =>
                  navigate(`/explore?q=${encodeURIComponent(item.tag)}`)
                }
                className="w-full text-left py-2.5 first:pt-0 last:pb-0 flex items-center justify-between group"
              >
                <div>
                  <p className="text-[11px] text-zinc-500 font-medium">
                    {item.category}
                  </p>
                  <p className="text-sm font-semibold text-zinc-200 group-hover:text-sky-400 transition-colors">
                    #{item.tag}
                  </p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-sky-400 transition-colors" />
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="text-[11px] text-zinc-600 px-2 space-y-1">
        <div className="flex flex-wrap gap-x-2 gap-y-1">
          <span>Terms</span>
          <span>·</span>
          <span>Privacy</span>
          <span>·</span>
          <span>Accessibility</span>
        </div>
        <p>© 2026 NewsFeed</p>
      </footer>
    </div>
  );
}
