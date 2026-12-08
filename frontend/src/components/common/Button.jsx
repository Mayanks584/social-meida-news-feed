import React from 'react';
import { cn } from '../../utils/cn';

const VARIANT_CLASSES = {
  primary:
    'bg-zinc-100 text-zinc-950 hover:bg-white active:bg-zinc-200 border border-transparent font-semibold shadow-sm',
  accent:
    'bg-sky-500 text-white hover:bg-sky-400 active:bg-sky-600 border border-transparent font-semibold shadow-sm',
  secondary:
    'bg-zinc-900 text-zinc-100 hover:bg-zinc-800 active:bg-zinc-800/80 border border-zinc-800',
  outline:
    'bg-transparent text-zinc-100 border border-zinc-700 hover:bg-zinc-900 hover:border-zinc-600',
  ghost:
    'bg-transparent text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900',
  danger:
    'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20',
};

const SIZE_CLASSES = {
  xs: 'text-xs px-2.5 py-1 gap-1',
  sm: 'text-xs px-3 py-1.5 gap-1.5',
  md: 'text-sm px-4 py-2 gap-2',
  lg: 'text-base px-6 py-2.5 gap-2.5 font-semibold',
  icon: 'p-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  className,
  type = 'button',
  onClick,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      onClick={onClick}
      className={cn(
        'inline-flex items-center justify-center font-medium rounded-full transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {isLoading && (
        <span
          aria-hidden="true"
          className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0"
        />
      )}
      {children}
    </button>
  );
}
