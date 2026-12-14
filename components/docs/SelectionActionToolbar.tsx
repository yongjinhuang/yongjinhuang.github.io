'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  HiSpeakerWave,
  HiClipboardDocument,
  HiMagnifyingGlass,
  HiCheck,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';

interface SelectionSnapshot {
  readonly text: string;
  readonly startLine: number | null;
  readonly x: number;
  readonly y: number;
  readonly placeBelow: boolean;
}

interface SelectionActionToolbarProps {
  readonly scrollElement: HTMLElement | null;
  readonly docTitle: string;
  readonly onListenFromHere: (payload: {
    readonly startLine: number | null;
    readonly text: string;
  }) => void;
  readonly onSearchSelection: (query: string) => void;
}

function findNearestSourceLine(node: Node | null): number | null {
  let curr: HTMLElement | null =
    node instanceof HTMLElement ? node : (node?.parentElement ?? null);
  while (curr && curr.tagName !== 'ARTICLE') {
    const attr = curr.getAttribute('data-source-line');
    if (attr) {
      const parsed = Number(attr);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    curr = curr.parentElement;
  }
  return null;
}

function findNearestHeadingId(article: HTMLElement, anchorNode: Node): string {
  const headings = Array.from(
    article.querySelectorAll<HTMLElement>(
      'h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]'
    )
  ).filter((h) => !h.classList.contains('sr-only'));

  let matched = '';
  for (const h of headings) {
    const pos = h.compareDocumentPosition(anchorNode);
    if (
      h === anchorNode ||
      (pos & Node.DOCUMENT_POSITION_CONTAINED_BY) !== 0 ||
      (pos & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
    ) {
      matched = h.id;
    } else {
      break;
    }
  }
  return matched;
}

export function SelectionActionToolbar({
  scrollElement,
  docTitle,
  onListenFromHere,
  onSearchSelection,
}: SelectionActionToolbarProps) {
  const [snapshot, setSnapshot] = useState<SelectionSnapshot | null>(null);
  const [copiedQuote, setCopiedQuote] = useState(false);
  const copiedQuoteRef = useRef(false);
  const mountedRef = useRef(true);
  const coarsePointerQueryRef = useRef<MediaQueryList | null>(null);
  const selectionAnchorRef = useRef<{
    readonly article: HTMLElement;
    readonly startContainer: Node;
  } | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    copiedQuoteRef.current = copiedQuote;
  }, [copiedQuote]);

  useEffect(() => {
    mountedRef.current = true;
    if (typeof window !== 'undefined' && window.matchMedia) {
      coarsePointerQueryRef.current = window.matchMedia('(pointer: coarse)');
    }
    return () => {
      mountedRef.current = false;
      selectionAnchorRef.current = null;
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const clearSelectionSnapshot = useCallback(() => {
    selectionAnchorRef.current = null;
    setSnapshot(null);
  }, []);

  const measureSelection = useCallback(() => {
    if (!scrollElement || typeof window === 'undefined') {
      clearSelectionSnapshot();
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      clearSelectionSnapshot();
      return;
    }

    const rawText = sel.toString();
    const cleaned = rawText.replace(/\s+/g, ' ').trim();
    if (cleaned.length < 2 || cleaned.length > 1600) {
      clearSelectionSnapshot();
      return;
    }

    const range = sel.getRangeAt(0);
    const ancestor = range.commonAncestorContainer;
    const ancestorEl =
      ancestor instanceof HTMLElement ? ancestor : ancestor.parentElement;

    if (!ancestorEl || !scrollElement.contains(ancestorEl)) {
      clearSelectionSnapshot();
      return;
    }

    if (ancestorEl.closest('[data-docs-ui="true"], button, input, select')) {
      clearSelectionSnapshot();
      return;
    }

    const article = ancestorEl.closest('article');
    if (!article) {
      clearSelectionSnapshot();
      return;
    }

    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      clearSelectionSnapshot();
      return;
    }

    // Hide if selection scrolled out of visible pane bounds
    const containerRect = scrollElement.getBoundingClientRect();
    if (rect.bottom < containerRect.top || rect.top > containerRect.bottom) {
      clearSelectionSnapshot();
      return;
    }

    const isCoarsePointer = coarsePointerQueryRef.current?.matches ?? false;
    const placeBelow = isCoarsePointer || rect.top < 76;
    const halfWidth = 132;
    const x = Math.max(
      halfWidth + 8,
      Math.min(window.innerWidth - halfWidth - 8, rect.left + rect.width / 2)
    );
    const y = placeBelow
      ? Math.min(window.innerHeight - 54, rect.bottom + 10)
      : Math.max(12, rect.top - 10);

    const text = rawText.trim();
    const startLine = findNearestSourceLine(range.startContainer);
    selectionAnchorRef.current = {
      article,
      startContainer: range.startContainer,
    };

    setSnapshot((prev) => {
      if (
        prev &&
        prev.text === text &&
        prev.startLine === startLine &&
        prev.x === x &&
        prev.y === y &&
        prev.placeBelow === placeBelow
      ) {
        return prev;
      }
      return {
        text,
        startLine,
        x,
        y,
        placeBelow,
      };
    });
  }, [scrollElement, clearSelectionSnapshot]);

  useEffect(() => {
    if (!scrollElement) {
      clearSelectionSnapshot();
      return;
    }

    let rafId: number | null = null;
    const scheduleMeasure = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measureSelection();
      });
    };

    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        if (!copiedQuoteRef.current) clearSelectionSnapshot();
        return;
      }
      scheduleMeasure();
    };

    const handleScrollOrResize = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        if (selectionAnchorRef.current !== null && !copiedQuoteRef.current) {
          clearSelectionSnapshot();
        }
        return;
      }
      scheduleMeasure();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearSelectionSnapshot();
      }
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    scrollElement.addEventListener('pointerup', scheduleMeasure);
    scrollElement.addEventListener('scroll', handleScrollOrResize, {
      passive: true,
    });
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      document.removeEventListener('selectionchange', handleSelectionChange);
      scrollElement.removeEventListener('pointerup', scheduleMeasure);
      scrollElement.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [scrollElement, measureSelection, clearSelectionSnapshot]);

  if (!snapshot) return null;

  const handleListen = () => {
    const payload = {
      startLine: snapshot.startLine,
      text: snapshot.text,
    };
    window.getSelection()?.removeAllRanges();
    clearSelectionSnapshot();
    onListenFromHere(payload);
  };

  const handleCopyQuote = async () => {
    let nearestHeadingId = '';
    const anchor = selectionAnchorRef.current;
    if (
      anchor &&
      anchor.article.isConnected &&
      anchor.article.contains(anchor.startContainer)
    ) {
      nearestHeadingId = findNearestHeadingId(
        anchor.article,
        anchor.startContainer
      );
    } else if (typeof window !== 'undefined') {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const startContainer = sel.getRangeAt(0).startContainer;
        const startEl =
          startContainer instanceof HTMLElement
            ? startContainer
            : startContainer.parentElement;
        const article = startEl?.closest('article');
        if (article) {
          nearestHeadingId = findNearestHeadingId(article, startContainer);
        }
      }
    }

    const quotedLines = snapshot.text
      .split('\n')
      .map((line) => `> ${line}`)
      .join('\n');
    const hashSuffix = nearestHeadingId
      ? `#${encodeURIComponent(nearestHeadingId)}`
      : '';
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}${window.location.search}${hashSuffix}`
        : '';
    const citation = shareUrl
      ? `${quotedLines}\n>\n> — [${docTitle}](${shareUrl})`
      : `${quotedLines}\n>\n> — ${docTitle}`;

    try {
      await navigator.clipboard.writeText(citation);
      if (!mountedRef.current) return;
      copiedQuoteRef.current = true;
      setCopiedQuote(true);
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        copiedQuoteRef.current = false;
        setCopiedQuote(false);
        window.getSelection()?.removeAllRanges();
        clearSelectionSnapshot();
        copyTimerRef.current = null;
      }, 950);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSearch = () => {
    const query = snapshot.text.replace(/\s+/g, ' ').trim().slice(0, 80);
    window.getSelection()?.removeAllRanges();
    clearSelectionSnapshot();
    onSearchSelection(query);
  };

  return (
    <div
      data-docs-ui="true"
      role="toolbar"
      aria-label="Selected text actions"
      onMouseDown={(e) => {
        // Keep active browser selection intact while clicking toolbar buttons
        e.preventDefault();
      }}
      style={{
        left: `${snapshot.x}px`,
        top: `${snapshot.y}px`,
      }}
      className={cn(
        'fixed z-[85] -translate-x-1/2 flex items-center gap-0.5 p-1 rounded-full border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)]/95 backdrop-blur-md shadow-xl text-xs font-sans text-[var(--docs-heading-fg)]',
        !snapshot.placeBelow && '-translate-y-full'
      )}
    >
      <button
        type="button"
        onClick={handleListen}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold hover:bg-accent/15 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        title="Read aloud from this paragraph (Kokoro AI)"
      >
        <HiSpeakerWave
          aria-hidden="true"
          className="w-3.5 h-3.5 text-accent-text"
        />
        <span>Listen</span>
      </button>

      <div className="h-3.5 w-px bg-[var(--docs-border)]" />

      <button
        type="button"
        onClick={handleCopyQuote}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold hover:bg-accent/15 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        title="Copy as cited Markdown blockquote with section link"
      >
        {copiedQuote ? (
          <>
            <HiCheck
              aria-hidden="true"
              className="w-3.5 h-3.5 text-emerald-500"
            />
            <span className="text-emerald-500">Copied</span>
          </>
        ) : (
          <>
            <HiClipboardDocument
              aria-hidden="true"
              className="w-3.5 h-3.5 text-accent-text"
            />
            <span>Quote</span>
          </>
        )}
      </button>

      <div className="h-3.5 w-px bg-[var(--docs-border)]" />

      <button
        type="button"
        onClick={handleSearch}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold hover:bg-accent/15 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        title="Search selected phrase across all vaults"
      >
        <HiMagnifyingGlass
          aria-hidden="true"
          className="w-3.5 h-3.5 text-accent-text"
        />
        <span>Search</span>
      </button>
    </div>
  );
}
