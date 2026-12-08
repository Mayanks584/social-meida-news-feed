import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, AlertCircle } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { Button } from '../common/Button';
import { MediaPreview } from './MediaPreview';
import { postService } from '../../services/postService';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';

const MAX_CHARS = 500;
const MAX_FILES = 5;

export function PostComposer({
  onPostCreated,
  placeholder = "What's happening?",
  autoFocus = false,
  compact = false,
  className,
}) {
  const { user, isAuthenticated } = useAuth();
  const [content, setContent] = useState('');
  const [mediaItems, setMediaItems] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);
  const mediaItemsRef = useRef(mediaItems);
  mediaItemsRef.current = mediaItems;

  useEffect(() => {
    return () => {
      mediaItemsRef.current.forEach((item) => {
        if (item.url) URL.revokeObjectURL(item.url);
      });
    };
  }, []);

  const remainingChars = MAX_CHARS - content.length;
  const isOverLimit = remainingChars < 0;
  const canSubmit =
    isAuthenticated &&
    !isSubmitting &&
    !isOverLimit &&
    (content.trim().length > 0 || mediaItems.length > 0);

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;

    setError(null);
    const availableSlots = MAX_FILES - mediaItems.length;
    if (availableSlots <= 0) {
      setError(`You can attach up to ${MAX_FILES} files per post.`);
      return;
    }

    const accepted = selected.slice(0, availableSlots);
    if (selected.length > availableSlots) {
      setError(`Only the first ${availableSlots} file(s) were added (max ${MAX_FILES}).`);
    }

    const newItems = accepted.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      file,
      type: file.type,
      url: URL.createObjectURL(file),
    }));

    setMediaItems((prev) => [...prev, ...newItems]);
  };

  const handleRemoveMedia = (id) => {
    setMediaItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.url) URL.revokeObjectURL(target.url);
      return prev.filter((item) => item.id !== id);
    });
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    setIsSubmitting(true);
    setError(null);

    try {
      let payload;
      if (mediaItems.length > 0) {
        const formData = new FormData();
        formData.append('content', content.trim());
        mediaItems.forEach((item) => {
          formData.append('media', item.file);
        });
        payload = formData;
      } else {
        payload = { content: content.trim() };
      }

      const createdPost = await postService.createPost(payload);

      mediaItems.forEach((item) => {
        if (item.url) URL.revokeObjectURL(item.url);
      });
      setContent('');
      setMediaItems([]);
      onPostCreated?.(createdPost);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Failed to publish post. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        'px-4 py-3.5 border-b border-zinc-800/80 bg-black',
        className
      )}
    >
      <div className="flex gap-3">
        <Avatar
          src={user?.avatarUrl}
          name={user?.name}
          username={user?.username}
          size="md"
        />

        <div className="flex-1 min-w-0">
          <textarea
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (error) setError(null);
            }}
            placeholder={
              isAuthenticated ? placeholder : 'Sign in to share a post...'
            }
            disabled={!isAuthenticated || isSubmitting}
            autoFocus={autoFocus}
            rows={compact ? 2 : 3}
            className="w-full resize-none bg-transparent text-[15px] text-white placeholder:text-zinc-500 focus:outline-none leading-relaxed"
          />

          <MediaPreview items={mediaItems} onRemove={handleRemoveMedia} />

          {error && (
            <div className="mt-2.5 flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-3 pt-2.5 border-t border-zinc-900 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                disabled={!isAuthenticated || isSubmitting || mediaItems.length >= MAX_FILES}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={!isAuthenticated || isSubmitting || mediaItems.length >= MAX_FILES}
                aria-label="Attach media"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-sky-400 hover:bg-sky-500/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-xs font-medium"
              >
                <ImagePlus className="w-4 h-4" />
                <span>
                  Media{mediaItems.length > 0 ? ` (${mediaItems.length}/${MAX_FILES})` : ''}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              {content.length > 0 && (
                <span
                  className={cn(
                    'text-xs tabular-nums',
                    isOverLimit
                      ? 'text-red-400 font-semibold'
                      : remainingChars <= 50
                        ? 'text-amber-400'
                        : 'text-zinc-500'
                  )}
                >
                  {remainingChars}
                </span>
              )}

              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isSubmitting}
                disabled={!canSubmit}
              >
                Post
              </Button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

export default PostComposer;
