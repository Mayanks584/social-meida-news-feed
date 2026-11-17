import React, { useState } from 'react';
import { Heart, MessageCircle, Share2, Bookmark } from 'lucide-react';
import { interactionService } from '../../services/interactionService';
import { cn } from '../../utils/cn';

export function PostActions({
  postId,
  initialLikes = 0,
  initialComments = 0,
  isLiked: initialIsLiked = false,
  isBookmarked: initialIsBookmarked = false,
  onCommentClick,
}) {
  const [likes, setLikes] = useState(initialLikes);
  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [isBookmarked, setIsBookmarked] = useState(initialIsBookmarked);
  const [isLiking, setIsLiking] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleLike = async (e) => {
    e.stopPropagation();
    if (isLiking) return;

    // Optimistic UI update
    const prevLikes = likes;
    const prevIsLiked = isLiked;
    setIsLiked(!prevIsLiked);
    setLikes((prev) => (prevIsLiked ? Math.max(0, prev - 1) : prev + 1));
    setIsLiking(true);

    try {
      const result = await interactionService.toggleLike(postId, 'post');
      if (result) {
        if (typeof result.isLiked === 'boolean') setIsLiked(result.isLiked);
        if (typeof result.likeCount === 'number') setLikes(result.likeCount);
      }
    } catch {
      setIsLiked(prevIsLiked);
      setLikes(prevLikes);
    } finally {
      setIsLiking(false);
    }
  };

  const handleBookmark = (e) => {
    e.stopPropagation();
    setIsBookmarked((prev) => !prev);
  };

  const handleShare = async (e) => {
    e.stopPropagation();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'NewsFeed Post',
          url: window.location.href,
        });
      } catch {
        // User cancelled share dialog
      }
    } else {
      navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="flex items-center justify-between mt-3 text-neutral-400 max-w-md -ml-2 text-xs select-none">
      {/* Comments */}
      <button
        type="button"
        onClick={onCommentClick}
        className="group flex items-center gap-1.5 p-2 rounded-full hover:text-sky-400 hover:bg-sky-500/10 transition-colors"
        title="Reply"
      >
        <MessageCircle className="w-4 h-4 stroke-[1.8] group-hover:scale-105 transition-transform" />
        {initialComments > 0 && (
          <span className="font-mono text-xs">{initialComments}</span>
        )}
      </button>

      {/* Like Button */}
      <button
        type="button"
        onClick={handleLike}
        className={cn(
          'group flex items-center gap-1.5 p-2 rounded-full transition-colors',
          isLiked
            ? 'text-rose-500'
            : 'hover:text-rose-500 hover:bg-rose-500/10'
        )}
        title="Like"
      >
        <Heart
          className={cn(
            'w-4 h-4 stroke-[1.8] transition-transform duration-150',
            isLiked ? 'fill-rose-500 scale-110' : 'group-hover:scale-110'
          )}
        />
        {likes > 0 && <span className="font-mono text-xs">{likes}</span>}
      </button>

      {/* Bookmark Button */}
      <button
        type="button"
        onClick={handleBookmark}
        className={cn(
          'group flex items-center gap-1.5 p-2 rounded-full transition-colors',
          isBookmarked
            ? 'text-amber-400'
            : 'hover:text-amber-400 hover:bg-amber-400/10'
        )}
        title="Save"
      >
        <Bookmark
          className={cn(
            'w-4 h-4 stroke-[1.8] transition-transform duration-150',
            isBookmarked ? 'fill-amber-400 scale-105' : 'group-hover:scale-105'
          )}
        />
      </button>

      {/* Share Button */}
      <button
        type="button"
        onClick={handleShare}
        className="group flex items-center gap-1 p-2 rounded-full hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
        title={copied ? 'Copied link!' : 'Share'}
      >
        <Share2 className="w-4 h-4 stroke-[1.8] group-hover:scale-105 transition-transform" />
        {copied && <span className="text-[10px] text-emerald-400">Copied</span>}
      </button>
    </div>
  );
}
