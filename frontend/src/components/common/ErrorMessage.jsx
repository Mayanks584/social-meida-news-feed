import React from 'react';
import { AlertTriangle, RefreshCw, ServerCrash } from 'lucide-react';
import { Button } from './Button';

// ponytail: clear, styled error banner with retry capability
export function ErrorMessage({
  message,
  onRetry,
  title = 'Service Unavailable',
}) {
  return (
    <div className="rounded-2xl border border-neutral-800/90 bg-neutral-950/80 p-6 sm:p-8 my-4 text-center select-none shadow-xl">
      <div className="w-12 h-12 mx-auto mb-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
        <ServerCrash className="w-6 h-6 stroke-[1.75]" />
      </div>

      <h3 className="text-[15px] font-semibold text-neutral-100 mb-1.5">
        {title}
      </h3>

      <p className="text-xs text-neutral-400 max-w-md mx-auto mb-5 leading-relaxed">
        {message ||
          'Could not retrieve live data from the backend server. Please verify your Express API is running.'}
      </p>

      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="border-neutral-700 hover:border-neutral-500 text-xs px-4 py-2 font-medium"
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Retry Request
        </Button>
      )}
    </div>
  );
}
