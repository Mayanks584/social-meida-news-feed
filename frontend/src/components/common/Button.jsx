import React from 'react';
import { cn } from '../../utils/cn';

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
  const baseClasses =
    'inline-flex items-center justify-center font-medium rounded-full transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400';

  const variantClasses = {
    primary:
      'bg-neutral-100 text-neutral-950 hover:bg-white active:bg-neutral-200 border border-transparent font-semibold shadow-sm',
    secondary:
      'bg-neutral-900 text-neutral-200 hover:bg-neutral-800 active:bg-neutral-800/80 border border-neutral-800',
    outline:
      'bg-transparent text-neutral-200 border border-neutral-700 hover:bg-neutral-900 hover:border-neutral-600',
    ghost:
      'bg-transparent text-neutral-400 hover:text-neutral-100 hover:bg-neutral-900',
    danger:
      'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20',
  };

  const sizeClasses = {
    sm: 'text-xs px-3 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2 gap-2',
    lg: 'text-base px-6 py-2.5 gap-2.5 font-semibold',
    icon: 'p-2 rounded-full',
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      onClick={onClick}
      className={cn(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {isLoading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : null}
      {children}
    </button>
  );
}

