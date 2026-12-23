'use client';

import {
  memo,
  useState,
  useCallback,
  useRef,
  useEffect,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from 'react';
import { cn } from '@/lib/utils';
import type { ScrollProgressStore } from '@/lib/docs';
import { DEFAULT_VAULT } from '@/lib/docs/vault-registry';
import { usePaneScrollProgress } from '@/lib/docs/hooks/useDocScrollProgress';
import {
  DocRenderer,
  GlossaryPillButton,
  type DocPaneData,
  type DocReaderContext,
} from './doc-shell';
import { HiXMark, HiArrowsRightLeft } from 'react-icons/hi2';

export interface SplitPaneViewerProps {
  readonly mainPane: DocPaneData;
  readonly splitPane: DocPaneData;
  readonly readerContext: DocReaderContext;
  readonly activeHash?: string;
  readonly hashTrigger?: number;
  readonly activePane: 'left' | 'right';
  readonly onActivePaneChange: (pane: 'left' | 'right') => void;
  readonly onActiveScrollElChange?: (el: HTMLElement | null) => void;
  readonly scrollProgressStore: ScrollProgressStore;
  readonly isScrollProgressReady: boolean;
  readonly onScrollRestored?: () => void;
  readonly onSwapPanes: () => void;
  readonly onCloseSplit: () => void;
}

const MIN_PANE_PCT = 25;
const MAX_PANE_PCT = 75;
const DEFAULT_PCT = 50;

function clampPct(value: number): number {
  return Math.max(MIN_PANE_PCT, Math.min(MAX_PANE_PCT, value));
}

interface SplitPaneColumnProps {
  readonly side: 'left' | 'right';
  readonly paneRef: Ref<HTMLDivElement>;
  readonly pane: DocPaneData;
  readonly readerContext: DocReaderContext;
  readonly isActive: boolean;
  readonly onActivate: () => void;
  readonly onSwapPanes?: () => void;
  readonly onCloseSplit?: () => void;
  readonly activeHash?: string;
  readonly hashTrigger?: number;
}

const SplitPaneColumn = memo(function SplitPaneColumn({
  side,
  paneRef,
  pane,
  readerContext,
  isActive,
  onActivate,
  onSwapPanes,
  onCloseSplit,
  activeHash,
  hashTrigger,
}: SplitPaneColumnProps) {
  const {
    file,
    categoryLabel,
    folderGlossary = null,
    glossaryFileMeta = null,
    onOpenGlossary,
  } = pane;
  const glossaryCount =
    folderGlossary?.entries.length ?? glossaryFileMeta?.wordCount ?? 0;
  const isRight = side === 'right';

  return (
    <div
      className={cn(
        'h-full flex flex-col min-w-0',
        isRight ? 'flex-1' : 'shrink-0'
      )}
      style={isRight ? undefined : { width: 'var(--split-left-pct, 50%)' }}
      onPointerDown={onActivate}
    >
      <div
        className={cn(
          'relative h-8 px-3 shrink-0 border-b border-[var(--docs-border)] flex items-center justify-between gap-2 text-xs transition-colors',
          isActive
            ? 'bg-[var(--docs-canvas-bg)] text-[var(--docs-heading-fg)]'
            : 'bg-[var(--docs-chrome-bg)] text-[var(--docs-muted-fg)]'
        )}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-[2px] bg-accent"
          />
        )}
        <div className="flex items-center gap-1.5 min-w-0">
          {categoryLabel && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-sans text-[var(--docs-muted-fg)] min-w-0">
              <span className="truncate max-w-[110px]">{categoryLabel}</span>
              <span
                aria-hidden="true"
                className="text-[var(--docs-muted-fg)]/45 select-none"
              >
                /
              </span>
            </span>
          )}
          <span className="font-semibold truncate" title={file.title}>
            {file.title}
          </span>
        </div>
        <div
          className={cn(
            'flex items-center shrink-0',
            isRight ? 'gap-1' : 'gap-1.5'
          )}
        >
          {file.kind !== 'glossary' && glossaryCount > 0 && onOpenGlossary && (
            <span
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex"
            >
              <GlossaryPillButton
                termCount={glossaryCount}
                onClick={onOpenGlossary}
                className={cn('px-2 py-0.5 text-[10px]', isRight && 'mr-1')}
              />
            </span>
          )}
          {file.kind === 'glossary' ? (
            <span
              className={cn(
                'text-[10.5px] font-mono tabular-nums text-[var(--docs-muted-fg)]',
                isRight && 'mr-1'
              )}
            >
              {file.wordCount} terms
            </span>
          ) : file.readingMinutes > 0 ? (
            <span
              className={cn(
                'text-[10.5px] font-mono tabular-nums text-[var(--docs-muted-fg)]',
                isRight && 'mr-1'
              )}
            >
              {file.readingMinutes}m
            </span>
          ) : null}
          {isRight && onSwapPanes && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSwapPanes();
              }}
              className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
              title="Swap left and right panes"
              aria-label="Swap left and right panes"
            >
              <HiArrowsRightLeft aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
          )}
          {isRight && onCloseSplit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCloseSplit();
              }}
              className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-500/20 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
              title="Close split view"
              aria-label="Close split view"
            >
              <HiXMark aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      <div
        ref={paneRef}
        className="flex-1 overflow-y-auto overscroll-contain scroll-pt-6 scrollbar-thin"
      >
        <DocRenderer
          pane={pane}
          readerContext={readerContext}
          activeHash={activeHash}
          hashTrigger={hashTrigger}
          compactHeader
        />
      </div>
    </div>
  );
});

