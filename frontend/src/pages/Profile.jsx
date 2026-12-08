import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  UserPlus,
  Check,
  Settings as SettingsIcon,
  FileText,
  Heart,
  Users,
} from 'lucide-react';
import { userService } from '../services/userService';
import { interactionService } from '../services/interactionService';
import { useAuth } from '../hooks/useAuth';
import { formatCount, cn } from '../utils/cn';
import { Avatar } from '../components/common/Avatar';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Loader } from '../components/common/Loader';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { EmptyState } from '../components/common/EmptyState';
import { PostCard } from '../components/feed/PostCard';

export function Profile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, isAuthenticated } = useAuth();

  const [profileUser, setProfileUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFollowLoading, setIsFollowLoading] = useState(false);

  // Tabs: 'posts' | 'likes'
  const [activeTab, setActiveTab] = useState('posts');
  const [likedPosts, setLikedPosts] = useState([]);
  const [isLikesLoading, setIsLikesLoading] = useState(false);
  const [likesLoaded, setLikesLoaded] = useState(false);

  // Followers / Following modal
  const [followModalType, setFollowModalType] = useState(null); // 'followers' | 'following' | null
  const [followList, setFollowList] = useState([]);
  const [followPage, setFollowPage] = useState(1);
  const [followHasMore, setFollowHasMore] = useState(false);
  const [isFollowListLoading, setIsFollowListLoading] = useState(false);

  const isOwnProfile = Boolean(
    currentUser?._id && (currentUser._id === id || currentUser._id === profileUser?._id)
  );

  const loadProfile = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError('');
    try {
      const data = await userService.getProfile(id);
      setProfileUser(data?.user || null);
      setPosts(Array.isArray(data?.posts) ? data.posts : []);
      setIsFollowing(Boolean(data?.isFollowing));
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Unable to load profile.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setActiveTab('posts');
    setLikedPosts([]);
    setLikesLoaded(false);
    setFollowModalType(null);
    loadProfile();
  }, [id, loadProfile]);

  const loadLikedPosts = useCallback(async () => {
    if (!isOwnProfile || !isAuthenticated) return;
    setIsLikesLoading(true);
    try {
      const data = await interactionService.getLikedPosts({ page: 1, limit: 20 });
      setLikedPosts(Array.isArray(data?.posts) ? data.posts : []);
      setLikesLoaded(true);
    } catch {
      setLikedPosts([]);
    } finally {
      setIsLikesLoading(false);
    }
  }, [isOwnProfile, isAuthenticated]);

  useEffect(() => {
    if (activeTab === 'likes' && isOwnProfile && !likesLoaded) {
      loadLikedPosts();
    }
  }, [activeTab, isOwnProfile, likesLoaded, loadLikedPosts]);

  const handleToggleFollow = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!profileUser?._id || isFollowLoading) return;

    const prevFollowing = isFollowing;
    const prevCount = profileUser.followersCount ?? 0;

    setIsFollowLoading(true);
    setIsFollowing(!prevFollowing);
    setProfileUser((prev) =>
      prev
        ? {
            ...prev,
            followersCount: Math.max(0, prevCount + (prevFollowing ? -1 : 1)),
          }
        : prev
    );

    try {
      const res = await interactionService.toggleFollow(profileUser._id);
      if (typeof res?.isFollowing === 'boolean') {
        setIsFollowing(res.isFollowing);
      }
      if (typeof res?.followersCount === 'number') {
        setProfileUser((prev) =>
          prev ? { ...prev, followersCount: res.followersCount } : prev
        );
      }
    } catch {
      setIsFollowing(prevFollowing);
      setProfileUser((prev) =>
        prev ? { ...prev, followersCount: prevCount } : prev
      );
    } finally {
      setIsFollowLoading(false);
    }
  };

  const fetchFollowModalList = useCallback(
    async (type, pageNum = 1, append = false) => {
      if (!profileUser?._id) return;
      setIsFollowListLoading(true);
      try {
        const res =
          type === 'followers'
            ? await userService.getFollowers(profileUser._id, {
                page: pageNum,
                limit: 20,
              })
            : await userService.getFollowing(profileUser._id, {
                page: pageNum,
                limit: 20,
              });

        const items =
          type === 'followers'
            ? res?.followers || []
            : res?.following || [];

        setFollowList((prev) => (append ? [...prev, ...items] : items));
        setFollowPage(pageNum);
        setFollowHasMore(Boolean(res?.pagination?.hasMore));
      } catch {
        if (!append) setFollowList([]);
      } finally {
        setIsFollowListLoading(false);
      }
    },
    [profileUser?._id]
  );

  const openFollowModal = (type) => {
    setFollowModalType(type);
    setFollowList([]);
    setFollowPage(1);
    setFollowHasMore(false);
    fetchFollowModalList(type, 1, false);
  };

  const handlePostUpdated = (updatedPost) => {
    if (!updatedPost?._id) return;
    setPosts((prev) =>
      prev.map((p) => (p._id === updatedPost._id ? updatedPost : p))
    );
    setLikedPosts((prev) =>
      prev.map((p) => (p._id === updatedPost._id ? updatedPost : p))
    );
  };

  const handlePostDeleted = (postId) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
    setLikedPosts((prev) => prev.filter((p) => p._id !== postId));
  };

  const joinedLabel = profileUser?.createdAt
    ? new Date(profileUser.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : null;

  return (
    <div className="min-h-screen">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-zinc-800 px-4 py-2.5 flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="p-1.5 -ml-1.5 rounded-full text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-white truncate leading-tight">
            {profileUser?.name || profileUser?.username || 'Profile'}
          </h1>
          {profileUser && (
            <p className="text-xs text-zinc-500">
              {formatCount(posts.length)} {posts.length === 1 ? 'post' : 'posts'}
            </p>
          )}
        </div>
      </header>

      {isLoading ? (
        <div className="py-16">
          <Loader size="md" label="Loading profile..." />
        </div>
      ) : error || !profileUser ? (
        <div className="p-4">
          <ErrorMessage
            title="Profile unavailable"
            message={error || 'User not found.'}
            onRetry={loadProfile}
          />
        </div>
      ) : (
        <>
          {/* Banner */}
          <div className="h-32 sm:h-40 bg-gradient-to-r from-zinc-900 via-zinc-800/80 to-sky-950/50 border-b border-zinc-800" />

          {/* Profile Info */}
          <div className="px-4 pb-4 border-b border-zinc-800">
            <div className="flex items-end justify-between -mt-12 sm:-mt-14 mb-3">
              <Avatar
                src={profileUser.avatarUrl}
                name={profileUser.name}
                username={profileUser.username}
                size="2xl"
                className="ring-4 ring-black bg-zinc-900"
              />

              {isOwnProfile ? (
                <Link to="/settings">
                  <Button variant="outline" size="sm">
                    <SettingsIcon className="w-4 h-4 mr-1.5" />
                    Edit profile
                  </Button>
                </Link>
              ) : (
                <Button
                  variant={isFollowing ? 'outline' : 'primary'}
                  size="sm"
                  isLoading={isFollowLoading}
                  onClick={handleToggleFollow}
                >
                  {isFollowing ? (
                    <>
                      <Check className="w-4 h-4 mr-1" />
                      Following
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4 mr-1" />
                      Follow
                    </>
                  )}
                </Button>
              )}
            </div>

            <div>
              <h2 className="text-xl font-bold text-white leading-tight">
                {profileUser.name || profileUser.username}
              </h2>
              <p className="text-sm text-zinc-500">@{profileUser.username}</p>
            </div>

            {profileUser.bio && (
              <p className="mt-3 text-sm text-zinc-200 whitespace-pre-wrap leading-relaxed">
                {profileUser.bio}
              </p>
            )}

            {joinedLabel && (
              <div className="mt-3 flex items-center gap-1.5 text-xs text-zinc-500">
                <Calendar className="w-3.5 h-3.5" />
                <span>Joined {joinedLabel}</span>
              </div>
            )}

            {/* Stats */}
            <div className="mt-3 flex items-center gap-5 text-sm">
              <button
                type="button"
                onClick={() => openFollowModal('following')}
                className="hover:underline text-left"
              >
                <span className="font-bold text-white">
                  {formatCount(profileUser.followingCount ?? 0)}
                </span>{' '}
                <span className="text-zinc-500">Following</span>
              </button>

              <button
                type="button"
                onClick={() => openFollowModal('followers')}
                className="hover:underline text-left"
              >
                <span className="font-bold text-white">
                  {formatCount(profileUser.followersCount ?? 0)}
                </span>{' '}
                <span className="text-zinc-500">Followers</span>
              </button>
            </div>
          </div>

          {/* Profile Tabs */}
          <div
            className={cn(
              'grid border-b border-zinc-800',
              isOwnProfile ? 'grid-cols-2' : 'grid-cols-1'
            )}
          >
            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              className={cn(
                'relative py-3 text-sm font-medium transition-colors hover:bg-zinc-900/60',
                activeTab === 'posts' ? 'text-white font-semibold' : 'text-zinc-500'
              )}
            >
              Posts
              {activeTab === 'posts' && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-sky-500" />
              )}
            </button>

            {isOwnProfile && (
              <button
                type="button"
                onClick={() => setActiveTab('likes')}
                className={cn(
                  'relative py-3 text-sm font-medium transition-colors hover:bg-zinc-900/60',
                  activeTab === 'likes' ? 'text-white font-semibold' : 'text-zinc-500'
                )}
              >
                Likes
                {activeTab === 'likes' && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-sky-500" />
                )}
              </button>
            )}
          </div>

          {/* Tab Content */}
          {activeTab === 'posts' ? (
            posts.length > 0 ? (
              <div>
                {posts.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    onPostUpdated={handlePostUpdated}
                    onDelete={handlePostDeleted}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={FileText}
                title="No posts yet"
                description={
                  isOwnProfile
                    ? 'Share your first post from the home feed.'
                    : `@${profileUser.username} hasn't posted anything yet.`
                }
              />
            )
          ) : isLikesLoading ? (
            <div className="py-12">
              <Loader size="md" label="Loading liked posts..." />
            </div>
          ) : likedPosts.length > 0 ? (
            <div>
              {likedPosts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  onPostUpdated={handlePostUpdated}
                  onDelete={handlePostDeleted}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Heart}
              title="No liked posts yet"
              description="Posts you like will appear here."
            />
          )}
        </>
      )}

      {/* Followers / Following Modal */}
      <Modal
        isOpen={Boolean(followModalType)}
        onClose={() => setFollowModalType(null)}
        title={followModalType === 'followers' ? 'Followers' : 'Following'}
        maxWidth="max-w-md"
      >
        {isFollowListLoading && followList.length === 0 ? (
          <div className="py-10">
            <Loader size="md" />
          </div>
        ) : followList.length === 0 ? (
          <EmptyState
            icon={Users}
            title={
              followModalType === 'followers'
                ? 'No followers yet'
                : 'Not following anyone yet'
            }
            description={
              followModalType === 'followers'
                ? 'When people follow this account, they will appear here.'
                : 'Accounts followed by this user will appear here.'
            }
          />
        ) : (
          <div className="divide-y divide-zinc-800/70 max-h-[60vh] overflow-y-auto">
            {followList.map((person) => (
              <Link
                key={person._id}
                to={`/profile/${person._id}`}
                onClick={() => setFollowModalType(null)}
                className="flex items-center gap-3 py-3 px-2 hover:bg-zinc-900/70 rounded-xl transition-colors"
              >
                <Avatar
                  src={person.avatarUrl}
                  name={person.name}
                  username={person.username}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">
                    {person.name || person.username}
                  </p>
                  <p className="text-xs text-zinc-500 truncate">@{person.username}</p>
                </div>
              </Link>
            ))}

            {followHasMore && (
              <div className="pt-3 flex justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  isLoading={isFollowListLoading}
                  onClick={() =>
                    fetchFollowModalList(followModalType, followPage + 1, true)
                  }
                >
                  Load more
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default Profile;
