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
        '@container px-4 py-5 @sm:px-7 @sm:py-8 @lg:px-11 @lg:py-10',
        className
      )}
    >
      <div className="max-w-[var(--reader-block-max,54rem)] mx-auto space-y-4 animate-pulse">
        <div className="h-3 w-32 rounded bg-[var(--docs-border)]/70" />
        <div className="h-7 w-2/3 rounded-lg bg-[var(--docs-border)]/70" />
        <div className="space-y-2.5 pt-4">
          <div className="h-3.5 w-full rounded bg-[var(--docs-border)]/50" />
          <div className="h-3.5 w-11/12 rounded bg-[var(--docs-border)]/50" />
          <div className="h-3.5 w-4/5 rounded bg-[var(--docs-border)]/50" />
        </div>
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
    <div className="my-8 p-6 rounded-xl border border-red-300/80 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/20 text-center font-sans">
      <p className="text-sm font-semibold text-red-700 dark:text-red-300 mb-1.5">
        {title}
      </p>
      <p className="text-xs text-[var(--docs-muted-fg)] mb-4">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-1.5 min-h-11 sm:min-h-0 px-4 py-2 sm:px-3.5 sm:py-1.5 rounded-lg text-xs font-semibold bg-accent text-accent-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--docs-canvas-bg)] transition-opacity"
        >
          <HiArrowPath aria-hidden="true" className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
