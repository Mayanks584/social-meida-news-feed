import React, { useState } from 'react';
import { cn } from '../../utils/cn';

export function Avatar({ src, name, username, size = 'md', className }) {
  const [imageError, setImageError] = useState(false);

  const sizeClasses = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-20 h-20 text-xl font-medium',
  };

  const displayName = name || username || 'U';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');

  return (
    <div
      className={cn(
        'relative rounded-full shrink-0 select-none overflow-hidden bg-neutral-800 flex items-center justify-center font-medium text-neutral-300 ring-1 ring-neutral-800/80',
        sizeClasses[size] || sizeClasses.md,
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

