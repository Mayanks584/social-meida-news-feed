import React, { useState } from 'react';
import { X, Film, ImageOff } from 'lucide-react';
import { cn } from '../../utils/cn';

const VIDEO_FILE_EXTENSION = /\.(mp4|webm|mov|m4v|ogg|mkv)([?#].*)?$/i;

function isVideoItem(item) {
  return Boolean(
    item?.type?.startsWith('video/') ||
      item?.file?.type?.startsWith('video/') ||
      VIDEO_FILE_EXTENSION.test(item?.file?.name || item?.url || '')
  );
}

export function MediaPreview({ items = [], onRemove, className }) {
  const [failedItems, setFailedItems] = useState({});

  if (!Array.isArray(items) || items.length === 0) return null;

  const markFailed = (key) => {
    setFailedItems((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  return (
    <div
      className={cn(
        'mt-3 grid gap-2',
        items.length === 1
          ? 'grid-cols-1'
          : items.length === 3
            ? 'grid-cols-2 sm:grid-cols-3'
            : 'grid-cols-2',
        className
      )}
    >
      {items.map((item, index) => {
        const itemKey = item.id || `${item.url}-${index}`;
        const isVideo = isVideoItem(item);
        const hasFailed = Boolean(failedItems[itemKey]);

        return (
          <div
            key={itemKey}
            className={cn(
              'relative group overflow-hidden rounded-xl bg-zinc-900 border border-zinc-800',
              items.length === 1 ? 'max-h-80' : 'aspect-square'
            )}
          >
            {isVideo ? (
              <div className="relative w-full h-full bg-black">
                {hasFailed ? (
                  <div
                    className={cn(
                      'flex flex-col items-center justify-center gap-1.5 w-full h-full p-4 text-center bg-zinc-950 text-zinc-400',
                      items.length === 1 && 'min-h-[160px]'
                    )}
                  >
                    <Film className="w-6 h-6 text-zinc-500" />
                    <span className="text-xs font-medium text-zinc-300">
                      Video preview unavailable
                    </span>
                    {item.file?.name && (
                      <span className="text-[11px] text-zinc-500 max-w-full truncate px-2">
                        {item.file.name}
                      </span>
                    )}
                  </div>
                ) : (
                  <video
                    src={item.url}
                    controls
                    muted
                    playsInline
                    preload="metadata"
                    onError={() => markFailed(itemKey)}
                    className={cn(
                      'w-full h-full bg-black',
                      items.length === 1 ? 'max-h-80 object-contain' : 'object-cover'
                    )}
                  >
                    Your browser does not support video playback.
                  </video>
                )}
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/70 text-[11px] text-zinc-200 border border-zinc-700/60 pointer-events-none">
                  <Film className="w-3 h-3" />
                  Video
                </span>
              </div>
            ) : hasFailed ? (
              <div
                className={cn(
                  'flex flex-col items-center justify-center gap-1.5 w-full h-full p-4 text-center bg-zinc-950 text-zinc-400',
                  items.length === 1 && 'min-h-[160px]'
                )}
              >
                <ImageOff className="w-6 h-6 text-zinc-500" />
                <span className="text-xs font-medium text-zinc-300">
                  Image preview unavailable
                </span>
              </div>
            ) : (
              <img
                src={item.url}
                alt={item.file?.name || `Upload preview ${index + 1}`}
                onError={() => markFailed(itemKey)}
                className="w-full h-full object-cover"
              />
            )}

            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(item.id ?? index)}
                aria-label="Remove media"
                className="absolute top-2 right-2 p-1.5 rounded-full bg-black/75 text-white hover:bg-black border border-zinc-700/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default MediaPreview;
