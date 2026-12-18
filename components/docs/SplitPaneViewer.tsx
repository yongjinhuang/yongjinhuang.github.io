'use client';

import {
  memo,
  useState,
  useCallback,
  useRef,
  useEffect,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from 'react';
import { cn } from '@/lib/utils';
import type { FolderGlossary, InterviewFileMeta } from '@/types';
import type { ScrollProgressStore } from '@/lib/docs';
import { usePaneScrollProgress } from '@/lib/docs/hooks/useDocScrollProgress';
import { DocRenderer } from './doc-shell/DocRenderer';
import type { ReaderAppearancePrefs } from './ReaderAppearancePicker';
import { HiXMark, HiArrowsRightLeft, HiBookOpen } from 'react-icons/hi2';

export interface SplitPaneViewerProps {
  readonly mainFile: InterviewFileMeta;
  readonly mainContent?: string;
  readonly mainLoading?: boolean;
  readonly mainError?: string | null;
  readonly onRetryMain?: () => void;
  readonly mainCategoryLabel?: string;
  readonly mainPrevFile?: InterviewFileMeta | null;
  readonly mainNextFile?: InterviewFileMeta | null;
  readonly mainFolderGlossary?: FolderGlossary | null;
  readonly mainGlossaryMeta?: InterviewFileMeta | null;
  readonly onOpenMainGlossary?: () => void;
  readonly splitFile: InterviewFileMeta;
  readonly splitContent?: string;
  readonly splitLoading?: boolean;
  readonly splitError?: string | null;
  readonly onRetrySplit?: () => void;
  readonly splitCategoryLabel?: string;
  readonly splitPrevFile?: InterviewFileMeta | null;
  readonly splitNextFile?: InterviewFileMeta | null;
  readonly splitFolderGlossary?: FolderGlossary | null;
  readonly splitGlossaryMeta?: InterviewFileMeta | null;
  readonly onOpenSplitGlossary?: () => void;
  readonly activeHash?: string;
  readonly hashTrigger?: number;
  readonly files?: readonly InterviewFileMeta[];
  readonly activePane: 'left' | 'right';
  readonly onActivePaneChange: (pane: 'left' | 'right') => void;
  readonly onActiveScrollElChange?: (el: HTMLElement | null) => void;
  readonly scrollProgressStore: ScrollProgressStore;
  readonly isScrollProgressReady: boolean;
  readonly onScrollRestored?: () => void;
  readonly onMainFileSelect: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
  readonly onSplitFileSelect: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
  readonly onNavigateHash?: (hash: string) => void;
  readonly onSwapPanes: () => void;
  readonly onCloseSplit: () => void;
  readonly codeTheme?: string;
  readonly codeWrap?: boolean;
  readonly appearance?: ReaderAppearancePrefs;
  readonly audioOpen?: boolean;
  readonly categoryLabelMap?: ReadonlyMap<string, string>;
  readonly vaultName?: string;
  readonly vaultLabel?: string;
  readonly knownVaults?: readonly string[];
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
  readonly file: InterviewFileMeta;
  readonly content?: string;
  readonly isLoading?: boolean;
  readonly loadError?: string | null;
  readonly onRetryLoad?: () => void;
  readonly categoryLabel?: string;
  readonly prevFile?: InterviewFileMeta | null;
  readonly nextFile?: InterviewFileMeta | null;
  readonly folderGlossary?: FolderGlossary | null;
  readonly glossaryMeta?: InterviewFileMeta | null;
  readonly onOpenGlossary?: () => void;
  readonly isActive: boolean;
  readonly onActivate: () => void;
  readonly onFileSelect: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
  readonly onNavigateHash?: (hash: string) => void;
  readonly onSwapPanes?: () => void;
  readonly onCloseSplit?: () => void;
  readonly activeHash?: string;
  readonly hashTrigger?: number;
  readonly files?: readonly InterviewFileMeta[];
  readonly codeTheme?: string;
  readonly codeWrap?: boolean;
  readonly appearance?: ReaderAppearancePrefs;
  readonly audioOpen?: boolean;
  readonly categoryLabelMap?: ReadonlyMap<string, string>;
  readonly vaultName: string;
  readonly vaultLabel?: string;
  readonly knownVaults?: readonly string[];
}

const SplitPaneColumn = memo(function SplitPaneColumn({
  side,
  paneRef,
  file,
  content,
  isLoading,
  loadError,
  onRetryLoad,
  categoryLabel,
  prevFile,
  nextFile,
  folderGlossary = null,
  glossaryMeta = null,
  onOpenGlossary,
  isActive,
  onActivate,
  onFileSelect,
  onNavigateHash,
  onSwapPanes,
  onCloseSplit,
  activeHash,
  hashTrigger,
  files,
  codeTheme,
  codeWrap,
  appearance,
  audioOpen,
  categoryLabelMap,
  vaultName,
  vaultLabel,
  knownVaults,
}: SplitPaneColumnProps) {
  const glossaryCount =
    folderGlossary?.entries.length ?? glossaryMeta?.wordCount ?? 0;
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
          'h-8 px-3 shrink-0 border-b border-[var(--docs-border)] flex items-center justify-between gap-2 text-xs transition-colors',
          isActive
            ? 'bg-accent/[0.06] text-[var(--docs-heading-fg)]'
            : 'bg-[var(--docs-chrome-bg)] text-[var(--docs-muted-fg)]'
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className={cn(
              'w-2 h-2 rounded-full shrink-0',
              isActive ? 'bg-accent' : 'bg-gray-300 dark:bg-white/20'
            )}
          />
          {categoryLabel && (
            <span className="text-[11px] font-mono text-[var(--docs-muted-fg)] truncate max-w-[110px]">
              {categoryLabel} /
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
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onOpenGlossary();
              }}
              title="Open Cambridge Vocabulary & Idioms for this folder"
              className={cn(
                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold bg-[#1d2a57] text-white border border-[#fec400]/75 hover:border-[#fec400] hover:bg-[#25366e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
                isRight && 'mr-1'
              )}
            >
              <HiBookOpen
                aria-hidden="true"
                className="w-3 h-3 text-[#fec400] shrink-0"
              />
              <span className="hidden sm:inline">Glossary</span>
              <span className="font-mono tabular-nums text-[#fec400]">
                {glossaryCount}
              </span>
            </button>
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
      <div ref={paneRef} className="flex-1 overflow-y-auto scrollbar-thin">
        <DocRenderer
          file={file}
          content={content}
          isLoading={isLoading}
          loadError={loadError}
          onRetryLoad={onRetryLoad}
          activeHash={activeHash}
          hashTrigger={hashTrigger}
          files={files}
          onFileSelect={onFileSelect}
          onNavigateHash={onNavigateHash}
          codeTheme={codeTheme}
          codeWrap={codeWrap}
          appearance={appearance}
          audioOpen={audioOpen}
          categoryLabelMap={categoryLabelMap}
          vaultName={vaultName}
          vaultLabel={vaultLabel}
          categoryLabel={categoryLabel}
          knownVaults={knownVaults}
          prevFile={prevFile}
          nextFile={nextFile}
          folderGlossary={folderGlossary}
          glossaryFileMeta={glossaryMeta}
          onOpenGlossary={onOpenGlossary}
          compactHeader
        />
      </div>
    </div>
  );
});

export const SplitPaneViewer = memo(function SplitPaneViewer({
  mainFile,
  mainContent,
  mainLoading,
  mainError,
  onRetryMain,
  mainCategoryLabel,
  mainPrevFile,
  mainNextFile,
  mainFolderGlossary = null,
  mainGlossaryMeta = null,
  onOpenMainGlossary,
  splitFile,
  splitContent,
  splitLoading,
  splitError,
  onRetrySplit,
  splitCategoryLabel,
  splitPrevFile,
  splitNextFile,
  splitFolderGlossary = null,
  splitGlossaryMeta = null,
  onOpenSplitGlossary,
  activeHash,
  hashTrigger,
  files,
  activePane,
  onActivePaneChange,
  onActiveScrollElChange,
  scrollProgressStore,
  isScrollProgressReady,
  onScrollRestored,
  onMainFileSelect,
  onSplitFileSelect,
  onNavigateHash,
  onSwapPanes,
  onCloseSplit,
  codeTheme,
  codeWrap,
  appearance,
  audioOpen,
  categoryLabelMap,
  vaultName,
  vaultLabel,
  knownVaults,
}: SplitPaneViewerProps) {
  const [committedPct, setCommittedPct] = useState(DEFAULT_PCT);
  const leftPctRef = useRef(DEFAULT_PCT);
  const pendingPctRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftPaneEl, setLeftPaneEl] = useState<HTMLDivElement | null>(null);
  const [rightPaneEl, setRightPaneEl] = useState<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const resolvedVaultName = vaultName ?? 'interviews';

  const handleActivateLeft = useCallback(() => {
    onActivePaneChange('left');
  }, [onActivePaneChange]);

  const handleActivateRight = useCallback(() => {
    onActivePaneChange('right');
  }, [onActivePaneChange]);

  usePaneScrollProgress({
    store: scrollProgressStore,
    scrollElement: leftPaneEl,
    docKey: `${resolvedVaultName}:${mainFile.slug}`,
    isReady: isScrollProgressReady,
    isContentReady: mainContent !== undefined && !mainLoading,
    hasHash: activePane === 'left' && Boolean(activeHash),
    onRestored: activePane === 'left' ? onScrollRestored : undefined,
    onUserScroll: activePane === 'left' ? undefined : handleActivateLeft,
  });

  usePaneScrollProgress({
    store: scrollProgressStore,
    scrollElement: rightPaneEl,
    docKey: `${resolvedVaultName}:${splitFile.slug}`,
    isReady: isScrollProgressReady,
    isContentReady: splitContent !== undefined && !splitLoading,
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

  // Cleanup any in-flight drag styles/rAF if unmounted mid-resize
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (draggingRef.current) {
        draggingRef.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };
  }, []);

  const applyPctImmediate = useCallback((pct: number) => {
    const clamped = clampPct(pct);
    leftPctRef.current = clamped;
    pendingPctRef.current = null;
    containerRef.current?.style.setProperty('--split-left-pct', `${clamped}%`);
    setCommittedPct(clamped);
  }, []);

  const handleDividerPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      draggingRef.current = true;
      activePointerIdRef.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      containerRef.current?.setAttribute('data-resizing', 'true');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    },
    []
  );

  const handleDividerPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current || !containerRef.current) return;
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
          containerRef.current?.style.setProperty(
            '--split-left-pct',
            `${next}%`
          );
        });
      }
    },
    []
  );

  const finishDividerDrag = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      draggingRef.current = false;

      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (pendingPctRef.current !== null) {
        leftPctRef.current = pendingPctRef.current;
        pendingPctRef.current = null;
        containerRef.current?.style.setProperty(
          '--split-left-pct',
          `${leftPctRef.current}%`
        );
      }

      const pointerId = activePointerIdRef.current;
      activePointerIdRef.current = null;
      if (pointerId !== null && e.currentTarget.hasPointerCapture(pointerId)) {
        e.currentTarget.releasePointerCapture(pointerId);
      }

      containerRef.current?.removeAttribute('data-resizing');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      setCommittedPct(leftPctRef.current);
    },
    []
  );

  const containerStyle = {
    '--split-left-pct': `${committedPct}%`,
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      style={containerStyle}
      className="flex h-full w-full"
    >
      <SplitPaneColumn
        side="left"
        paneRef={setLeftPaneEl}
        file={mainFile}
        content={mainContent}
        isLoading={mainLoading}
        loadError={mainError}
        onRetryLoad={onRetryMain}
        categoryLabel={mainCategoryLabel}
        prevFile={mainPrevFile}
        nextFile={mainNextFile}
        folderGlossary={mainFolderGlossary}
        glossaryMeta={mainGlossaryMeta}
        onOpenGlossary={onOpenMainGlossary}
        isActive={activePane === 'left'}
        onActivate={handleActivateLeft}
        onFileSelect={onMainFileSelect}
        onNavigateHash={onNavigateHash}
        activeHash={activeHash}
        hashTrigger={hashTrigger}
        files={files}
        codeTheme={codeTheme}
        codeWrap={codeWrap}
        appearance={appearance}
        audioOpen={audioOpen}
        categoryLabelMap={categoryLabelMap}
        vaultName={resolvedVaultName}
        vaultLabel={vaultLabel}
        knownVaults={knownVaults}
      />

      {/* Divider */}
      <div
        onPointerDown={handleDividerPointerDown}
        onPointerMove={handleDividerPointerMove}
        onPointerUp={finishDividerDrag}
        onPointerCancel={finishDividerDrag}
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
          'relative w-1.5 shrink-0 touch-none cursor-col-resize flex flex-col items-center justify-center',
          'after:absolute after:inset-y-0 after:-inset-x-2.5 after:content-[""]',
          'bg-gray-200/80 dark:bg-white/10 hover:bg-accent/40 focus-visible:outline-none focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-accent transition-colors'
        )}
      >
        <div
          aria-hidden="true"
          className="w-0.5 h-8 bg-gray-400 dark:bg-gray-500 rounded-full"
        />
      </div>

      <SplitPaneColumn
        side="right"
        paneRef={setRightPaneEl}
        file={splitFile}
        content={splitContent}
        isLoading={splitLoading}
        loadError={splitError}
        onRetryLoad={onRetrySplit}
        categoryLabel={splitCategoryLabel}
        prevFile={splitPrevFile}
        nextFile={splitNextFile}
        folderGlossary={splitFolderGlossary}
        glossaryMeta={splitGlossaryMeta}
        onOpenGlossary={onOpenSplitGlossary}
        isActive={activePane === 'right'}
        onActivate={handleActivateRight}
        onFileSelect={onSplitFileSelect}
        onNavigateHash={onNavigateHash}
        onSwapPanes={onSwapPanes}
        onCloseSplit={onCloseSplit}
        activeHash={activeHash}
        hashTrigger={hashTrigger}
        files={files}
        codeTheme={codeTheme}
        codeWrap={codeWrap}
        appearance={appearance}
        audioOpen={audioOpen}
        categoryLabelMap={categoryLabelMap}
        vaultName={resolvedVaultName}
        vaultLabel={vaultLabel}
        knownVaults={knownVaults}
      />
    </div>
  );
});
