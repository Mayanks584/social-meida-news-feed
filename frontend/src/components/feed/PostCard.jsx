import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { PostMedia } from './PostMedia';
import { PostActions } from './PostActions';
import { postService } from '../../services/postService';
import { useAuth } from '../../hooks/useAuth';
import { cn, formatDate } from '../../utils/cn';

function renderFormattedContent(text) {
  if (!text) return null;
  const parts = text.split(/([@#][a-zA-Z0-9_]+)/g);
  return parts.map((part, idx) => {
    if (/^[@#][a-zA-Z0-9_]+$/.test(part)) {
      return (
        <span key={idx} className="text-sky-400 font-medium">
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function PostCard({
  post,
  onDelete,
  onPostUpdated,
  onCommentClick,
  isDetail = false,
  className,
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!post) return null;

  const author =
    typeof post.authorId === 'object' && post.authorId !== null
      ? post.authorId
      : post.author || {};
  const authorId =
    author._id || (typeof post.authorId === 'string' ? post.authorId : '');
  const isOwner = Boolean(user?._id && authorId && user._id === authorId);

  const handleCardClick = () => {
    if (isDetail || !post._id) return;
    navigate(`/post/${post._id}`);
  };

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }

    setIsDeleting(true);
    try {
      await postService.deletePost(post._id);
      onDelete?.(post._id);
    } catch {
      setIsDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <article
      onClick={handleCardClick}
      className={cn(
        'px-4 py-4 transition-colors',
        !isDetail && 'cursor-pointer hover:bg-zinc-950/80',
        isDeleting && 'opacity-50 pointer-events-none',
        className
      )}
    >
      <div className="flex gap-3">
        <Link
          to={authorId ? `/profile/${authorId}` : '#'}
          onClick={(e) => e.stopPropagation()}
          className="shrink-0"
        >
          <Avatar
            src={author.avatarUrl}
            name={author.name}
            username={author.username}
            size="md"
          />
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <Link
                to={authorId ? `/profile/${authorId}` : '#'}
                onClick={(e) => e.stopPropagation()}
                className="font-semibold text-[15px] text-white hover:underline truncate"
              >
                {author.name || author.username || 'User'}
              </Link>
              {author.username && (
                <Link
                  to={authorId ? `/profile/${authorId}` : '#'}
                  onClick={(e) => e.stopPropagation()}
                  className="text-sm text-zinc-500 truncate"
                >
                  @{author.username}
                </Link>
              )}
              {post.createdAt && (
                <>
                  <span className="text-zinc-600 text-xs">·</span>
                  <time
                    dateTime={post.createdAt}
                    className="text-sm text-zinc-500 shrink-0"
                  >
                    {formatDate(post.createdAt)}
                  </time>
                </>
              )}
            </div>

            {isOwner && (
              <div
                className="flex items-center gap-1 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                {confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="text-xs font-medium px-2.5 py-1 rounded-full bg-red-500/15 text-red-400 hover:bg-red-500/25 transition-colors"
                    >
                      {isDeleting ? 'Deleting...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="text-xs px-2 py-1 rounded-full text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleDelete}
                    aria-label="Delete post"
                    className="p-1.5 rounded-full text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {post.content && (
            <p className="mt-1 text-[15px] leading-relaxed text-zinc-100 whitespace-pre-wrap break-words">
              {renderFormattedContent(post.content)}
            </p>
          )}

          <PostMedia media={post.media} />

          <PostActions
            post={post}
            onPostUpdated={onPostUpdated}
            onCommentClick={onCommentClick}
          />
        </div>
      </div>
    </article>
  );
}

export default PostCard;
