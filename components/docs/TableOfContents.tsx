'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { RefObject } from 'react';
import { cn } from '@/lib/utils';
import {
  stripMarkdownFormatting,
  buildHeadingIdMap,
  extractHtmlHeadings,
  findHeadingBySlug,
} from '@/lib/docs';

export interface TocItem {
  readonly level: number;
  readonly text: string;
  readonly slug: string;
}

interface TableOfContentsProps {
  readonly content: string;
  readonly scrollContainerRef?: RefObject<HTMLElement | null>;
  readonly scrollElement?: HTMLElement | null;
  readonly activeSlugOverride?: string;
  readonly onItemSelect?: (slug: string) => void;
  readonly hideHeader?: boolean;
  readonly readingMinutes?: number;
}

export function parseTocItems(markdown: string): readonly TocItem[] {
  if (!markdown) return [];
  if (/^\s*<!doctype\s+html/i.test(markdown) || /<html[\s>]/i.test(markdown)) {
    return extractHtmlHeadings(markdown);
  }
  const lines = markdown.split('\n');
  const headingIdMap = buildHeadingIdMap(markdown);
  const items: TocItem[] = [];
  let inCodeBlock = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trimStart().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = /^(#{1,4})\s+(.+)$/.exec(line);
    if (match) {
      const text = stripMarkdownFormatting(match[2]);
      items.push({
        level: match[1].length,
        text,
        slug: headingIdMap.get(i + 1) ?? 'heading',
      });
    }
  }

  return items;
}

export function getFilteredTocItems(markdown: string): readonly TocItem[] {
  const allItems = parseTocItems(markdown);
  if (allItems.length === 0) return allItems;
  const h1Count = allItems.filter((i) => i.level === 1).length;
  const hasSubheadings = allItems.some((i) => i.level >= 2);
  const bodyItems =
    h1Count <= 1 && hasSubheadings
      ? allItems.filter((i) => i.level >= 2)
      : allItems;
  const topLevel = Math.min(...bodyItems.map((i) => i.level));
  return bodyItems.filter((i) => i.level <= topLevel + 1);
}

function computeCurrentHeadingSlug(
  elements: readonly HTMLElement[],
  rootEl: HTMLElement | null
): string {
  if (elements.length === 0) return '';
  if (
    rootEl &&
    rootEl.scrollHeight > rootEl.clientHeight + 24 &&
    rootEl.scrollTop + rootEl.clientHeight >= rootEl.scrollHeight - 16
  ) {
    return elements[elements.length - 1].id;
  }
  const rootTop = rootEl ? rootEl.getBoundingClientRect().top : 0;
  const threshold = rootTop + 88;
  let current = elements[0].id;
  for (const el of elements) {
    if (el.getBoundingClientRect().top <= threshold) {
      current = el.id;
    } else {
      break;
    }
  }
  return current;
}

export function useActiveHeading(
  items: readonly TocItem[],
  scrollRoot: HTMLElement | null | undefined,
  scrollContainerRef?: RefObject<HTMLElement | null>
): string {
  const [activeSlug, setActiveSlug] = useState<string>('');

  useEffect(() => {
    if (items.length === 0) {
      setActiveSlug('');
      return;
    }

    const rootEl =
      scrollRoot !== undefined
        ? scrollRoot
        : (scrollContainerRef?.current ?? null);
    const elements = items
      .map((item) => findHeadingBySlug(rootEl, item.slug))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) {
      setActiveSlug(items[0]?.slug ?? '');
      return;
    }

    setActiveSlug(computeCurrentHeadingSlug(elements, rootEl));

    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        setActiveSlug(computeCurrentHeadingSlug(elements, rootEl));
      });
    };

    const target: HTMLElement | Window = rootEl ?? window;
    target.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      target.removeEventListener('scroll', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [items, scrollRoot, scrollContainerRef]);

  return activeSlug;
}

export function TableOfContents({
  content,
  scrollContainerRef,
  scrollElement,
  activeSlugOverride,
  onItemSelect,
  hideHeader = false,
  readingMinutes,
}: TableOfContentsProps) {
  const items = useMemo(() => getFilteredTocItems(content), [content]);
  const trackedSlug = useActiveHeading(
    activeSlugOverride !== undefined ? [] : items,
    scrollElement,
    scrollContainerRef
  );
  const activeSlug = activeSlugOverride ?? trackedSlug;
  const tocScrollerRef = useRef<HTMLDivElement>(null);
  const activeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const container = tocScrollerRef.current;
    const btn = activeBtnRef.current;
    if (!container || !btn) return;
    const cRect = container.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    const topBand = cRect.top + cRect.height * 0.2;
    const bottomBand = cRect.bottom - cRect.height * 0.2;
    if (bRect.top < topBand || bRect.bottom > bottomBand) {
      const targetTop =
        container.scrollTop +
        (bRect.top - cRect.top) -
        cRect.height / 2 +
        bRect.height / 2;
      container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    }
  }, [activeSlug]);

  const handleClick = useCallback(
    (slug: string) => {
      onItemSelect?.(slug);
      requestAnimationFrame(() => {
        const root =
          scrollElement !== undefined
            ? scrollElement
            : (scrollContainerRef?.current ?? null);
        const el = findHeadingBySlug(root, slug);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    },
    [onItemSelect, scrollContainerRef, scrollElement]
  );

  if (items.length === 0) return null;

  const minLevel = Math.min(...items.map((i) => i.level));
  const activeIdx = items.findIndex((i) => i.slug === activeSlug);
  const approxLeft =
    readingMinutes && readingMinutes > 1 && items.length > 1 && activeIdx >= 0
      ? Math.max(1, Math.ceil(readingMinutes * (1 - activeIdx / items.length)))
      : readingMinutes;

  return (
    <div
      ref={tocScrollerRef}
      className="h-full overflow-y-auto p-4 scrollbar-thin"
    >
      {!hideHeader && (
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--docs-muted-fg)]">
            On this page
          </h3>
          {approxLeft && approxLeft > 0 ? (
            <span className="text-[10.5px] font-mono tabular-nums text-[var(--docs-muted-fg)]">
              ~{approxLeft}m left
            </span>
          ) : null}
        </div>
      )}
      <nav
        aria-label="On this page"
        className="space-y-0.5 border-l border-[var(--docs-border)]"
      >
        {items.map((item, index) => {
          const isActive = activeSlug === item.slug;
          return (
            <button
              key={`${item.slug}-${index}`}
              ref={isActive ? activeBtnRef : undefined}
              type="button"
              title={item.text}
              onClick={() => handleClick(item.slug)}
              aria-current={isActive ? 'location' : undefined}
              className={cn(
                'block w-full text-left text-xs leading-relaxed py-2 lg:py-1 pr-2 transition-colors duration-150 border-l-2 -ml-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent rounded-r',
                isActive
                  ? 'border-accent text-accent-text font-semibold bg-accent/8 lg:bg-accent/[0.05]'
                  : 'border-transparent text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] hover:border-gray-300 dark:hover:border-white/25'
              )}
              style={{
                paddingLeft: `${(item.level - minLevel) * 12 + 12}px`,
              }}
            >
              <span className="line-clamp-2">{item.text}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
