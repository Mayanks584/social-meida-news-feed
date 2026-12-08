import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { postService } from '../services/postService';
import { PostCard } from '../components/feed/PostCard';
import { CommentSection } from '../components/post/CommentSection';
import { Loader } from '../components/common/Loader';
import { ErrorMessage } from '../components/common/ErrorMessage';

export function PostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPost = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError('');
    try {
      const data = await postService.getPost(id);
      setPost(data || null);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Unable to load this post.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPost();
  }, [loadPost]);

  const handleCommentCountChange = useCallback((delta) => {
    setPost((prev) =>
      prev
        ? {
            ...prev,
            commentsCount: Math.max(0, (prev.commentsCount ?? 0) + delta),
          }
        : prev
    );
  }, []);

  return (
    <div className="min-h-screen">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-zinc-800 px-4 py-3 flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="p-1.5 -ml-1.5 rounded-full text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-white">Post</h1>
      </header>

      {isLoading ? (
        <div className="py-16">
          <Loader size="md" label="Loading post..." />
        </div>
      ) : error || !post ? (
        <div className="p-4">
          <ErrorMessage
            title="Post unavailable"
            message={error || 'This post could not be found.'}
            onRetry={loadPost}
          />
        </div>
      ) : (
        <div>
          <PostCard
            post={post}
            isDetail={true}
            onPostUpdated={(updated) => setPost(updated)}
            onDelete={() => navigate('/', { replace: true })}
          />
          <CommentSection
            postId={post._id}
            onCommentCountChange={handleCommentCountChange}
          />
        </div>
      )}
    </div>
  );
}

export default PostDetail;

