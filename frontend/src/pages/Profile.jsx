import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar, Link2 } from 'lucide-react';
import { userService } from '../services/userService';
import { interactionService } from '../services/interactionService';
import { Avatar } from '../components/common/Avatar';
import { Button } from '../components/common/Button';
import { PostCard } from '../components/feed/PostCard';
import { FeedSkeleton } from '../components/feed/FeedSkeleton';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { useAuth } from '../hooks/useAuth';

export function Profile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const isSelf = currentUser && (currentUser._id === id || currentUser.id === id);

  useEffect(() => {
    async function loadProfile() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await userService.getProfile(id);
        if (data?.user) {
          setProfile(data.user);
          setPosts(data.posts || []);
          setIsFollowing(Boolean(data.isFollowing));
        } else if (data) {
          setProfile(data);
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
            `Profile endpoint GET /api/v1/users/profile/${id} returned an error.`
        );
      } finally {
        setIsLoading(false);
      }
    }

    if (id) loadProfile();
  }, [id]);

  const handleFollowToggle = async () => {
    setIsFollowing((prev) => !prev);
    try {
      await interactionService.toggleFollow(id);
    } catch {
      setIsFollowing((prev) => !prev);
    }
  };

  if (isLoading) return <FeedSkeleton count={3} />;
  if (error) return <div className="p-4"><ErrorMessage message={error} /></div>;
  if (!profile) return null;

  return (
    <div className="w-full">
      {/* Profile Header */}
      <div className="border-b border-neutral-800">
        {/* Banner Area */}
        <div className="h-36 sm:h-44 bg-neutral-900 border-b border-neutral-800" />

        {/* Profile Details */}
        <div className="px-4 pb-4">
          <div className="flex justify-between items-end -mt-14 mb-4">
            <Avatar
              src={profile.avatarUrl}
              name={profile.name}
              username={profile.username}
              size="xl"
              className="ring-4 ring-black"
            />
            {isSelf ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/settings')}
              >
                Edit profile
              </Button>
            ) : (
              <Button
                variant={isFollowing ? 'outline' : 'primary'}
                size="sm"
                onClick={handleFollowToggle}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </Button>
            )}
          </div>

          <div>
            <h1 className="text-lg font-bold text-neutral-100">{profile.name}</h1>
            <p className="text-xs text-neutral-500">@{profile.username}</p>
          </div>

          {profile.bio && (
            <p className="text-sm text-neutral-200 mt-3 whitespace-pre-wrap">
              {profile.bio}
            </p>
          )}

          <div className="flex flex-wrap gap-x-4 gap-y-2 mt-3 text-xs text-neutral-500">
            {profile.createdAt && (
              <div className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  Joined{' '}
                  {new Date(profile.createdAt).toLocaleDateString('en-US', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* User's Posts */}
      <div className="divide-y divide-neutral-800/80">
        {posts.length === 0 ? (
          <div className="text-center py-16 text-neutral-500 text-sm">
            No posts published by this account yet.
          </div>
        ) : (
          posts.map((post) => <PostCard key={post._id} post={post} />)
        )}
      </div>
    </div>
  );
}

