'use client';

import { HiArrowPath } from 'react-icons/hi2';

export interface DocLoadErrorProps {
  readonly title?: string;
  readonly message: string;
  readonly onRetry?: () => void;
}

export function DocLoadError({
  title = 'Failed to load document',
  message,
  onRetry,
}: DocLoadErrorProps) {
  return (
    <div className="my-8 p-6 rounded-xl border-2 border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 text-center font-sans">
      <p className="text-sm font-semibold text-red-600 dark:text-red-400 mb-1.5">
        {title}
      </p>
      <p className="text-xs text-[var(--docs-muted-fg)] mb-4">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-[var(--accent-foreground,#000)] hover:opacity-90 transition-opacity"
        >
          <HiArrowPath aria-hidden="true" className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
