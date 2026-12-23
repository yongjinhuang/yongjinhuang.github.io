'use client';

import { memo, useState, useEffect, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';
import {
  parseMarkdownHeadings,
  extractHtmlHeadings,
  findHeadingBySlug,
  getPreferredScrollBehavior,
} from '@/lib/docs/markdown-utils';

export interface TocItem {
  readonly level: number;
  readonly text: string;
  readonly slug: string;
}

const EMPTY_TOC_ITEMS: readonly TocItem[] = [];

interface TableOfContentsProps {
  readonly items: readonly TocItem[];
  readonly scrollElement?: HTMLElement | null;
  readonly activeSlugOverride?: string;
  readonly onItemSelect?: (slug: string) => void;
  readonly hideHeader?: boolean;
  readonly readingMinutes?: number;
}

function parseTocItems(markdown: string): readonly TocItem[] {
  if (!markdown) return EMPTY_TOC_ITEMS;
  if (/^\s*<!doctype\s+html/i.test(markdown) || /<html[\s>]/i.test(markdown)) {
    return extractHtmlHeadings(markdown);
  }
  return parseMarkdownHeadings(markdown)
    .filter((heading) => heading.level <= 4)
    .map(({ level, text, slug }) => ({ level, text, slug }));
}

export function getFilteredTocItems(markdown: string): readonly TocItem[] {
  const allItems = parseTocItems(markdown);
  if (allItems.length === 0) return EMPTY_TOC_ITEMS;
  const h1Count = allItems.filter((i) => i.level === 1).length;
  const hasSubheadings = allItems.some((i) => i.level >= 2);
  const bodyItems =
    h1Count <= 1 && hasSubheadings
      ? allItems.filter((i) => i.level >= 2)
      : allItems;
  const topLevel = Math.min(...bodyItems.map((i) => i.level));
  return bodyItems.filter((i) => i.level <= topLevel + 1);
}

interface HeadingOffsetEntry {
  readonly slug: string;
  readonly offsetTop: number;
}

function measureHeadingOffsets(
  elements: readonly HTMLElement[],
  rootEl: HTMLElement | null
): readonly HeadingOffsetEntry[] {
  const rootTop = rootEl ? rootEl.getBoundingClientRect().top : 0;
  const scrollTop = rootEl ? rootEl.scrollTop : window.scrollY;
  const base = scrollTop - rootTop;
  return elements.map((el) => ({
    slug: el.id,
    offsetTop: el.getBoundingClientRect().top + base,
  }));
}

function findActiveHeadingSlug(
  offsets: readonly HeadingOffsetEntry[],
  rootEl: HTMLElement | null
): string {
  if (offsets.length === 0) return '';
  if (
    rootEl &&
    rootEl.scrollHeight > rootEl.clientHeight + 24 &&
    rootEl.scrollTop + rootEl.clientHeight >= rootEl.scrollHeight - 16
  ) {
    return offsets[offsets.length - 1].slug;
  }
  const scrollTop = rootEl ? rootEl.scrollTop : window.scrollY;
  const threshold = scrollTop + 88;
  if (offsets[0].offsetTop > threshold) {
    return offsets[0].slug;
  }
  let lo = 0;
  let hi = offsets.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >>> 1;
    if (offsets[mid].offsetTop <= threshold) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return offsets[lo].slug;
}

export function useActiveHeading(
  items: readonly TocItem[],
  scrollRoot: HTMLElement | null | undefined
): string {
  const [activeSlug, setActiveSlug] = useState<string>('');

  useEffect(() => {
    if (items.length === 0) {
      setActiveSlug('');
      return;
    }

    const rootEl = scrollRoot ?? null;
    const resolveElements = (): HTMLElement[] =>
      items
        .map((item) => findHeadingBySlug(rootEl, item.slug))
        .filter((el): el is HTMLElement => el !== null);

    let elements = resolveElements();
    let cachedOffsets: readonly HeadingOffsetEntry[] | null = null;
    const getOffsets = (): readonly HeadingOffsetEntry[] => {
      if (cachedOffsets === null) {
        cachedOffsets = measureHeadingOffsets(elements, rootEl);
      }
      return cachedOffsets;
    };

    const updateActive = () => {
      if (elements.length === 0) {
        const fallback = items[0]?.slug ?? '';
        setActiveSlug((prev) => (prev === fallback ? prev : fallback));
        return;
      }
      const nextSlug = findActiveHeadingSlug(getOffsets(), rootEl);
      setActiveSlug((prev) => (prev === nextSlug ? prev : nextSlug));
    };

    let rafId: number | null = null;
    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateActive();
      });
    };

    const handleInvalidate = () => {
      cachedOffsets = null;
      scheduleUpdate();
    };

    const target: HTMLElement | Window = rootEl ?? window;
    let listenersAttached = false;
    let resizeObserver: ResizeObserver | null = null;
    let observedChild: Element | null = null;

    const syncResizeObserver = () => {
      if (typeof ResizeObserver === 'undefined' || !rootEl) return;
      const nextChild = rootEl.firstElementChild;
      if (nextChild === observedChild) return;
      if (!resizeObserver) {
        resizeObserver = new ResizeObserver(handleInvalidate);
      }
      if (observedChild) resizeObserver.unobserve(observedChild);
      observedChild = nextChild;
      if (observedChild) resizeObserver.observe(observedChild);
    };

    const ensureListeners = () => {
      if (listenersAttached) return;
      listenersAttached = true;
      target.addEventListener('scroll', scheduleUpdate, { passive: true });
      window.addEventListener('resize', handleInvalidate, { passive: true });
      syncResizeObserver();
    };

    updateActive();
    if (elements.length > 0) {
      ensureListeners();
    }

    let mutationObserver: MutationObserver | null = null;
    if (
      rootEl &&
      elements.length < items.length &&
      typeof MutationObserver !== 'undefined'
    ) {
      mutationObserver = new MutationObserver(() => {
        const nextElements = resolveElements();
        const changed =
          nextElements.length !== elements.length ||
          nextElements.some((el, idx) => el !== elements[idx]);
        if (changed) {
          elements = nextElements;
          cachedOffsets = null;
          if (elements.length > 0) {
            ensureListeners();
            syncResizeObserver();
            scheduleUpdate();
          }
        }
        if (elements.length >= items.length) {
          mutationObserver?.disconnect();
          mutationObserver = null;
        }
      });
      mutationObserver.observe(rootEl, { childList: true, subtree: true });
    }

    return () => {
      if (listenersAttached) {
        target.removeEventListener('scroll', scheduleUpdate);
        window.removeEventListener('resize', handleInvalidate);
      }
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [items, scrollRoot]);

  return activeSlug;
}

