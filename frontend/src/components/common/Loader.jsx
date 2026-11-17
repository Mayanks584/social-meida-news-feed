import React from 'react';
import { cn } from '../../utils/cn';

export function Loader({ size = 'md', className }) {
  const sizeMap = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-8 h-8 border-3',
  };

  return (
    <div className="flex items-center justify-center p-4">
      <div
        className={cn(
          'rounded-full border-neutral-700 border-t-neutral-100 animate-spin',
          sizeMap[size] || sizeMap.md,
          className
        )}
      />
    </div>
  );
}

