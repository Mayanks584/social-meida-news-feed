import React, { useState } from 'react';
import { X, Film, ImageOff } from 'lucide-react';
import { cn } from '../../utils/cn';

export function isVideoUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return (
    /\.(mp4|webm|mov|m4v|ogg|mkv)([?#].*)?$/i.test(trimmed) ||
    trimmed.includes('/video/upload/')
  );
}

export function PostMedia({ media = [], className }) {
  const [lightboxUrl, setLightboxUrl] = useState(null);
  const [failedMedia, setFailedMedia] = useState({});

  if (!Array.isArray(media) || media.length === 0) return null;

  const validMedia = media.filter(
    (item) => typeof item === 'string' && item.trim().length > 0
  );
  if (validMedia.length === 0) return null;

  const visibleMedia = validMedia.slice(0, 4);
  const extraCount = validMedia.length - 4;
  const count = visibleMedia.length;

  const stop = (e) => e.stopPropagation();
  const markFailed = (key) => {
    setFailedMedia((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const renderItem = (url, index) => {
    const mediaKey = `${index}:${url}`;
    const isVideo = isVideoUrl(url);
    const hasFailed = Boolean(failedMedia[mediaKey]);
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
          hasFailed ? (
            <div
              className={cn(
                'flex flex-col items-center justify-center gap-1.5 w-full h-full p-4 text-center bg-zinc-950 text-zinc-400',
                count === 1 && 'min-h-[180px]'
              )}
            >
              <Film className="w-6 h-6 text-zinc-500" />
              <span className="text-xs font-medium text-zinc-300">
                Video unavailable
              </span>
              <span className="text-[11px] text-zinc-500">
                This video could not be loaded or played.
              </span>
            </div>
          ) : (
            <video
              src={url}
              controls
              playsInline
              preload="metadata"
              onError={() => markFailed(mediaKey)}
              className={cn(
                'w-full h-full object-cover bg-black',
                count === 1 && 'max-h-[512px] object-contain'
              )}
            >
              Your browser does not support video playback.
            </video>
          )
        ) : hasFailed ? (
          <div
            className={cn(
              'flex flex-col items-center justify-center gap-1.5 w-full h-full p-4 text-center bg-zinc-950 text-zinc-400',
              count === 1 && 'min-h-[180px]'
            )}
          >
            <ImageOff className="w-6 h-6 text-zinc-500" />
            <span className="text-xs font-medium text-zinc-300">
              Image unavailable
            </span>
          </div>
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
              onError={() => markFailed(mediaKey)}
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
            aria-label="Close media preview"
          >
            <X className="w-5 h-5" />
          </button>
          {isVideoUrl(lightboxUrl) ? (
            <video
              src={lightboxUrl}
              controls
              playsInline
              preload="metadata"
              className="max-w-full max-h-[90vh] rounded-xl object-contain bg-black"
              onClick={(e) => e.stopPropagation()}
            >
              Your browser does not support video playback.
            </video>
          ) : (
            <img
              src={lightboxUrl}
              alt="Expanded post media"
              className="max-w-full max-h-[90vh] rounded-xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          )}
        </div>
      )}
    </>
  );
}

export default PostMedia;
