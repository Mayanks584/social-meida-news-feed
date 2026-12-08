import React from 'react';
import { X, Film } from 'lucide-react';
import { cn } from '../../utils/cn';

export function MediaPreview({ items = [], onRemove, className }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <div
      className={cn(
        'mt-3 grid gap-2',
        items.length === 1
          ? 'grid-cols-1'
          : items.length === 2
            ? 'grid-cols-2'
            : 'grid-cols-2 sm:grid-cols-3',
        className
      )}
    >
      {items.map((item, index) => {
        const isVideo =
          item.type?.startsWith('video/') ||
          item.file?.type?.startsWith('video/');

        return (
          <div
            key={item.id || `${item.url}-${index}`}
            className={cn(
              'relative group overflow-hidden rounded-xl bg-zinc-900 border border-zinc-800',
              items.length === 1 ? 'max-h-80' : 'aspect-square'
            )}
          >
            {isVideo ? (
              <div className="relative w-full h-full bg-black">
                <video
                  src={item.url}
                  controls
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/70 text-[11px] text-zinc-200 border border-zinc-700/60 pointer-events-none">
                  <Film className="w-3 h-3" />
                  Video
                </span>
              </div>
            ) : (
              <img
                src={item.url}
                alt={item.file?.name || `Upload preview ${index + 1}`}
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
