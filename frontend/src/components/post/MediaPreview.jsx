import React from 'react';
import { X } from 'lucide-react';

export function MediaPreview({ files = [], onRemove }) {
  if (!files || files.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {files.map((item, index) => {
        const isVideo = item.file.type.startsWith('video');

        return (
          <div
            key={index}
            className="relative group rounded-xl overflow-hidden border border-neutral-800 bg-neutral-900 w-24 h-24 sm:w-28 sm:h-28"
          >
            {isVideo ? (
              <video
                src={item.preview}
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={item.preview}
                alt="Upload preview"
                className="w-full h-full object-cover"
              />
            )}

            <button
              type="button"
              onClick={() => onRemove(index)}
              className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/75 text-white hover:bg-black transition-colors"
              aria-label="Remove media"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

