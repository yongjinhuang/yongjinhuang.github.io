'use client';

import { memo, useRef, useEffect, useMemo } from 'react';
import { cn } from '@/lib/utils';
import type { InterviewFileMeta } from '@/types';
import { prefetchDocContent } from '@/lib/docs';
import { getPreferredScrollBehavior } from '@/lib/docs/markdown-utils';
import { HiXMark, HiArrowsPointingOut } from 'react-icons/hi2';

interface TabBarProps {
  readonly tabs: readonly string[];
  readonly activeTab: string;
  readonly splitSlug: string | null;
  readonly files: readonly InterviewFileMeta[];
  readonly categoryLabelMap: ReadonlyMap<string, string>;
  readonly vaultName?: string;
  readonly onSelectTab: (slug: string) => void;
  readonly onCloseTab: (slug: string) => void;
  readonly onCloseOtherTabs?: (keepSlug: string) => void;
  readonly onSplitTab: (slug: string) => void;
}

export const TabBar = memo(function TabBar({
  tabs,
  activeTab,
  splitSlug,
  files,
  categoryLabelMap,
  vaultName,
  onSelectTab,
  onCloseTab,
  onCloseOtherTabs,
  onSplitTab,
}: TabBarProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const fileMap = useMemo(
    () => new Map(files.map((f) => [f.slug, f])),
    [files]
  );

  const duplicateTitles = useMemo(() => {
    const counts = new Map<string, number>();
    for (const slug of tabs) {
      const title = fileMap.get(slug)?.title ?? slug;
      counts.set(title, (counts.get(title) ?? 0) + 1);
    }
    return new Set(
      Array.from(counts.entries())
        .filter(([, count]) => count > 1)
        .map(([title]) => title)
    );
  }, [tabs, fileMap]);

  useEffect(() => {
    const idx = tabs.indexOf(activeTab);
    if (idx >= 0 && tabRefs.current[idx]) {
      tabRefs.current[idx]?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        behavior: getPreferredScrollBehavior(),
      });
    }
  }, [activeTab, tabs]);

  const focusAndSelectAt = (nextIdx: number) => {
    if (tabs.length === 0) return;
    const wrapped = (nextIdx + tabs.length) % tabs.length;
    const targetSlug = tabs[wrapped];
    tabRefs.current[wrapped]?.focus();
    if (targetSlug) onSelectTab(targetSlug);
  };

  if (tabs.length <= 1 && !splitSlug) {
    return null;
  }

  return (
    <div
      ref={scrollerRef}
      onWheel={(e) => {
        if (
          scrollerRef.current &&
          Math.abs(e.deltaY) > Math.abs(e.deltaX) &&
          scrollerRef.current.scrollWidth > scrollerRef.current.clientWidth
        ) {
          scrollerRef.current.scrollLeft += e.deltaY;
        }
      }}
      className="hidden md:flex items-center overflow-x-auto scrollbar-thin bg-[var(--docs-chrome-bg)] border-b border-[var(--docs-border)] px-2 shrink-0 h-9"
    >
      <div
        role="tablist"
        aria-label="Open documents"
        data-docs-preload-guard=""
        className="flex items-center h-full min-w-0"
      >
        {tabs.map((slug, idx) => {
          const isActive = slug === activeTab;
          const isSplit = slug === splitSlug;
          const file = fileMap.get(slug);
          const baseTitle = file?.title ?? slug;
          const catLabel = file
            ? (categoryLabelMap.get(file.category) ?? file.category)
            : '';
          const displayTitle =
            duplicateTitles.has(baseTitle) && catLabel
              ? `${baseTitle} · ${catLabel}`
              : baseTitle;

          return (
            <div
              key={slug}
              role="presentation"
              onAuxClick={(e) => {
                if (e.button === 1 && tabs.length > 1) {
                  e.preventDefault();
                  onCloseTab(slug);
                }
              }}
              onMouseEnter={() => prefetchDocContent(vaultName ?? '', file)}
              className={cn(
                'group relative flex items-center gap-0.5 shrink-0 h-full border-r border-[var(--docs-border)] transition-colors duration-150',
                'text-xs font-medium max-w-[230px]',
                isActive
                  ? 'bg-[var(--docs-canvas-bg)] text-[var(--docs-heading-fg)]'
                  : isSplit
                    ? 'bg-accent/10 text-accent-text'
                    : 'text-[var(--docs-muted-fg)] hover:bg-black/[0.04] dark:hover:bg-white/5 hover:text-[var(--docs-heading-fg)]'
              )}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-0 right-0 h-[2px] bg-accent"
                />
              )}
              <button
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                tabIndex={isActive ? 0 : -1}
                aria-selected={isActive}
                onClick={() => onSelectTab(slug)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    focusAndSelectAt(idx + 1);
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    focusAndSelectAt(idx - 1);
                  } else if (e.key === 'Home') {
                    e.preventDefault();
                    focusAndSelectAt(0);
                  } else if (e.key === 'End') {
                    e.preventDefault();
                    focusAndSelectAt(tabs.length - 1);
                  }
                }}
                className="pl-3 pr-1.5 h-full flex items-center truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                title={catLabel ? `${catLabel} / ${baseTitle}` : displayTitle}
              >
                {displayTitle}
              </button>
              <button
                type="button"
                tabIndex={isActive ? 0 : -1}
                onClick={(e) => {
                  e.stopPropagation();
                  onSplitTab(slug);
                }}
                aria-label={
                  isSplit
                    ? `Close split view for ${baseTitle}`
                    : `Open ${baseTitle} in split view`
                }
                aria-pressed={isSplit}
                className={cn(
                  'hidden md:inline-flex p-1.5 lg:p-1 rounded opacity-70 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-opacity',
                  'hover:bg-black/10 dark:hover:bg-white/10',
                  isSplit &&
                    'opacity-100 [@media(hover:hover)]:opacity-100 text-accent-text'
                )}
                title={isSplit ? 'Close split' : 'Open in split view'}
              >
                <HiArrowsPointingOut aria-hidden="true" className="w-3 h-3" />
              </button>
              {tabs.length > 1 && (
                <button
                  type="button"
                  tabIndex={isActive ? 0 : -1}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(slug);
                  }}
                  aria-label={`Close ${baseTitle} tab`}
                  className={cn(
                    'p-1.5 md:p-1 mr-1 rounded transition-opacity hover:bg-black/10 dark:hover:bg-white/10 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    isActive
                      ? 'inline-flex opacity-100'
                      : 'hidden md:inline-flex opacity-70 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100'
                  )}
                  title="Close tab"
                >
                  <HiXMark aria-hidden="true" className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {tabs.length >= 3 && onCloseOtherTabs && (
        <button
          type="button"
          onClick={() => onCloseOtherTabs(activeTab)}
          className="ml-auto pl-2 pr-2.5 py-1 rounded text-[11px] font-sans font-medium text-[var(--docs-muted-fg)] hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shrink-0 transition-colors"
          title="Close inactive tabs"
        >
          Clear others
        </button>
      )}
    </div>
  );
});
