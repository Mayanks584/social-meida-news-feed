import React from 'react';
import { cn } from '../../utils/cn';

const SIZE_MAP = {
  sm: 'w-4 h-4 border-2',
  md: 'w-6 h-6 border-2',
  lg: 'w-9 h-9 border-[3px]',
};

export function Loader({
  size = 'md',
  className,
  fullScreen = false,
  label,
}) {
  const spinner = (
    <div className={cn('flex flex-col items-center justify-center gap-3 p-4', className)}>
      <div
        role="status"
        aria-label={label || 'Loading'}
        className={cn(
          'rounded-full border-zinc-800 border-t-sky-500 animate-spin',
          SIZE_MAP[size] || SIZE_MAP.md
        )}
      />
      {label && <p className="text-xs text-zinc-400">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center w-full">
        {spinner}
      </div>
    );
  }

  return spinner;
}
