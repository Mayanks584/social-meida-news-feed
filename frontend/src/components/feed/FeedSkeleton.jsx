import React from 'react';

export function FeedSkeleton({ count = 4 }) {
  return (
    <div className="divide-y divide-zinc-800/80" aria-busy="true" aria-label="Loading feed">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex gap-3 px-4 py-4 animate-pulse">
          <div className="w-10 h-10 rounded-full bg-zinc-800 shrink-0" />
          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-3.5 w-28 rounded bg-zinc-800" />
              <div className="h-3 w-20 rounded bg-zinc-900" />
              <div className="h-3 w-8 rounded bg-zinc-900" />
            </div>
            <div className="space-y-2">
              <div className="h-3.5 w-full rounded bg-zinc-800/80" />
              <div className="h-3.5 w-5/6 rounded bg-zinc-800/80" />
              {idx % 2 === 0 && <div className="h-3.5 w-2/3 rounded bg-zinc-800/60" />}
            </div>
            {idx % 2 === 1 && (
              <div className="h-44 w-full rounded-2xl bg-zinc-900 border border-zinc-800/60" />
            )}
            <div className="flex items-center gap-8 pt-1">
              <div className="h-4 w-10 rounded bg-zinc-900" />
              <div className="h-4 w-10 rounded bg-zinc-900" />
              <div className="h-4 w-8 rounded bg-zinc-900" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default FeedSkeleton;
