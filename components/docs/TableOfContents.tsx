'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import type { RefObject } from 'react';
import { cn } from '@/lib/utils';
import {
  stripMarkdownFormatting,
  buildHeadingIdMap,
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
}

export function parseTocItems(markdown: string): readonly TocItem[] {
  if (!markdown) return [];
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
  const topLevel = Math.min(...allItems.map((i) => i.level));
  return allItems.filter((i) => i.level <= topLevel + 1);
}

function computeCurrentHeadingSlug(
  elements: readonly HTMLElement[],
  rootEl: HTMLElement | null
): string {
  if (elements.length === 0) return '';
  const rootTop = rootEl ? rootEl.getBoundingClientRect().top : 0;
  const threshold = rootTop + 48;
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
}: TableOfContentsProps) {
  const items = useMemo(() => getFilteredTocItems(content), [content]);
  const trackedSlug = useActiveHeading(
    activeSlugOverride !== undefined ? [] : items,
    scrollElement,
    scrollContainerRef
  );
  const activeSlug = activeSlugOverride ?? trackedSlug;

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

  return (
    <div className="h-full overflow-y-auto p-4 scrollbar-thin">
      {!hideHeader && (
        <h3 className="text-[11px] font-mono font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3">
          On this page
        </h3>
      )}
      <nav
        aria-label="On this page"
        className="space-y-0.5 border-l border-gray-200 dark:border-white/10"
      >
        {items.map((item, index) => (
          <button
            key={`${item.slug}-${index}`}
            type="button"
            onClick={() => handleClick(item.slug)}
            aria-current={activeSlug === item.slug ? 'location' : undefined}
            className={cn(
              'block w-full text-left text-xs leading-relaxed py-2 lg:py-1 pr-2 transition-colors duration-150 border-l-2 -ml-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent rounded-r',
              activeSlug === item.slug
                ? 'border-accent text-accent font-medium bg-accent/5 lg:bg-transparent'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-white/20'
            )}
            style={{
              paddingLeft: `${(item.level - minLevel) * 12 + 12}px`,
            }}
          >
            <span className="line-clamp-2">{item.text}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
