import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { cn } from '../../utils/cn';

export function ErrorMessage({
  message,
  onRetry,
  title = 'Something went wrong',
  className,
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 my-4 text-center',
        className
      )}
    >
      <div className="w-11 h-11 mx-auto mb-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
        <AlertCircle className="w-5 h-5" />
      </div>

      <h3 className="text-sm font-semibold text-zinc-100 mb-1.5">{title}</h3>

      <p className="text-xs text-zinc-400 max-w-md mx-auto mb-5 leading-relaxed">
        {message || 'Unable to load data right now. Please try again.'}
      </p>

      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="w-3.5 h-3.5" />
          Try again
        </Button>
      )}
    </div>
  );
}
