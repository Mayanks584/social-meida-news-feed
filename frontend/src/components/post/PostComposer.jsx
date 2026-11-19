import React, { useState, useRef } from 'react';
import {
  Image,
  Video,
  Smile,
  BarChart2,
  Calendar,
  Globe,
  AlertCircle,
} from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { Button } from '../common/Button';
import { MediaPreview } from './MediaPreview';
import { useAuth } from '../../hooks/useAuth';
import { postService } from '../../services/postService';

const MAX_CHARS = 280;

export function PostComposer({ onPostCreated, isModal = false, onCloseModal }) {
  const { user, isAuthenticated } = useAuth();
  const [content, setContent] = useState('');
  const [mediaFiles, setMediaFiles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  const handleTextChange = (e) => {
    setContent(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.max(80, textareaRef.current.scrollHeight)}px`;
    }
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;

    const newItems = selected.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));

    setMediaFiles((prev) => [...prev, ...newItems].slice(0, 4));
    e.target.value = '';
  };

  const removeMedia = (index) => {
    setMediaFiles((prev) => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && mediaFiles.length === 0) return;
    if (content.length > MAX_CHARS) return;

    if (!isAuthenticated) {
      setError('Please sign in to publish a post.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      let payload;
      if (mediaFiles.length > 0) {
        payload = new FormData();
        payload.append('content', content.trim());
        mediaFiles.forEach((item) => {
          payload.append('media', item.file);
        });
      } else {
        payload = { content: content.trim() };
      }

      const createdPost = await postService.createPost(payload);

      mediaFiles.forEach((item) => URL.revokeObjectURL(item.preview));
      setContent('');
      setMediaFiles([]);

      if (textareaRef.current) {
        textareaRef.current.style.height = '80px';
      }

      if (onPostCreated && createdPost) {
        const enrichedPost = {
          ...createdPost,
          authorId:
            typeof createdPost.authorId === 'object' && createdPost.authorId !== null
              ? createdPost.authorId
              : user,
        };
        onPostCreated(enrichedPost);
      }
      if (isModal && onCloseModal) {
        onCloseModal();
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to publish post. Ensure backend POST /api/v1/posts is available.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const charLeft = MAX_CHARS - content.length;
  const isOverLimit = charLeft < 0;

  return (
    <div className="border-b border-neutral-800 p-4 sm:p-5 bg-black">
      <div className="flex gap-4">
        {/* Author Avatar */}
        <Avatar
          src={user?.avatarUrl}
          name={user?.name}
          username={user?.username}
          size="md"
          className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 mt-1"
        />

        <div className="flex-1 min-w-0">
          <form onSubmit={handleSubmit}>
            {/* Post Input */}
            <textarea
              ref={textareaRef}
              rows={2}
              value={content}
              onChange={handleTextChange}
              placeholder="What is happening?!"
              className="w-full resize-none bg-transparent text-[18px] sm:text-[19px] text-neutral-100 placeholder-neutral-500 focus:outline-none leading-relaxed min-h-[72px]"
            />

            {/* Audience indicator */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-400 py-1 select-none">
              <Globe className="w-3.5 h-3.5" />
              <span>Everyone can reply</span>
            </div>

            {/* Media previews prior to publish */}
            <MediaPreview files={mediaFiles} onRemove={removeMedia} />

            {/* Error message */}
            {error && (
              <div className="mt-3 flex items-center gap-2 text-xs text-red-400 bg-red-500/10 p-2.5 rounded-xl border border-red-500/20">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Divider */}
            <div className="border-t border-neutral-800/80 my-3" />

            {/* Action Bar */}
            <div className="flex items-center justify-between">
              {/* Media & Interactive tools */}
              <div className="flex items-center gap-0.5 -ml-2 text-neutral-400">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2 rounded-full hover:bg-neutral-900 hover:text-white transition-colors"
                  title="Media"
                >
                  <Image className="w-5 h-5 stroke-[1.8]" />
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2 rounded-full hover:bg-neutral-900 hover:text-white transition-colors"
                  title="Video"
                >
                  <Video className="w-5 h-5 stroke-[1.8]" />
                </button>
              </div>

              {/* Character counter & submit button */}
              <div className="flex items-center gap-3">
                {content.length > 0 && (
                  <span
                    className={`text-xs font-mono font-medium ${
                      isOverLimit
                        ? 'text-red-400 font-bold'
                        : charLeft < 20
                        ? 'text-amber-400'
                        : 'text-neutral-500'
                    }`}
                  >
                    {charLeft}
                  </span>
                )}

                <Button
                  type="submit"
                  size="sm"
                  disabled={
                    (!content.trim() && mediaFiles.length === 0) ||
                    isOverLimit ||
                    isSubmitting
                  }
                  isLoading={isSubmitting}
                  className="px-5 py-2 font-bold text-sm"
                >
                  Post
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
