import React, { useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

function isVideoUrl(url) {
  if (typeof url !== 'string') return false;
  return (
    /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(url) ||
    url.includes('/video/upload/')
  );
}

export function PostMedia({ media = [], className }) {
  const [lightboxUrl, setLightboxUrl] = useState(null);

  if (!Array.isArray(media) || media.length === 0) return null;

  const visibleMedia = media.slice(0, 4);
  const extraCount = media.length - 4;
  const count = visibleMedia.length;

  const stop = (e) => e.stopPropagation();

  const renderItem = (url, index) => {
    const isVideo = isVideoUrl(url);
    const isThirdTall = count === 3 && index === 0;
    const showExtraOverlay = index === 3 && extraCount > 0;

    return (
      <div
        key={`${url}-${index}`}
        onClick={stop}
        className={cn(
          'relative overflow-hidden bg-zinc-900 border border-zinc-800/80',
          count === 1 ? 'rounded-2xl max-h-[512px]' : 'rounded-xl',
          isThirdTall && 'row-span-2 h-full',
          count >= 2 && !isThirdTall && 'aspect-[4/3]'
        )}
      >
        {isVideo ? (
          <video
            src={url}
            controls
            playsInline
            preload="metadata"
            className={cn(
              'w-full h-full object-cover bg-black',
              count === 1 && 'max-h-[512px] object-contain'
            )}
          />
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxUrl(url);
            }}
            className="block w-full h-full focus:outline-none group"
          >
            <img
              src={url}
              alt={`Post attachment ${index + 1}`}
              loading="lazy"
              className={cn(
                'w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.01]',
                count === 1 && 'max-h-[512px]'
              )}
            />
          </button>
        )}

        {showExtraOverlay && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxUrl(url);
            }}
            className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-xl font-bold hover:bg-black/50 transition-colors"
          >
            +{extraCount}
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <div
        className={cn(
          'mt-3',
          count === 1
            ? 'block'
            : count === 2
              ? 'grid grid-cols-2 gap-1.5'
              : count === 3
                ? 'grid grid-cols-2 grid-rows-2 gap-1.5 max-h-[360px]'
                : 'grid grid-cols-2 gap-1.5',
          className
        )}
      >
        {visibleMedia.map(renderItem)}
      </div>

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxUrl(null);
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxUrl(null);
            }}
            className="absolute top-4 right-4 p-2 rounded-full bg-zinc-900/90 text-zinc-200 hover:bg-zinc-800 border border-zinc-700"
            aria-label="Close image preview"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Expanded post media"
            className="max-w-full max-h-[90vh] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}

export default PostMedia;
