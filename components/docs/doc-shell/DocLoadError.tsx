'use client';

import { HiArrowPath } from 'react-icons/hi2';
import { cn } from '@/lib/utils';

export interface DocLoadingSkeletonProps {
  readonly label?: string;
  readonly className?: string;
}

export function DocLoadingSkeleton({
  label = 'Loading document…',
  className,
}: DocLoadingSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'max-w-3xl mx-auto px-5 sm:px-8 lg:px-10 py-10 space-y-4 animate-pulse',
        className
      )}
    >
      <div className="h-3 w-32 rounded bg-[var(--docs-border)]/70" />
      <div className="h-7 w-2/3 rounded-lg bg-[var(--docs-border)]/70" />
      <div className="space-y-2.5 pt-4">
        <div className="h-3.5 w-full rounded bg-[var(--docs-border)]/50" />
        <div className="h-3.5 w-11/12 rounded bg-[var(--docs-border)]/50" />
        <div className="h-3.5 w-4/5 rounded bg-[var(--docs-border)]/50" />
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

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
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-accent-foreground hover:opacity-90 transition-opacity"
        >
          <HiArrowPath aria-hidden="true" className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
