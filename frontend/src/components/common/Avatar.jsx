import React, { useState, useEffect } from 'react';
import { cn } from '../../utils/cn';

const SIZE_CLASSES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-20 h-20 text-xl font-semibold',
  '2xl': 'w-24 h-24 text-2xl font-semibold',
};

export function Avatar({
  src,
  name,
  username,
  size = 'md',
  className,
}) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [src]);

  const displayName = name || username || 'User';
  const initials = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('') || 'U';

  return (
    <div
      className={cn(
        'relative rounded-full shrink-0 select-none overflow-hidden bg-zinc-900 flex items-center justify-center font-medium text-zinc-300 ring-1 ring-zinc-800',
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
    >
      {src && !imageError ? (
        <img
          src={src}
          alt={displayName}
          onError={() => setImageError(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}