export const TableOfContents = memo(function TableOfContents({
  items,
  scrollElement,
  activeSlugOverride,
  onItemSelect,
  hideHeader = false,
  readingMinutes,
}: TableOfContentsProps) {
  const trackedSlug = useActiveHeading(
    activeSlugOverride !== undefined ? EMPTY_TOC_ITEMS : items,
    scrollElement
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
      container.scrollTo({
        top: Math.max(0, targetTop),
        behavior: getPreferredScrollBehavior(),
      });
    }
  }, [activeSlug]);

  const handleClick = useCallback(
    (slug: string) => {
      onItemSelect?.(slug);
      requestAnimationFrame(() => {
        const el = findHeadingBySlug(scrollElement ?? null, slug);
        if (el) {
          el.scrollIntoView({
            behavior: getPreferredScrollBehavior(),
            block: 'start',
          });
        }
      });
    },
    [onItemSelect, scrollElement]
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
      className="h-full overflow-y-auto overscroll-contain p-4 scrollbar-thin"
    >
      {!hideHeader && (
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-[11px] font-medium text-[var(--docs-muted-fg)]">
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
                'flex items-center w-full min-h-11 lg:min-h-0 text-left text-xs leading-relaxed py-2 lg:py-1 pr-2 transition-colors duration-150 border-l-2 -ml-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent rounded-r',
                isActive
                  ? 'border-accent text-accent-text font-semibold bg-accent/8 lg:bg-accent/[0.05]'
                  : 'border-transparent text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] hover:border-[var(--docs-muted-fg)]/45'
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
});
