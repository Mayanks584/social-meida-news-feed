import React, { useState } from 'react';
import { MoreHorizontal, Trash2 } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { PostMedia } from './PostMedia';
import { PostActions } from './PostActions';
import { formatDate } from '../../utils/cn';
import { useAuth } from '../../hooks/useAuth';
import { postService } from '../../services/postService';

export function PostCard({ post, onDelete }) {
  const { user } = useAuth();
  const [showMenu, setShowMenu] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!post) return null;

  const author = post.authorId || post.author || {};
  const isOwner = user && (user._id === author._id || user._id === author.id);

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;
    setIsDeleting(true);
    try {
      await postService.deletePost(post._id);
      if (onDelete) onDelete(post._id);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete post');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    // ponytail: subtle border-b separator and lightweight hover highlight
    <article className="border-b border-neutral-800/60 p-4 sm:p-4.5 transition-colors hover:bg-neutral-950/40">
      <div className="flex gap-3 sm:gap-3.5">
        {/* Author Avatar */}
        <Avatar
          src={author.avatarUrl || author.avatar}
          name={author.name}
          username={author.username}
          size="md"
          className="w-10 h-10 shrink-0 mt-0.5"
        />

        {/* Post Content */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between leading-tight mb-1">
            <div className="flex items-center gap-1.5 truncate">
              <span className="font-semibold text-neutral-100 text-[15px] truncate hover:underline cursor-pointer">
                {author.name || author.username || 'Anonymous'}
              </span>
              <span className="text-neutral-500 text-[13px] truncate">
                @{author.username || 'user'}
              </span>
              <span className="text-neutral-600 text-xs">·</span>
              <span className="text-neutral-500 text-[13px] whitespace-nowrap">
                {formatDate(post.createdAt)}
              </span>
            </div>

            {/* Post Options Menu */}
            <div className="relative">
              <button
                onClick={() => setShowMenu((prev) => !prev)}
                className="p-1.5 rounded-full text-neutral-500 hover:text-neutral-200 hover:bg-neutral-900 transition-colors"
                aria-label="More options"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {showMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowMenu(false)}
                  />
                  <div className="absolute right-0 top-6 z-20 w-36 rounded-xl border border-neutral-800 bg-neutral-950 p-1 shadow-2xl">
                    {isOwner ? (
                      <button
                        onClick={handleDelete}
                        disabled={isDeleting}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete Post
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setShowMenu(false);
                          alert('Report submitted to moderation');
                        }}
                        className="w-full text-left px-3 py-2 text-xs font-medium text-neutral-300 hover:bg-neutral-900 rounded-lg transition-colors"
                      >
                        Report Post
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Text Content */}
          {post.content && (
            <p className="text-[15px] text-neutral-200 whitespace-pre-wrap leading-relaxed break-words mt-1 max-w-3xl">
              {post.content}
            </p>
          )}

          {/* Attached Media (Image grid or Video player) */}
          <PostMedia media={post.media} />

          {/* Action Row */}
          <PostActions
            postId={post._id}
            initialLikes={post.likeCount || 0}
            initialComments={post.commentCount || 0}
            isLiked={post.isLiked}
            isBookmarked={post.isBookmarked}
          />
        </div>
      </div>
    </article>
  );
}
