'use client';

import { memo, useState, useEffect, useMemo, useCallback } from 'react';
import { HiChevronDown, HiListBullet } from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import {
  TableOfContents,
  useActiveHeading,
  type TocItem,
} from './TableOfContents';

const EMPTY_TOC_ITEMS: readonly TocItem[] = [];

export interface MobileTocBarProps {
  readonly isOpen: boolean;
  readonly onToggle: () => void;
  readonly onClose: () => void;
  readonly content: string;
  readonly tocItems: readonly TocItem[];
  readonly scrollElement: HTMLElement | null;
  readonly onSelectSlug: (slug: string) => void;
}

export const MobileTocBar = memo(function MobileTocBar({
  isOpen,
  onToggle,
  onClose,
  content,
  tocItems,
  scrollElement,
  onSelectSlug,
}: MobileTocBarProps) {
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const activeHeadingSlug = useActiveHeading(
    isMobileViewport ? tocItems : EMPTY_TOC_ITEMS,
    isMobileViewport ? scrollElement : null
  );

  const activeHeadingIdx = useMemo(
    () => tocItems.findIndex((item) => item.slug === activeHeadingSlug),
    [tocItems, activeHeadingSlug]
  );
  const activeHeadingItem =
    activeHeadingIdx >= 0 ? tocItems[activeHeadingIdx] : tocItems[0];

  const handleItemSelect = useCallback(
    (slug: string) => {
      onClose();
      onSelectSlug(slug);
    },
    [onClose, onSelectSlug]
  );

  return (
    <div className="lg:hidden relative border-b border-[var(--docs-border)] bg-[var(--docs-chrome-bg)]/95 shrink-0 z-20">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls="docs-mobile-toc"
        className="w-full px-3 py-2.5 min-h-10 flex items-center justify-between gap-2 text-xs font-sans text-[var(--docs-body-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <HiListBullet
            aria-hidden="true"
            className="w-3.5 h-3.5 text-accent-text shrink-0"
          />
          <span className="truncate font-semibold text-[var(--docs-heading-fg)]">
            {activeHeadingItem?.text || 'On this page'}
          </span>
        </span>
        <span className="flex items-center gap-1.5 shrink-0 text-[11px] font-mono text-[var(--docs-muted-fg)]">
          {activeHeadingIdx >= 0 && (
            <span className="tabular-nums">
              {activeHeadingIdx + 1}/{tocItems.length}
            </span>
          )}
          <HiChevronDown
            aria-hidden="true"
            className={cn(
              'w-3.5 h-3.5 text-accent-text transition-transform duration-200',
              isOpen && 'rotate-180'
            )}
          />
        </span>
      </button>

      {isOpen && (
        <div
          id="docs-mobile-toc"
          className="absolute inset-x-0 top-full z-30 max-h-[60dvh] overflow-y-auto overscroll-contain border-b border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] shadow-xl"
        >
          <TableOfContents
            items={tocItems}
            content={content}
            scrollElement={scrollElement}
            activeSlugOverride={activeHeadingSlug}
            onItemSelect={handleItemSelect}
            hideHeader
          />
        </div>
      )}
    </div>
  );
});
