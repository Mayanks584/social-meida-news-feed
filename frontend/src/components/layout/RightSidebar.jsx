import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, TrendingUp, Sparkles } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { Button } from '../common/Button';
import { userService } from '../../services/userService';
import { interactionService } from '../../services/interactionService';
import { useAuth } from '../../hooks/useAuth';

export function RightSidebar() {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [trending, setTrending] = useState([]);
  const [followingMap, setFollowingMap] = useState({});
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    // ponytail: strictly fetch from backend without mock fallbacks
    let isMounted = true;

    async function loadSidebarData() {
      try {
        const users = await userService.getSuggestedUsers();
        if (isMounted && Array.isArray(users) && users.length > 0) {
          setSuggestedUsers(users);
        }
      } catch {
        // Backend not returning suggested users
      }

      try {
        const trends = await userService.getTrending();
        if (isMounted && Array.isArray(trends) && trends.length > 0) {
          setTrending(trends);
        }
      } catch {
        // Backend not returning trending topics
      }
    }

    loadSidebarData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleFollow = async (userId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setFollowingMap((prev) => ({ ...prev, [userId]: !prev[userId] }));
    try {
      await interactionService.toggleFollow(userId);
    } catch {
      setFollowingMap((prev) => ({ ...prev, [userId]: !prev[userId] }));
    }
  };

  return (
    <div className="sticky top-0 h-screen flex flex-col justify-between gap-4 py-4 px-4 w-full overflow-y-auto select-none">
      <div className="flex flex-col gap-4">
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="relative w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search news & creators"
            className="w-full pl-11 pr-4 py-2.5 rounded-full bg-neutral-900/80 border border-neutral-800 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-neutral-600 focus:bg-black transition-all"
          />
        </form>

        {/* Trending Topics (Strictly hidden when no live data from backend) */}
        {trending.length > 0 && (
          <section className="rounded-2xl border border-neutral-800/80 bg-neutral-950/40 p-4 space-y-3">
            <div className="flex items-center gap-2 text-neutral-100 font-semibold text-sm">
              <TrendingUp className="w-4 h-4 text-neutral-400" />
              <h3>Trending Now</h3>
            </div>
            <div className="divide-y divide-neutral-800/50">
              {trending.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() =>
                    navigate(`/explore?q=${encodeURIComponent(item.tag || item.title)}`)
                  }
                  className="cursor-pointer group py-2.5 first:pt-0 last:pb-0 flex justify-between items-start"
                >
                  <div>
                    <p className="text-[11px] text-neutral-500 font-medium">Trending</p>
                    <p className="text-sm font-semibold text-neutral-200 group-hover:underline">
                      #{item.tag || item.title}
                    </p>
                  </div>
                  {item.count && (
                    <span className="text-[11px] text-neutral-500 font-mono">
                      {item.count} posts
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Suggested Creators (Strictly hidden when no live data from backend) */}
        {suggestedUsers.length > 0 && (
          <section className="rounded-2xl border border-neutral-800/80 bg-neutral-950/40 p-4 space-y-3">
            <div className="flex items-center gap-2 text-neutral-100 font-semibold text-sm">
              <Sparkles className="w-4 h-4 text-neutral-400" />
              <h3>Who to Follow</h3>
            </div>
            <div className="space-y-3">
              {suggestedUsers.slice(0, 4).map((account) => {
                const isFollowing = followingMap[account._id];
                return (
                  <div
                    key={account._id}
                    className="flex items-center justify-between gap-2"
                  >
                    <div
                      onClick={() => navigate(`/profile/${account._id}`)}
                      className="flex items-center gap-2.5 min-w-0 cursor-pointer hover:opacity-90"
                    >
                      <Avatar
                        src={account.avatarUrl}
                        name={account.name}
                        username={account.username}
                        size="sm"
                      />
                      <div className="truncate text-xs">
                        <p className="font-semibold text-neutral-200 truncate leading-tight">
                          {account.name}
                        </p>
                        <p className="text-neutral-500 truncate leading-tight">
                          @{account.username}
                        </p>
                      </div>
                    </div>

                    <Button
                      variant={isFollowing ? 'outline' : 'primary'}
                      size="sm"
                      onClick={() => handleFollow(account._id)}
                      className="text-xs px-3 py-1 font-semibold"
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </Button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Clean Editorial Footer */}
      <footer className="text-[11px] text-neutral-600 px-3 space-y-1">
        <div className="flex flex-wrap gap-x-2 gap-y-1">
          <span className="hover:underline cursor-pointer">Terms</span>
          <span>·</span>
          <span className="hover:underline cursor-pointer">Privacy</span>
          <span>·</span>
          <span className="hover:underline cursor-pointer">Cookies</span>
        </div>
        <p>© 2026 NewsFeed Application</p>
      </footer>
    </div>
  );
}
