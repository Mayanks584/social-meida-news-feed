import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Share2, Check } from 'lucide-react';
import { interactionService } from '../../services/interactionService';
import { useAuth } from '../../hooks/useAuth';
import { cn, formatCount } from '../../utils/cn';

export function PostActions({ post, onPostUpdated, onCommentClick, className }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [isLiked, setIsLiked] = useState(Boolean(post?.isLiked));
  const [likeCount, setLikeCount] = useState(Number(post?.likeCount) || 0);
  const [isLiking, setIsLiking] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setIsLiked(Boolean(post?.isLiked));
    setLikeCount(Number(post?.likeCount) || 0);
  }, [post?._id, post?.isLiked, post?.likeCount]);

  const commentCount = Number(post?.commentCount) || 0;

  const handleLike = async (e) => {
    e.stopPropagation();
    if (!post?._id || isLiking) return;

    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const prevLiked = isLiked;
    const prevCount = likeCount;
    const optimisticLiked = !prevLiked;
    const optimisticCount = Math.max(0, prevCount + (optimisticLiked ? 1 : -1));

    setIsLiked(optimisticLiked);
    setLikeCount(optimisticCount);
    setIsLiking(true);

    onPostUpdated?.(post._id, (current) => ({
      ...current,
      isLiked: optimisticLiked,
      likeCount: optimisticCount,
    }));

    try {
      const result = await interactionService.toggleLike(post._id, 'post');
      const serverLiked =
        typeof result?.isLiked === 'boolean' ? result.isLiked : optimisticLiked;
      const serverCount =
        typeof result?.likeCount === 'number' ? result.likeCount : optimisticCount;

      setIsLiked(serverLiked);
      setLikeCount(serverCount);
      onPostUpdated?.(post._id, (current) => ({
        ...current,
        isLiked: serverLiked,
        likeCount: serverCount,
      }));
    } catch {
      setIsLiked(prevLiked);
      setLikeCount(prevCount);
      onPostUpdated?.(post._id, (current) => ({
        ...current,
        isLiked: prevLiked,
        likeCount: prevCount,
      }));
    } finally {
      setIsLiking(false);
    }
  };

  const handleComment = (e) => {
    e.stopPropagation();
    if (onCommentClick) {
      onCommentClick(e);
    } else if (post?._id) {
      navigate(`/post/${post._id}`);
    }
  };

  const handleShare = async (e) => {
    e.stopPropagation();
    if (!post?._id) return;
    const shareUrl = `${window.location.origin}/post/${post._id}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission failures gracefully
    }
  };

  return (
    <div
      className={cn(
        'mt-3 flex items-center justify-between max-w-sm text-zinc-500',
        className
      )}
    >
      <button
        type="button"
        onClick={handleLike}
        disabled={isLiking}
        aria-label={isLiked ? 'Unlike post' : 'Like post'}
        className={cn(
          'group inline-flex items-center gap-1.5 text-xs transition-colors py-1 -ml-1.5 px-1.5 rounded-full hover:bg-rose-500/10',
          isLiked ? 'text-rose-500' : 'hover:text-rose-500'
        )}
      >
        <Heart
          className={cn(
            'w-[18px] h-[18px] transition-transform duration-150 group-active:scale-125',
            isLiked && 'fill-rose-500'
          )}
        />
        {likeCount > 0 && (
          <span className="tabular-nums">{formatCount(likeCount)}</span>
        )}
      </button>

      <button
        type="button"
        onClick={handleComment}
        aria-label="Comments"
        className="group inline-flex items-center gap-1.5 text-xs transition-colors py-1 px-1.5 rounded-full hover:text-sky-400 hover:bg-sky-500/10"
      >
        <MessageCircle className="w-[18px] h-[18px]" />
        {commentCount > 0 && (
          <span className="tabular-nums">{formatCount(commentCount)}</span>
        )}
      </button>

      <button
        type="button"
        onClick={handleShare}
        aria-label="Copy link to post"
        className={cn(
          'group inline-flex items-center gap-1.5 text-xs transition-colors py-1 px-1.5 rounded-full hover:bg-emerald-500/10',
          copied ? 'text-emerald-400' : 'hover:text-emerald-400'
        )}
      >
        {copied ? (
          <>
            <Check className="w-[18px] h-[18px]" />
            <span>Copied</span>
          </>
        ) : (
          <Share2 className="w-[18px] h-[18px]" />
        )}
      </button>
    </div>
  );
}

export default PostActions;
