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
  readonly nearestHeadingId: string;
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
  const toolbarRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const measureSelection = useCallback(() => {
    if (!scrollElement || typeof window === 'undefined') {
      setSnapshot(null);
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setSnapshot(null);
      return;
    }

    const rawText = sel.toString();
    const cleaned = rawText.replace(/\s+/g, ' ').trim();
    if (cleaned.length < 2 || cleaned.length > 1600) {
      setSnapshot(null);
      return;
    }

    const range = sel.getRangeAt(0);
    const ancestor = range.commonAncestorContainer;
    const ancestorEl =
      ancestor instanceof HTMLElement ? ancestor : ancestor.parentElement;

    if (!ancestorEl || !scrollElement.contains(ancestorEl)) {
      setSnapshot(null);
      return;
    }

    if (ancestorEl.closest('[data-docs-ui="true"], button, input, select')) {
      setSnapshot(null);
      return;
    }

    const article = ancestorEl.closest('article');
    if (!article) {
      setSnapshot(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setSnapshot(null);
      return;
    }

    // Hide if selection scrolled out of visible pane bounds
    const containerRect = scrollElement.getBoundingClientRect();
    if (rect.bottom < containerRect.top || rect.top > containerRect.bottom) {
      setSnapshot(null);
      return;
    }

    const isCoarsePointer =
      window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const placeBelow = isCoarsePointer || rect.top < 76;
    const halfWidth = 132;
    const x = Math.max(
      halfWidth + 8,
      Math.min(window.innerWidth - halfWidth - 8, rect.left + rect.width / 2)
    );
    const y = placeBelow
      ? Math.min(window.innerHeight - 54, rect.bottom + 10)
      : Math.max(12, rect.top - 10);

    setSnapshot({
      text: rawText.trim(),
      startLine: findNearestSourceLine(range.startContainer),
      nearestHeadingId: findNearestHeadingId(article, range.startContainer),
      x,
      y,
      placeBelow,
    });
  }, [scrollElement]);

  useEffect(() => {
    if (!scrollElement) {
      setSnapshot(null);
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
        if (!copiedQuote) setSnapshot(null);
        return;
      }
      scheduleMeasure();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSnapshot(null);
      }
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    scrollElement.addEventListener('pointerup', scheduleMeasure);
    scrollElement.addEventListener('scroll', scheduleMeasure, {
      passive: true,
    });
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      document.removeEventListener('selectionchange', handleSelectionChange);
      scrollElement.removeEventListener('pointerup', scheduleMeasure);
      scrollElement.removeEventListener('scroll', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [scrollElement, measureSelection, copiedQuote]);

  if (!snapshot) return null;

  const handleListen = () => {
    const payload = {
      startLine: snapshot.startLine,
      text: snapshot.text,
    };
    window.getSelection()?.removeAllRanges();
    setSnapshot(null);
    onListenFromHere(payload);
  };

  const handleCopyQuote = async () => {
    const quotedLines = snapshot.text
      .split('\n')
      .map((line) => `> ${line}`)
      .join('\n');
    const hashSuffix = snapshot.nearestHeadingId
      ? `#${encodeURIComponent(snapshot.nearestHeadingId)}`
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
      setCopiedQuote(true);
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedQuote(false);
        window.getSelection()?.removeAllRanges();
        setSnapshot(null);
        copyTimerRef.current = null;
      }, 950);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSearch = () => {
    const query = snapshot.text.replace(/\s+/g, ' ').trim().slice(0, 80);
    window.getSelection()?.removeAllRanges();
    setSnapshot(null);
    onSearchSelection(query);
  };

  return (
    <div
      ref={toolbarRef}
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
