'use client';

import { HiBookOpen, HiClock } from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import type { DocFileKind } from '@/types';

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
        'flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b border-[var(--docs-border)] text-[11.5px] font-sans text-[var(--docs-muted-fg)]',
        className
      )}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {vaultLabel && (
          <>
            <span className="px-2 py-0.5 rounded-md bg-accent/10 text-accent-text font-semibold truncate max-w-[190px] sm:max-w-none">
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
          <button
            type="button"
            onClick={onOpenGlossary}
            title="Open Cambridge Vocabulary & Idioms for this folder"
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-semibold bg-[#1d2a57] text-white border border-[#fec400]/75 hover:border-[#fec400] hover:bg-[#25366e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors shadow-2xs"
          >
            <HiBookOpen
              aria-hidden="true"
              className="w-3.5 h-3.5 text-[#fec400] shrink-0"
            />
            <span>Glossary</span>
            <span aria-hidden="true" className="text-[#fec400]">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#fec400]">
              {glossaryTermCount}
            </span>
          </button>
        )}

        {effectiveMinutes > 0 && (
          <div className="inline-flex items-center gap-1.5 shrink-0 text-[var(--docs-muted-fg)] font-mono text-[11px] tabular-nums">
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
