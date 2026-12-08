import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Compass, Home as HomeIcon, Clock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/common/Button';

export function Bookmarks() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-zinc-800 px-4 py-3">
        <h1 className="text-xl font-bold text-white leading-tight">Bookmarks</h1>
        {isAuthenticated && user?.username && (
          <p className="text-xs text-zinc-500">@{user.username}</p>
        )}
      </header>

      {/* Graceful Pending Backend Placeholder */}
      <div className="px-6 py-16 flex flex-col items-center text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-5 shadow-lg shadow-black/40">
          <Bookmark className="w-8 h-8 text-sky-400" />
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-sky-500/10 text-sky-400 border border-sky-500/20 mb-4">
          <Clock className="w-3.5 h-3.5" />
          Backend endpoint pending
        </span>

        <h2 className="text-2xl font-bold text-white mb-2">Save posts for later</h2>
        <p className="text-sm text-zinc-400 leading-relaxed mb-8">
          Bookmarks are coming soon. Once the bookmark API endpoint is enabled on the server,
          your saved posts and threads will appear right here.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link to="/explore">
            <Button variant="primary" size="md">
              <Compass className="w-4 h-4 mr-2" />
              Explore posts
            </Button>
          </Link>
          <Link to="/">
            <Button variant="outline" size="md">
              <HomeIcon className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Bookmarks;
