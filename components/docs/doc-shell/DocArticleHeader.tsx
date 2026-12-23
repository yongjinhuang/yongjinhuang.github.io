'use client';

import { HiBookOpen, HiClock } from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import type { DocFileKind } from '@/types';

export interface GlossaryPillButtonProps {
  readonly termCount: number;
  readonly onClick: () => void;
  readonly className?: string;
}

export function GlossaryPillButton({
  termCount,
  onClick,
  className,
}: GlossaryPillButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="Open Cambridge Vocabulary & Idioms for this folder"
      className={cn(
        'inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 px-3 py-2 sm:px-2.5 sm:py-1 rounded-full text-xs font-sans font-medium bg-[var(--docs-elevated-bg)] text-[var(--docs-heading-fg)] border border-[var(--docs-border)] hover:border-accent/55 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
        className
      )}
    >
      <HiBookOpen
        aria-hidden="true"
        className="w-3.5 h-3.5 text-accent-text shrink-0"
      />
      <span>Glossary</span>
      <span className="font-mono tabular-nums text-[var(--docs-muted-fg)]">
        {termCount}
      </span>
    </button>
  );
}

export interface DocArticleHeaderProps {
  readonly vaultLabel?: string;
  readonly categoryLabel?: string;
  readonly readingMinutes: number;
  readonly wordCount: number;
  readonly kind?: DocFileKind;
  readonly glossaryTermCount?: number;
  readonly onOpenGlossary?: () => void;
  readonly className?: string;
}

export function DocArticleHeader({
  vaultLabel,
  categoryLabel,
  readingMinutes,
  wordCount,
  kind = 'markdown',
  glossaryTermCount = 0,
  onOpenGlossary,
  className,
}: DocArticleHeaderProps) {
  const isGlossary = kind === 'glossary';
  const effectiveMinutes = isGlossary
    ? Math.max(1, readingMinutes)
    : readingMinutes;

  return (
    <div
      data-docs-ui="true"
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b border-[var(--docs-border)] text-xs font-sans text-[var(--docs-muted-fg)]',
        className
      )}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {vaultLabel && (
          <>
            <span className="px-2 py-0.5 rounded-md bg-accent/10 text-accent-text font-semibold truncate max-w-[190px] @sm:max-w-none">
              {vaultLabel}
            </span>
            {categoryLabel && <span aria-hidden="true">/</span>}
          </>
        )}
        {categoryLabel && (
          <span className="truncate text-[var(--docs-body-fg)] font-medium">
            {categoryLabel}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        {onOpenGlossary && glossaryTermCount > 0 && !isGlossary && (
          <GlossaryPillButton
            termCount={glossaryTermCount}
            onClick={onOpenGlossary}
          />
        )}

        {effectiveMinutes > 0 && (
          <div className="inline-flex items-center gap-1.5 shrink-0 text-[var(--docs-muted-fg)] font-mono text-xs tabular-nums">
            <HiClock aria-hidden="true" className="w-3.5 h-3.5" />
            <span>
              {effectiveMinutes} min {isGlossary ? 'study' : 'read'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {wordCount.toLocaleString()} {isGlossary ? 'terms' : 'words'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
