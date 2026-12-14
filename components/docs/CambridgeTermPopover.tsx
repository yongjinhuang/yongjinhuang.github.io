'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { FolderGlossary, GlossaryEntry, InterviewFileMeta } from '@/types';
import { stopGlossaryPronunciation } from '@/lib/docs';
import { CambridgeTermCard } from './CambridgeTermCard';

export interface CambridgeTermPopoverProps {
  readonly enabled?: boolean;
  readonly glossariesByCategory: Readonly<Record<string, FolderGlossary>>;
  readonly files: readonly InterviewFileMeta[];
  readonly currentVault: string;
  readonly canShowSplit: boolean;
  readonly onNavigateDoc: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
  readonly onOpenGlossaryEntry: (
    category: string,
    entryId: string,
    options?: { split?: boolean }
  ) => void;
}

interface PopoverTarget {
  readonly entry: GlossaryEntry;
  readonly category: string;
  readonly currentModuleStem: string;
  readonly pinned: boolean;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly placeAbove: boolean;
  readonly maxHeight: number;
}

const POPOVER_MAX_WIDTH = 396;
const VIEWPORT_MARGIN = 12;
const HOVER_OPEN_DELAY_MS = 140;
const HOVER_CLOSE_DELAY_MS = 180;

function computePopoverGeometryFromRect(rect: DOMRect): {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly placeAbove: boolean;
  readonly maxHeight: number;
} {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(
    POPOVER_MAX_WIDTH,
    Math.max(260, vw - VIEWPORT_MARGIN * 2)
  );

  const left = Math.max(
    VIEWPORT_MARGIN,
    Math.min(
      vw - width - VIEWPORT_MARGIN,
      rect.left + rect.width / 2 - width / 2
    )
  );

  const spaceBelow = vh - rect.bottom - VIEWPORT_MARGIN - 8;
  const spaceAbove = rect.top - VIEWPORT_MARGIN - 8;
  const placeAbove = spaceBelow < 310 && spaceAbove > spaceBelow;
  const top = placeAbove ? rect.top - 8 : rect.bottom + 8;
  const availableVertical = placeAbove ? spaceAbove : spaceBelow;
  const maxHeight = Math.max(200, Math.min(540, Math.floor(availableVertical)));

  return { left, top, width, placeAbove, maxHeight };
}

function extractStemFromSlug(slug: string, category: string): string {
  if (!slug) return '';
  if (category && slug.startsWith(`${category}/`)) {
    return slug.slice(category.length + 1);
  }
  const slashIdx = slug.lastIndexOf('/');
  return slashIdx >= 0 ? slug.slice(slashIdx + 1) : slug;
}