export const SplitPaneViewer = memo(function SplitPaneViewer({
  mainPane,
  splitPane,
  readerContext,
  activeHash,
  hashTrigger,
  activePane,
  onActivePaneChange,
  onActiveScrollElChange,
  scrollProgressStore,
  isScrollProgressReady,
  onScrollRestored,
  onSwapPanes,
  onCloseSplit,
}: SplitPaneViewerProps) {
  const [committedPct, setCommittedPct] = useState(DEFAULT_PCT);
  const leftPctRef = useRef(DEFAULT_PCT);
  const preDragPctRef = useRef(DEFAULT_PCT);
  const pendingPctRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const targetElRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftPaneEl, setLeftPaneEl] = useState<HTMLDivElement | null>(null);
  const [rightPaneEl, setRightPaneEl] = useState<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const resolvedVaultName = readerContext.vaultName || DEFAULT_VAULT;

  const handleActivateLeft = useCallback(() => {
    onActivePaneChange('left');
  }, [onActivePaneChange]);

  const handleActivateRight = useCallback(() => {
    onActivePaneChange('right');
  }, [onActivePaneChange]);

  usePaneScrollProgress({
    store: scrollProgressStore,
    scrollElement: leftPaneEl,
    docKey: `${resolvedVaultName}:${mainPane.file.slug}`,
    isReady: isScrollProgressReady,
    isContentReady: mainPane.content !== undefined && !mainPane.isLoading,
    hasHash: activePane === 'left' && Boolean(activeHash),
    onRestored: activePane === 'left' ? onScrollRestored : undefined,
    onUserScroll: activePane === 'left' ? undefined : handleActivateLeft,
  });

  usePaneScrollProgress({
    store: scrollProgressStore,
    scrollElement: rightPaneEl,
    docKey: `${resolvedVaultName}:${splitPane.file.slug}`,
    isReady: isScrollProgressReady,
    isContentReady: splitPane.content !== undefined && !splitPane.isLoading,
    hasHash: activePane === 'right' && Boolean(activeHash),
    onRestored: activePane === 'right' ? onScrollRestored : undefined,
    onUserScroll: activePane === 'right' ? undefined : handleActivateRight,
  });

  useEffect(() => {
    const activeEl = activePane === 'right' ? rightPaneEl : leftPaneEl;
    onActiveScrollElChange?.(activeEl);
    return () => {
      onActiveScrollElChange?.(null);
    };
  }, [activePane, leftPaneEl, rightPaneEl, onActiveScrollElChange]);

  const applySplitCssVar = useCallback((pct: number) => {
    containerRef.current?.style.setProperty('--split-left-pct', `${pct}%`);
  }, []);

  // Sync CSS var imperatively when not dragging so re-renders never snap the divider mid-drag
  useEffect(() => {
    if (draggingRef.current) return;
    applySplitCssVar(committedPct);
  }, [committedPct, applySplitCssVar]);

  const cleanupDragChrome = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    const targetEl = targetElRef.current;
    const pointerId = activePointerIdRef.current;
    draggingRef.current = false;
    activePointerIdRef.current = null;
    targetElRef.current = null;
    pendingPctRef.current = null;
    if (
      targetEl &&
      pointerId !== null &&
      targetEl.hasPointerCapture?.(pointerId)
    ) {
      try {
        targetEl.releasePointerCapture(pointerId);
      } catch {
        // Ignore if element unmounted or pointer already released
      }
    }
    containerRef.current?.removeAttribute('data-resizing');
    if (typeof document !== 'undefined') {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
  }, []);

  const abortDrag = useCallback(() => {
    if (!draggingRef.current) return;
    const restorePct = preDragPctRef.current;
    cleanupDragChrome();
    leftPctRef.current = restorePct;
    applySplitCssVar(restorePct);
  }, [cleanupDragChrome, applySplitCssVar]);

  // Abort cleanly on window blur, Escape, or unmount
  useEffect(() => {
    const handleBlur = () => abortDrag();
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && draggingRef.current) {
        e.preventDefault();
        abortDrag();
      }
    };
    window.addEventListener('blur', handleBlur);
    window.addEventListener('keydown', handleEscape, true);
    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('keydown', handleEscape, true);
      abortDrag();
    };
  }, [abortDrag]);

  const applyPctImmediate = useCallback(
    (pct: number) => {
      const clamped = clampPct(pct);
      leftPctRef.current = clamped;
      pendingPctRef.current = null;
      applySplitCssVar(clamped);
      setCommittedPct(clamped);
    },
    [applySplitCssVar]
  );

  const handleDividerPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if ((e.pointerType === 'mouse' && e.button !== 0) || !e.isPrimary) return;
      e.preventDefault();
      draggingRef.current = true;
      preDragPctRef.current = leftPctRef.current;
      activePointerIdRef.current = e.pointerId;
      targetElRef.current = e.currentTarget;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic pointers
      }
      containerRef.current?.setAttribute('data-resizing', 'true');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    },
    []
  );

  const handleDividerPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (
        !draggingRef.current ||
        e.pointerId !== activePointerIdRef.current ||
        !containerRef.current
      ) {
        return;
      }
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = clampPct(((e.clientX - rect.left) / rect.width) * 100);
      pendingPctRef.current = pct;

      if (rafIdRef.current === null) {
        rafIdRef.current = window.requestAnimationFrame(() => {
          rafIdRef.current = null;
          const next = pendingPctRef.current;
          if (next === null) return;
          leftPctRef.current = next;
          applySplitCssVar(next);
        });
      }
    },
    [applySplitCssVar]
  );

  const finishDividerDrag = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current || e.pointerId !== activePointerIdRef.current) {
        return;
      }
      const finalPct = pendingPctRef.current ?? leftPctRef.current;
      cleanupDragChrome();
      leftPctRef.current = finalPct;
      applySplitCssVar(finalPct);
      setCommittedPct(finalPct);
    },
    [cleanupDragChrome, applySplitCssVar]
  );

  const cancelDividerDrag = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current || e.pointerId !== activePointerIdRef.current) {
        return;
      }
      abortDrag();
    },
    [abortDrag]
  );

  return (
    <div ref={containerRef} className="group/split flex h-full w-full">
      <SplitPaneColumn
        side="left"
        paneRef={setLeftPaneEl}
        pane={mainPane}
        readerContext={readerContext}
        isActive={activePane === 'left'}
        onActivate={handleActivateLeft}
        activeHash={activeHash}
        hashTrigger={hashTrigger}
      />

      {/* Divider */}
      <div
        onPointerDown={handleDividerPointerDown}
        onPointerMove={handleDividerPointerMove}
        onPointerUp={finishDividerDrag}
        onPointerCancel={cancelDividerDrag}
        onLostPointerCapture={finishDividerDrag}
        onDoubleClick={() => applyPctImmediate(DEFAULT_PCT)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            applyPctImmediate(leftPctRef.current - 5);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            applyPctImmediate(leftPctRef.current + 5);
          } else if (e.key === 'Home') {
            e.preventDefault();
            applyPctImmediate(MIN_PANE_PCT);
          } else if (e.key === 'End') {
            e.preventDefault();
            applyPctImmediate(MAX_PANE_PCT);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            applyPctImmediate(DEFAULT_PCT);
          }
        }}
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-valuemin={MIN_PANE_PCT}
        aria-valuemax={MAX_PANE_PCT}
        aria-valuenow={Math.round(committedPct)}
        aria-label="Resize split panes (use Left/Right arrow keys or double-click to reset)"
        title="Drag or use Left/Right arrow keys to resize (double-click to reset)"
        className={cn(
          'group/divider relative w-px shrink-0 touch-none cursor-col-resize bg-[var(--docs-border)] focus-visible:outline-none',
          'after:absolute after:inset-y-0 after:-inset-x-2 after:content-[""]'
        )}
      >
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] rounded-full transition-[opacity,background-color] duration-150',
            'opacity-0 bg-accent/70 group-hover/divider:opacity-100 group-focus-visible/divider:opacity-100 group-focus-visible/divider:bg-accent group-data-[resizing=true]/split:opacity-100 group-data-[resizing=true]/split:bg-accent'
          )}
        />
      </div>

      <SplitPaneColumn
        side="right"
        paneRef={setRightPaneEl}
        pane={splitPane}
        readerContext={readerContext}
        isActive={activePane === 'right'}
        onActivate={handleActivateRight}
        onSwapPanes={onSwapPanes}
        onCloseSplit={onCloseSplit}
        activeHash={activeHash}
        hashTrigger={hashTrigger}
      />
    </div>
  );
});
