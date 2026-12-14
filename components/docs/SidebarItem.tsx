'use client';

import {
  memo,
  useRef,
  useEffect,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { cn } from '@/lib/utils';
import type { InterviewFileMeta } from '@/types';
import { prefetchDocContent, highlightMatches } from '@/lib/docs';
import {
  TOOLTIP_COLD_OPEN_MS,
  TOOLTIP_FOCUS_OPEN_MS,
} from '@/lib/docs/hooks/useSidebarTooltip';
import {
  HiDocumentText,
  HiCodeBracketSquare,
  HiBookOpen,
  HiArrowsPointingOut,
  HiXMark,
} from 'react-icons/hi2';

function buildFileTooltipSubtitle(
  file: InterviewFileMeta,
  isSelected: boolean,
  isSplit: boolean,
  isOpenTab: boolean
): string | undefined {
  const parts: string[] = [];
  if (file.kind === 'glossary') {
    if (file.wordCount > 0) parts.push(`${file.wordCount} terms`);
    parts.push('Glossary');
  } else {
    if (file.readingMinutes > 0) parts.push(`${file.readingMinutes} min read`);
    if (file.kind === 'html') parts.push('HTML');
  }
  if (isSplit && !isSelected) {
    parts.push('In Split');
  } else if (isOpenTab && !isSelected) {
    parts.push('Open');
  }
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

export interface SidebarItemProps {
  readonly nodeKey: string;
  readonly file: InterviewFileMeta;
  readonly vaultName?: string;
  readonly isSelected: boolean;
  readonly isSplit?: boolean;
  readonly isOpenTab?: boolean;
  readonly canShowSplit?: boolean;
  readonly highlightTokens?: readonly string[];
  readonly matchedInContent?: boolean;
  readonly locateTrigger?: number;
  readonly locatePulse?: boolean;
  readonly tabIndex?: number;
  readonly ariaLevel?: number;
  readonly describedById?: string;
  readonly onSelect: (slug: string, options?: { split?: boolean }) => void;
  readonly onToggleSplit?: (slug: string) => void;
  readonly onTreeKeyDown?: (
    nodeKey: string,
    e: ReactKeyboardEvent<HTMLButtonElement>
  ) => void;
  readonly onTreeFocus?: (nodeKey: string) => void;
  readonly onRegisterRef?: (
    nodeKey: string,
    el: HTMLButtonElement | null
  ) => void;
  readonly onScheduleTooltip?: (
    nodeKey: string,
    anchorEl: HTMLElement,
    labelEl: HTMLSpanElement | null,
    title: string,
    subtitle: string | undefined,
    delayMs: number
  ) => void;
  readonly onScheduleCloseTooltip?: () => void;
  readonly onDismissTooltip?: (resetWarm?: boolean) => void;
}

export const SidebarItem = memo(function SidebarItem({
  nodeKey,
  file,
  vaultName,
  isSelected,
  isSplit = false,
  isOpenTab = false,
  canShowSplit = false,
  highlightTokens,
  matchedInContent = false,
  locateTrigger = 0,
  locatePulse = false,
  tabIndex = 0,
  ariaLevel = 2,
  describedById,
  onSelect,
  onToggleSplit,
  onTreeKeyDown,
  onTreeFocus,
  onRegisterRef,
  onScheduleTooltip,
  onScheduleCloseTooltip,
  onDismissTooltip,
}: SidebarItemProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const prevLocateRef = useRef(locateTrigger);

  useEffect(() => {
    onRegisterRef?.(nodeKey, buttonRef.current);
    return () => onRegisterRef?.(nodeKey, null);
  }, [nodeKey, onRegisterRef]);

  useEffect(() => {
    const isExplicitLocate = locateTrigger !== prevLocateRef.current;
    prevLocateRef.current = locateTrigger;

    if (isSelected && buttonRef.current) {
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      buttonRef.current.scrollIntoView({
        block: isExplicitLocate ? 'center' : 'nearest',
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    }
  }, [isSelected, locateTrigger]);

  const handlePrimaryClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    const wantsSplit = Boolean(
      canShowSplit && (e.altKey || e.metaKey || e.ctrlKey)
    );
    onSelect(file.slug, wantsSplit ? { split: true } : undefined);
  };

  return (
    <div className="group/item relative flex items-center rounded-md">
      <button
        ref={buttonRef}
        type="button"
        role="treeitem"
        tabIndex={tabIndex}
        aria-level={ariaLevel}
        aria-selected={isSelected}
        aria-current={isSelected ? 'page' : undefined}
        aria-describedby={describedById}
        onClick={handlePrimaryClick}
        onKeyDown={(e) => onTreeKeyDown?.(nodeKey, e)}
        onPointerEnter={(e) => {
          prefetchDocContent(vaultName ?? '', file);
          if (e.pointerType !== 'mouse') return;
          onScheduleTooltip?.(
            nodeKey,
            e.currentTarget,
            labelRef.current,
            file.title,
            buildFileTooltipSubtitle(file, isSelected, isSplit, isOpenTab),
            TOOLTIP_COLD_OPEN_MS
          );
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'mouse') return;
          onScheduleCloseTooltip?.();
        }}
        onTouchStart={() => prefetchDocContent(vaultName ?? '', file)}
        onFocus={(e) => {
          onTreeFocus?.(nodeKey);
          if (!e.currentTarget.matches(':focus-visible')) return;
          onScheduleTooltip?.(
            nodeKey,
            e.currentTarget,
            labelRef.current,
            file.title,
            buildFileTooltipSubtitle(file, isSelected, isSplit, isOpenTab),
            TOOLTIP_FOCUS_OPEN_MS
          );
        }}
        onBlur={() => onDismissTooltip?.(false)}
        className={cn(
          'relative w-full text-left px-2.5 py-2.5 lg:py-1.5 rounded-md flex items-center gap-2 transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent',
          'text-xs font-medium',
          isSelected
            ? 'before:absolute before:left-0.5 before:top-1.5 before:bottom-1.5 before:w-[2.5px] before:rounded-full before:bg-accent bg-accent/10 text-accent-text font-semibold'
            : isSplit
              ? 'before:absolute before:left-0.5 before:top-2 before:bottom-2 before:w-[2px] before:rounded-full before:bg-accent/50 bg-accent/[0.05] text-[var(--docs-heading-fg)] hover:bg-accent/[0.09]'
              : 'text-[var(--docs-body-fg)] hover:bg-black/[0.04] dark:hover:bg-white/5 hover:text-[var(--docs-heading-fg)]',
          locatePulse && 'ring-1 ring-inset ring-accent/70 bg-accent/18'
        )}
      >
        {file.kind === 'html' ? (
          <HiCodeBracketSquare
            aria-hidden="true"
            className={cn(
              'w-3.5 h-3.5 shrink-0',
              isSelected ? 'text-accent-text' : 'text-accent-text/80'
            )}
          />
        ) : file.kind === 'glossary' ? (
          <HiBookOpen
            aria-hidden="true"
            className={cn(
              'w-3.5 h-3.5 shrink-0',
              isSelected
                ? 'text-accent-text'
                : 'text-[#1d2a57] dark:text-[#fec400]/90'
            )}
          />
        ) : (
          <HiDocumentText
            aria-hidden="true"
            className={cn(
              'w-3.5 h-3.5 shrink-0',
              isSelected ? 'text-accent-text' : 'text-[var(--docs-muted-fg)]'
            )}
          />
        )}

        <span ref={labelRef} className="truncate flex-1 min-w-0">
          {highlightTokens && highlightTokens.length > 0
            ? highlightMatches(file.title, highlightTokens, {
                variant: 'inline',
              })
            : file.title}
        </span>

        {matchedInContent && (
          <span className="px-1 py-[1px] rounded text-[9.5px] font-mono text-[var(--docs-muted-fg)] bg-black/[0.04] dark:bg-white/[0.06] shrink-0">
            in doc
          </span>
        )}

        {isSplit && !isSelected && (
          <>
            <span className="px-1 py-[1px] rounded text-[9px] font-mono font-bold uppercase tracking-wider bg-accent/12 text-accent-text shrink-0">
              SPLIT
            </span>
            <span className="sr-only"> (open in split view)</span>
          </>
        )}

        {file.kind === 'html' && (
          <span className="px-1 py-[1px] rounded text-[9px] font-mono font-bold uppercase tracking-wider bg-accent/12 text-accent-text shrink-0">
            HTML
          </span>
        )}

        {file.kind === 'glossary' && (
          <span className="px-1 py-[1px] rounded text-[9px] font-mono font-bold uppercase tracking-wider bg-[#1d2a57]/12 text-[#1d2a57] dark:bg-[#fec400]/15 dark:text-[#fec400] shrink-0">
            VOCAB
          </span>
        )}

        {isOpenTab && !isSelected && !isSplit && (
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[var(--docs-muted-fg)]/45 shrink-0"
          />
        )}
      </button>

      {canShowSplit && !isSelected && (
        <div
          className={cn(
            'absolute right-1 top-1/2 -translate-y-1/2 flex items-center pl-4 pr-0.5 py-0.5 rounded-r-md',
            'bg-gradient-to-r from-transparent via-[var(--docs-chrome-bg)]/95 to-[var(--docs-chrome-bg)]',
            'opacity-0 pointer-events-none transition-opacity duration-150',
            '[@media(hover:hover)]:group-hover/item:opacity-100 [@media(hover:hover)]:group-hover/item:pointer-events-auto',
            'focus-within:opacity-100 focus-within:pointer-events-auto'
          )}
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              if (onToggleSplit) {
                onToggleSplit(file.slug);
              } else {
                onSelect(file.slug, { split: true });
              }
            }}
            aria-label={
              isSplit
                ? `Close ${file.title} from split view`
                : `Open ${file.title} in split view`
            }
            title={isSplit ? 'Close split view' : 'Open in split view (⌥Click)'}
            className={cn(
              'p-1 rounded text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-black/[0.06] dark:hover:bg-white/10',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors'
            )}
          >
            {isSplit ? (
              <HiXMark aria-hidden="true" className="w-3.5 h-3.5" />
            ) : (
              <HiArrowsPointingOut aria-hidden="true" className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      )}
    </div>
  );
});
