'use client';

import { memo } from 'react';
import { HiChevronLeft, HiChevronRight } from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import type { InterviewFileMeta } from '@/types';
import { prefetchDocContent } from '@/lib/docs/content-loader';

export interface DocPrevNextNavProps {
  readonly currentCategory: string;
  readonly prevFile?: InterviewFileMeta | null;
  readonly nextFile?: InterviewFileMeta | null;
  readonly vaultName: string;
  readonly categoryLabelMap?: ReadonlyMap<string, string>;
  readonly onFileSelect?: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
}

export const DocPrevNextNav = memo(function DocPrevNextNav({
  currentCategory,
  prevFile,
  nextFile,
  vaultName,
  categoryLabelMap,
  onFileSelect,
}: DocPrevNextNavProps) {
  if ((!prevFile && !nextFile) || !onFileSelect) {
    return null;
  }

  const renderBtn = (item?: InterviewFileMeta | null, isNext = false) => {
    if (!item) return <div className="hidden @sm:block" />;
    const adjCatLabel =
      item.category !== currentCategory
        ? (categoryLabelMap?.get(item.category) ?? item.category)
        : null;

    return (
      <button
        type="button"
        onClick={() => onFileSelect(item.slug)}
        onMouseEnter={() => prefetchDocContent(vaultName, item)}
        onTouchStart={() => prefetchDocContent(vaultName, item)}
        title={item.title}
        className={cn(
          'group p-4 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] hover:border-accent/55 hover:bg-accent/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors font-sans',
          isNext ? 'text-right' : 'text-left'
        )}
      >
        <span
          className={cn(
            'flex items-center gap-1.5 text-xs font-medium text-[var(--docs-muted-fg)] group-hover:text-accent-text mb-1.5 transition-colors',
            isNext && 'justify-end'
          )}
        >
          {!isNext && (
            <HiChevronLeft
              aria-hidden="true"
              className="w-3.5 h-3.5 shrink-0"
            />
          )}
          <span>{isNext ? 'Next' : 'Previous'}</span>
          {adjCatLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[140px]">{adjCatLabel}</span>
            </>
          )}
          {item.kind === 'glossary' ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono">
                {item.wordCount} terms
              </span>
            </>
          ) : item.readingMinutes > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono">
                {item.readingMinutes}m
              </span>
            </>
          ) : null}
          {isNext && (
            <HiChevronRight
              aria-hidden="true"
              className="w-3.5 h-3.5 shrink-0"
            />
          )}
        </span>
        <span className="block text-sm font-semibold text-[var(--docs-heading-fg)] group-hover:text-accent-text line-clamp-2 leading-snug transition-colors">
          {item.title}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Document navigation"
      className="mt-12 pt-6 border-t border-[var(--docs-border)] grid grid-cols-1 @sm:grid-cols-2 gap-3 @sm:gap-4"
    >
      {renderBtn(prevFile, false)}
      {renderBtn(nextFile, true)}
    </nav>
  );
});
