import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { cn } from '../../utils/cn';

export function PostMedia({ media = [] }) {
  const [playingVideoIndex, setPlayingVideoIndex] = useState(null);

  // Requirement: Do not display empty media containers when a post has no image or video
  if (!media || !Array.isArray(media) || media.length === 0) {
    return null;
  }

  // Filter valid string URLs
  const validMedia = media.filter((item) => typeof item === 'string' && item.trim().length > 0);
  if (validMedia.length === 0) {
    return null;
  }

  const isVideo = (url) => {
    return /\.(mp4|webm|ogg|mov)$/i.test(url) || url.includes('/video/upload/');
  };

  const count = validMedia.length;

  return (
    <div
      className={cn(
        'mt-3 overflow-hidden rounded-2xl border border-neutral-800/80 bg-neutral-950 max-w-2xl',
        count === 1 && 'max-h-[520px]',
        count === 2 && 'grid grid-cols-2 gap-1 max-h-[380px]',
        count === 3 && 'grid grid-cols-2 gap-1 max-h-[380px]',
        count >= 4 && 'grid grid-cols-2 gap-1 max-h-[420px]'
      )}
    >
      {validMedia.slice(0, 4).map((url, index) => {
        const isMediaVideo = isVideo(url);
        const isPlaying = playingVideoIndex === index;

        // When 3 items, make first item span full column
        const isSpanned = count === 3 && index === 0;

        return (
          <div
            key={index}
            className={cn(
              'relative bg-neutral-900 flex items-center justify-center overflow-hidden',
              isSpanned && 'row-span-2 h-full'
            )}
          >
            {isMediaVideo ? (
              <div className="relative w-full h-full min-h-[220px] flex items-center justify-center bg-black">
                {isPlaying ? (
                  <video
                    src={url}
                    controls
                    autoPlay
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <>
                    <video
                      src={url}
                      className="w-full h-full object-cover opacity-80"
                      preload="metadata"
                    />
                    <button
                      onClick={() => setPlayingVideoIndex(index)}
                      className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-black/60 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white hover:scale-105 transition-transform"
                      aria-label="Play video"
                    >
                      <Play className="w-5 h-5 ml-0.5 fill-white" />
                    </button>
                  </>
                )}
              </div>
            ) : (
              <img
                src={url}
                alt="Post attachment"
                className={cn(
                  'w-full object-cover transition-opacity duration-200 hover:opacity-95',
                  count === 1 ? 'max-h-[520px]' : 'h-full'
                )}
                loading="lazy"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

