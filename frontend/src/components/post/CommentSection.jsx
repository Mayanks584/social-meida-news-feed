import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, MessageSquare, Pencil, Trash2, CornerDownRight } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { Button } from '../common/Button';
import { interactionService } from '../../services/interactionService';
import { useAuth } from '../../hooks/useAuth';
import { cn, formatCount, formatDate } from '../../utils/cn';

function buildCommentTree(flatComments) {
  const map = new Map();
  const roots = [];

  flatComments.forEach((comment) => {
    map.set(comment._id, { ...comment, replies: [] });
  });

  flatComments.forEach((comment) => {
    const node = map.get(comment._id);
    if (comment.parentCommentId && map.has(comment.parentCommentId)) {
      map.get(comment.parentCommentId).replies.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

function CommentItem({
  comment,
  postId,
  currentUserId,
  isAuthenticated,
  depth = 0,
  onReplyAdded,
  onCommentUpdated,
  onCommentDeleted,
}) {
  const navigate = useNavigate();
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content || '');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isLiking, setIsLiking] = useState(false);

  const author =
    typeof comment.authorId === 'object' && comment.authorId !== null
      ? comment.authorId
      : {};
  const authorId =
    author._id || (typeof comment.authorId === 'string' ? comment.authorId : '');
  const isOwner = Boolean(currentUserId && authorId && currentUserId === authorId);

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (isLiking) return;

    const prevLiked = Boolean(comment.isLiked);
    const prevCount = Number(comment.likeCount) || 0;
    const optimisticLiked = !prevLiked;
    const optimisticCount = Math.max(0, prevCount + (optimisticLiked ? 1 : -1));

    setIsLiking(true);
    onCommentUpdated(comment._id, {
      isLiked: optimisticLiked,
      likeCount: optimisticCount,
    });

    try {
      const res = await interactionService.toggleLike(comment._id, 'comment');
      onCommentUpdated(comment._id, {
        isLiked: typeof res?.isLiked === 'boolean' ? res.isLiked : optimisticLiked,
        likeCount:
          typeof res?.likeCount === 'number' ? res.likeCount : optimisticCount,
      });
    } catch {
      onCommentUpdated(comment._id, {
        isLiked: prevLiked,
        likeCount: prevCount,
      });
    } finally {
      setIsLiking(false);
    }
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed || isSubmittingReply) return;

    setIsSubmittingReply(true);
    try {
      const created = await interactionService.addComment(
        postId,
        trimmed,
        comment._id
      );
      setReplyText('');
      setIsReplying(false);
      onReplyAdded(created);
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const trimmed = editText.trim();
    if (!trimmed || isSavingEdit) return;

    setIsSavingEdit(true);
    try {
      const updated = await interactionService.updateComment(
        postId,
        comment._id,
        trimmed
      );
      onCommentUpdated(comment._id, {
        content: updated?.content ?? trimmed,
        updatedAt: updated?.updatedAt,
      });
      setIsEditing(false);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setIsDeleting(true);
    try {
      const res = await interactionService.deleteComment(postId, comment._id);
      const deletedIds = Array.isArray(res?.deletedIds)
        ? res.deletedIds
        : [comment._id];
      const deletedCount = Number(res?.deletedCount) || deletedIds.length || 1;
      onCommentDeleted(deletedIds, deletedCount);
    } catch {
      setIsDeleting(false);
      setConfirmDelete(false);
    }
  };

  const shouldIndent = depth > 0 && depth <= 3;

  return (
    <div
      className={cn(
        shouldIndent && 'ml-4 pl-3 border-l border-zinc-800/90'
      )}
    >
      <div className={cn('py-3.5', isDeleting && 'opacity-50 pointer-events-none')}>
        <div className="flex gap-3">
          <Link to={authorId ? `/profile/${authorId}` : '#'} className="shrink-0">
            <Avatar
              src={author.avatarUrl}
              name={author.name}
              username={author.username}
              size="sm"
            />
          </Link>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                <Link
                  to={authorId ? `/profile/${authorId}` : '#'}
                  className="text-sm font-semibold text-white hover:underline truncate"
                >
                  {author.name || author.username || 'User'}
                </Link>
                {author.username && (
                  <span className="text-xs text-zinc-500 truncate">
                    @{author.username}
                  </span>
                )}
                {comment.createdAt && (
                  <>
                    <span className="text-zinc-600 text-xs">·</span>
                    <time className="text-xs text-zinc-500">
                      {formatDate(comment.createdAt)}
                    </time>
                  </>
                )}
              </div>

              {isOwner && !isEditing && (
                <div className="flex items-center gap-1 shrink-0">
                  {confirmDelete ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleDelete}
                        className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 hover:bg-red-500/25"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="text-[11px] px-2 py-0.5 rounded-full text-zinc-400 hover:text-zinc-200"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditText(comment.content || '');
                          setIsEditing(true);
                        }}
                        aria-label="Edit comment"
                        className="p-1 rounded-full text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleDelete}
                        aria-label="Delete comment"
                        className="p-1 rounded-full text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleEditSubmit} className="mt-2 space-y-2">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500 resize-none"
                  autoFocus
                />
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditing(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    isLoading={isSavingEdit}
                    disabled={!editText.trim()}
                  >
                    Save
                  </Button>
                </div>
              </form>
            ) : (
              <p className="mt-1 text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap break-words">
                {comment.content}
              </p>
            )}

            <div className="mt-2 flex items-center gap-4 text-xs text-zinc-500">
              <button
                type="button"
                onClick={handleToggleLike}
                disabled={isLiking}
                className={cn(
                  'inline-flex items-center gap-1 transition-colors hover:text-rose-500',
                  comment.isLiked && 'text-rose-500'
                )}
              >
                <Heart
                  className={cn(
                    'w-3.5 h-3.5',
                    comment.isLiked && 'fill-rose-500'
                  )}
                />
                {(Number(comment.likeCount) || 0) > 0 && (
                  <span className="tabular-nums">
                    {formatCount(comment.likeCount)}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate('/login');
                    return;
                  }
                  setIsReplying((prev) => !prev);
                }}
                className="inline-flex items-center gap-1 hover:text-sky-400 transition-colors"
              >
                <CornerDownRight className="w-3.5 h-3.5" />
                <span>Reply</span>
              </button>
            </div>

            {isReplying && (
              <form onSubmit={handleReplySubmit} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Reply to ${author.name || author.username || 'comment'}...`}
                  className="flex-1 rounded-full bg-zinc-900 border border-zinc-800 px-3.5 py-1.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-500"
                  autoFocus
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSubmittingReply}
                  disabled={!replyText.trim()}
                >
                  Reply
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>

      {Array.isArray(comment.replies) && comment.replies.length > 0 && (
        <div>
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply._id}
              comment={reply}
              postId={postId}
              currentUserId={currentUserId}
              isAuthenticated={isAuthenticated}
              depth={depth + 1}
              onReplyAdded={onReplyAdded}
              onCommentUpdated={onCommentUpdated}
              onCommentDeleted={onCommentDeleted}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CommentSection({ postId, onCommentCountChange, className }) {
  const { user, isAuthenticated } = useAuth();
  const [comments, setComments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadComments = useCallback(async () => {
    if (!postId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await interactionService.getComments(postId, {
        page: 1,
        limit: 100,
      });
      setComments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Failed to load comments.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const commentTree = useMemo(() => buildCommentTree(comments), [comments]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    const trimmed = newComment.trim();
    if (!trimmed || isSubmitting || !postId) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const created = await interactionService.addComment(postId, trimmed, null);
      if (created) {
        setComments((prev) => [created, ...prev]);
        onCommentCountChange?.(1);
      }
      setNewComment('');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Failed to post comment.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReplyAdded = useCallback(
    (createdReply) => {
      if (!createdReply) return;
      setComments((prev) => [...prev, createdReply]);
      onCommentCountChange?.(1);
    },
    [onCommentCountChange]
  );

  const handleCommentUpdated = useCallback((commentId, patch) => {
    setComments((prev) =>
      prev.map((c) => (c._id === commentId ? { ...c, ...patch } : c))
    );
  }, []);

  const handleCommentDeleted = useCallback(
    (deletedIds, deletedCount) => {
      const idSet = new Set(deletedIds.map(String));
      setComments((prev) => prev.filter((c) => !idSet.has(String(c._id))));
      onCommentCountChange?.(-deletedCount);
    },
    [onCommentCountChange]
  );

  return (
    <section className={cn('border-t border-zinc-800/80', className)}>
      <form
        onSubmit={handleAddComment}
        className="px-4 py-3.5 border-b border-zinc-800/80 flex items-start gap-3"
      >
        <Avatar
          src={user?.avatarUrl}
          name={user?.name}
          username={user?.username}
          size="sm"
        />
        <div className="flex-1 flex items-center gap-2">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder={
              isAuthenticated
                ? 'Post your reply...'
                : 'Sign in to join the conversation'
            }
            disabled={!isAuthenticated || isSubmitting}
            className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none py-1.5"
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            disabled={!isAuthenticated || !newComment.trim()}
          >
            Reply
          </Button>
        </div>
      </form>

      {error && (
        <div className="px-4 py-3 text-xs text-red-400 bg-red-500/10 border-b border-red-500/20">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="px-4 py-8 flex justify-center">
          <div className="w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : commentTree.length === 0 ? (
        <div className="px-4 py-12 text-center">
          <MessageSquare className="w-7 h-7 text-zinc-600 mx-auto mb-2" />
          <p className="text-sm text-zinc-400">No replies yet</p>
          <p className="text-xs text-zinc-600 mt-0.5">
            Be the first to share your thoughts.
          </p>
        </div>
      ) : (
        <div className="px-4 divide-y divide-zinc-800/60">
          {commentTree.map((comment) => (
            <CommentItem
              key={comment._id}
              comment={comment}
              postId={postId}
              currentUserId={user?._id}
              isAuthenticated={isAuthenticated}
              onReplyAdded={handleReplyAdded}
              onCommentUpdated={handleCommentUpdated}
              onCommentDeleted={handleCommentDeleted}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default CommentSection;

