import React from 'react';

// ponytail: lightweight pulse skeletons matching exact PostCard geometry
export function FeedSkeleton({ count = 3 }) {
  return (
    <div className="divide-y divide-neutral-800/60 animate-pulse">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="p-4 sm:p-4.5 flex gap-3.5">
          {/* Avatar Skeleton */}
          <div className="w-10 h-10 rounded-full bg-neutral-900 shrink-0 mt-0.5" />

          {/* Content Skeleton */}
          <div className="flex-1 space-y-2.5 pt-0.5">
            {/* Header */}
            <div className="flex items-center gap-2">
              <div className="h-3.5 bg-neutral-800 rounded-md w-28" />
              <div className="h-3 bg-neutral-900 rounded-md w-16" />
              <div className="h-3 bg-neutral-900 rounded-md w-8 ml-auto" />
            </div>

            {/* Post text lines */}
            <div className="space-y-1.5 pt-1">
              <div className="h-3 bg-neutral-900 rounded w-11/12" />
              <div className="h-3 bg-neutral-900 rounded w-4/5" />
            </div>

            {/* Alternating media skeleton box */}
            {index % 2 === 0 && (
              <div className="h-48 sm:h-56 bg-neutral-900/70 rounded-2xl w-full mt-3 border border-neutral-800/50" />
            )}

            {/* Action buttons row */}
            <div className="flex justify-between max-w-md pt-2">
              <div className="h-3.5 bg-neutral-900 rounded w-10" />
              <div className="h-3.5 bg-neutral-900 rounded w-10" />
              <div className="h-3.5 bg-neutral-900 rounded w-10" />
              <div className="h-3.5 bg-neutral-900 rounded w-6" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