export function CambridgeTermPopover({
  enabled = true,
  glossariesByCategory,
  files,
  currentVault,
  canShowSplit,
  onNavigateDoc,
  onOpenGlossaryEntry,
}: CambridgeTermPopoverProps) {
  const [target, setTarget] = useState<PopoverTarget | null>(null);

  const popoverRef = useRef<HTMLDivElement>(null);
  const activeAnchorRef = useRef<HTMLElement | null>(null);
  const pinnedRef = useRef(false);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fileTitleBySlug = useMemo(
    () => new Map(files.map((f) => [f.slug, f.title])),
    [files]
  );

  const entryMapByCategory = useMemo(() => {
    const byCategory = new Map<string, ReadonlyMap<string, GlossaryEntry>>();
    for (const [cat, glossary] of Object.entries(glossariesByCategory)) {
      const map = new Map<string, GlossaryEntry>();
      for (const entry of glossary.entries) {
        map.set(entry.id, entry);
      }
      byCategory.set(cat, map);
    }
    return byCategory;
  }, [glossariesByCategory]);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const clearActiveAnchorAttrs = useCallback(() => {
    const prev = activeAnchorRef.current;
    if (prev) {
      prev.removeAttribute('data-glossary-open');
      prev.removeAttribute('aria-expanded');
    }
    activeAnchorRef.current = null;
  }, []);

  const dismissPopover = useCallback(
    (restoreFocus = false) => {
      clearTimers();
      if (activeAnchorRef.current) {
        stopGlossaryPronunciation();
      }
      const anchor = activeAnchorRef.current;
      const focusInsidePopover =
        restoreFocus &&
        Boolean(
          popoverRef.current &&
          document.activeElement instanceof Node &&
          popoverRef.current.contains(document.activeElement)
        );
      clearActiveAnchorAttrs();
      pinnedRef.current = false;
      setTarget(null);
      if (focusInsidePopover && anchor?.isConnected) {
        anchor.focus();
      }
    },
    [clearTimers, clearActiveAnchorAttrs]
  );

  const resolveAnchorData = useCallback(
    (
      termEl: HTMLElement
    ): {
      readonly entry: GlossaryEntry;
      readonly category: string;
      readonly currentModuleStem: string;
    } | null => {
      const entryId = termEl.getAttribute('data-glossary-id') ?? '';
      if (!entryId) return null;

      const articleEl = termEl.closest<HTMLElement>('[data-glossary-category]');
      const category = articleEl?.getAttribute('data-glossary-category') ?? '';
      const docSlug = articleEl?.getAttribute('data-glossary-slug') ?? '';

      let resolvedCategory = category;
      let entryMap = category ? entryMapByCategory.get(category) : undefined;
      if (!category) {
        const firstGlossary = Object.entries(glossariesByCategory)[0];
        if (!firstGlossary) return null;
        resolvedCategory = firstGlossary[1].category;
        entryMap = entryMapByCategory.get(firstGlossary[0]);
      }

      const entry = entryMap?.get(entryId);
      if (!entry) return null;

      return {
        entry,
        category: resolvedCategory,
        currentModuleStem: extractStemFromSlug(docSlug, resolvedCategory),
      };
    },
    [entryMapByCategory, glossariesByCategory]
  );

  const openForAnchor = useCallback(
    (termEl: HTMLElement, pin: boolean) => {
      const resolved = resolveAnchorData(termEl);
      if (!resolved) return;

      if (activeAnchorRef.current && activeAnchorRef.current !== termEl) {
        activeAnchorRef.current.removeAttribute('data-glossary-open');
        activeAnchorRef.current.removeAttribute('aria-expanded');
      }

      activeAnchorRef.current = termEl;
      pinnedRef.current = pin;
      termEl.setAttribute('data-glossary-open', 'true');
      termEl.setAttribute('aria-expanded', 'true');

      const geom = computePopoverGeometryFromRect(
        termEl.getBoundingClientRect()
      );
      setTarget({
        ...resolved,
        pinned: pin,
        ...geom,
      });
    },
    [resolveAnchorData]
  );

  // Dismiss when vault switches or inline glossary highlights are turned off
  useEffect(() => {
    dismissPopover(false);
  }, [currentVault, enabled, dismissPopover]);

  // Clean up attributes on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      if (activeAnchorRef.current) {
        stopGlossaryPronunciation();
      }
      clearActiveAnchorAttrs();
    };
  }, [clearTimers, clearActiveAnchorAttrs]);

  // Delegated hover, tap/click, keyboard, outside click, and scroll/resize listeners
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const hoverMediaQuery = window.matchMedia?.(
      '(hover: hover) and (pointer: fine)'
    );
    let viewportRafId: number | null = null;

    const scheduleClose = () => {
      if (openTimerRef.current !== null) {
        clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }
      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
      }
      closeTimerRef.current = setTimeout(() => {
        if (!pinnedRef.current) {
          dismissPopover(false);
        }
      }, HOVER_CLOSE_DELAY_MS);
    };

    const handlePointerOver = (e: PointerEvent) => {
      const node = e.target instanceof HTMLElement ? e.target : null;
      if (!node) return;

      if (popoverRef.current?.contains(node)) {
        clearTimers();
        return;
      }

      if (pinnedRef.current) return;
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!(hoverMediaQuery?.matches ?? false)) return;

      const termEl = node.closest<HTMLElement>(
        '.docs-glossary-term[data-glossary-id]'
      );
      if (!termEl) return;

      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      if (activeAnchorRef.current === termEl) return;

      if (openTimerRef.current !== null) {
        clearTimeout(openTimerRef.current);
      }
      openTimerRef.current = setTimeout(() => {
        openTimerRef.current = null;
        if (!pinnedRef.current && termEl.isConnected) {
          openForAnchor(termEl, false);
        }
      }, HOVER_OPEN_DELAY_MS);
    };

    const handlePointerOut = (e: PointerEvent) => {
      if (pinnedRef.current) return;
      if (e.pointerType && e.pointerType !== 'mouse') return;

      const related =
        e.relatedTarget instanceof HTMLElement ? e.relatedTarget : null;
      if (
        related &&
        (popoverRef.current?.contains(related) ||
          (activeAnchorRef.current &&
            activeAnchorRef.current.contains(related)))
      ) {
        return;
      }

      const fromNode = e.target instanceof HTMLElement ? e.target : null;
      if (
        fromNode &&
        (popoverRef.current?.contains(fromNode) ||
          fromNode.closest('.docs-glossary-term[data-glossary-id]'))
      ) {
        scheduleClose();
      }
    };

    const handleClick = (e: MouseEvent) => {
      const node = e.target instanceof HTMLElement ? e.target : null;
      if (!node) return;
      if (popoverRef.current?.contains(node)) return;

      const termEl = node.closest<HTMLElement>(
        '.docs-glossary-term[data-glossary-id]'
      );
      if (!termEl) return;

      e.preventDefault();
      e.stopPropagation();
      clearTimers();

      if (activeAnchorRef.current === termEl) {
        if (pinnedRef.current) {
          dismissPopover(false);
        } else {
          pinnedRef.current = true;
          setTarget((prev) => (prev ? { ...prev, pinned: true } : null));
        }
        return;
      }

      openForAnchor(termEl, true);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!activeAnchorRef.current) return;
      const node = e.target instanceof HTMLElement ? e.target : null;
      if (!node) return;
      if (popoverRef.current?.contains(node)) return;
      if (node.closest('.docs-glossary-term[data-glossary-id]')) return;
      dismissPopover(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeAnchorRef.current) {
        e.preventDefault();
        e.stopPropagation();
        dismissPopover(true);
        return;
      }

      if (e.key === 'Enter' || e.key === ' ') {
        const node = e.target instanceof HTMLElement ? e.target : null;
        const termEl = node?.closest<HTMLElement>(
          '.docs-glossary-term[data-glossary-id]'
        );
        if (!termEl) return;

        e.preventDefault();
        e.stopPropagation();
        clearTimers();

        if (activeAnchorRef.current === termEl && pinnedRef.current) {
          dismissPopover(true);
        } else {
          openForAnchor(termEl, true);
        }
      }
    };

    const runViewportSync = () => {
      viewportRafId = null;
      const anchor = activeAnchorRef.current;
      if (!anchor) return;
      if (!anchor.isConnected || !pinnedRef.current) {
        dismissPopover(false);
        return;
      }

      const rect = anchor.getBoundingClientRect();
      if (rect.bottom < 36 || rect.top > window.innerHeight - 24) {
        dismissPopover(false);
        return;
      }

      const geom = computePopoverGeometryFromRect(rect);
      setTarget((prev) => {
        if (!prev) return null;
        if (
          prev.left === geom.left &&
          prev.top === geom.top &&
          prev.width === geom.width &&
          prev.placeAbove === geom.placeAbove &&
          prev.maxHeight === geom.maxHeight
        ) {
          return prev;
        }
        return { ...prev, ...geom };
      });
    };

    const syncOrDismissOnViewportChange = (e?: Event) => {
      if (
        e &&
        e.target instanceof Node &&
        popoverRef.current?.contains(e.target)
      ) {
        return;
      }

      const anchor = activeAnchorRef.current;
      if (!anchor) {
        if (openTimerRef.current !== null) {
          clearTimeout(openTimerRef.current);
          openTimerRef.current = null;
        }
        return;
      }

      if (!anchor.isConnected || !pinnedRef.current) {
        if (viewportRafId !== null) {
          window.cancelAnimationFrame(viewportRafId);
          viewportRafId = null;
        }
        dismissPopover(false);
        return;
      }

      if (viewportRafId === null) {
        viewportRafId = window.requestAnimationFrame(runViewportSync);
      }
    };

    document.addEventListener('pointerover', handlePointerOver);
    document.addEventListener('pointerout', handlePointerOut);
    document.addEventListener('click', handleClick);
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('scroll', syncOrDismissOnViewportChange, {
      capture: true,
      passive: true,
    });
    window.addEventListener('resize', syncOrDismissOnViewportChange, {
      passive: true,
    });

    return () => {
      if (viewportRafId !== null) {
        window.cancelAnimationFrame(viewportRafId);
      }
      document.removeEventListener('pointerover', handlePointerOver);
      document.removeEventListener('pointerout', handlePointerOut);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('scroll', syncOrDismissOnViewportChange, {
        capture: true,
      });
      window.removeEventListener('resize', syncOrDismissOnViewportChange);
    };
  }, [enabled, clearTimers, dismissPopover, openForAnchor]);

  if (!enabled || !target) return null;

  const moduleSlug = target.category
    ? `${target.category}/${target.entry.sourceModule}`
    : target.entry.sourceModule;
  const moduleTitle = fileTitleBySlug.get(moduleSlug);

  return (
    <div
      ref={popoverRef}
      data-docs-ui="true"
      role="dialog"
      aria-label={`Cambridge dictionary entry for ${target.entry.term}`}
      style={{
        left: `${target.left}px`,
        top: `${target.top}px`,
        width: `${target.width}px`,
        maxHeight: `${target.maxHeight}px`,
      }}
      className={`fixed z-[85] overflow-y-auto overscroll-contain scrollbar-thin rounded-2xl shadow-2xl ${
        target.placeAbove ? '-translate-y-full' : ''
      }`}
    >
      <CambridgeTermCard
        entry={target.entry}
        category={target.category}
        currentModuleStem={target.currentModuleStem}
        moduleTitle={moduleTitle}
        canShowSplit={canShowSplit}
        showGlossaryFooter
        compact
        onClose={target.pinned ? () => dismissPopover(true) : undefined}
        onNavigateModule={(slug, opts) => {
          dismissPopover(false);
          onNavigateDoc(slug, {
            vault: currentVault,
            split: opts?.split,
          });
        }}
        onViewInGlossary={(opts) => {
          const cat = target.category;
          const entryId = target.entry.id;
          dismissPopover(false);
          onOpenGlossaryEntry(cat, entryId, opts);
        }}
        className="border-[#1d2a57]/30 dark:border-[#fec400]/30 shadow-2xl"
      />
    </div>
  );
}
