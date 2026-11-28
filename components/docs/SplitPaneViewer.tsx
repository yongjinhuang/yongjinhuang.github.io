'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import type { InterviewFileMeta } from '@/types';
import { MarkdownContent } from './MarkdownContent';
import { HtmlVaultDocument } from './HtmlSandboxPreview';
import type { ReaderAppearancePrefs } from './ReaderAppearancePicker';
import { HiXMark, HiArrowsRightLeft } from 'react-icons/hi2';

interface SplitPaneViewerProps {
  readonly mainFile: InterviewFileMeta;
  readonly mainContent?: string;
  readonly mainLoading?: boolean;
  readonly mainError?: string | null;
  readonly onRetryMain?: () => void;
  readonly mainCategoryLabel?: string;
  readonly mainPrevFile?: InterviewFileMeta | null;
  readonly mainNextFile?: InterviewFileMeta | null;
  readonly splitFile: InterviewFileMeta;
  readonly splitContent?: string;
  readonly splitLoading?: boolean;
  readonly splitError?: string | null;
  readonly onRetrySplit?: () => void;
  readonly splitCategoryLabel?: string;
  readonly splitPrevFile?: InterviewFileMeta | null;
  readonly splitNextFile?: InterviewFileMeta | null;
  readonly activePane: 'left' | 'right';
  readonly onActivePaneChange: (pane: 'left' | 'right') => void;
  readonly onActiveScrollElChange?: (el: HTMLElement | null) => void;
  readonly onMainFileSelect: (
    slug: string,
    options?: { vault?: string; hash?: string }
  ) => void;
  readonly onSplitFileSelect: (
    slug: string,
    options?: { vault?: string; hash?: string }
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

export function SplitPaneViewer({
  mainFile,
  mainContent,
  mainLoading,
  mainError,
  onRetryMain,
  mainCategoryLabel,
  mainPrevFile,
  mainNextFile,
  splitFile,
  splitContent,
  splitLoading,
  splitError,
  onRetrySplit,
  splitCategoryLabel,
  splitPrevFile,
  splitNextFile,
  activePane,
  onActivePaneChange,
  onActiveScrollElChange,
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
  const [leftPct, setLeftPct] = useState(DEFAULT_PCT);
  const containerRef = useRef<HTMLDivElement>(null);
  const leftPaneRef = useRef<HTMLDivElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(() => {
    leftPaneRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [mainFile.slug]);

  useEffect(() => {
    rightPaneRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [splitFile.slug]);

  useEffect(() => {
    const activeEl =
      activePane === 'right' ? rightPaneRef.current : leftPaneRef.current;
    onActiveScrollElChange?.(activeEl);
    return () => {
      onActiveScrollElChange?.(null);
    };
  }, [activePane, onActiveScrollElChange, mainFile.slug, splitFile.slug]);

  const handlePointerDown = useCallback(() => {
    dragging.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftPct(Math.max(MIN_PANE_PCT, Math.min(MAX_PANE_PCT, pct)));
    };

    const stopDragging = () => {
      if (!dragging.current) return;
      dragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopDragging);
    window.addEventListener('pointercancel', stopDragging);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopDragging);
      window.removeEventListener('pointercancel', stopDragging);
    };
  }, []);

  return (
    <div ref={containerRef} className="flex h-full w-full">
      {/* Left pane */}
      <div
        className="h-full flex flex-col min-w-0"
        style={{ width: `${leftPct}%` }}
        onPointerDown={() => onActivePaneChange('left')}
      >
        <div
          className={cn(
            'h-8 px-3 shrink-0 border-b border-[var(--docs-border)] flex items-center justify-between gap-2 text-xs transition-colors',
            activePane === 'left'
              ? 'bg-accent/[0.06] text-[var(--docs-heading-fg)]'
              : 'bg-[var(--docs-chrome-bg)] text-[var(--docs-muted-fg)]'
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className={cn(
                'w-2 h-2 rounded-full shrink-0',
                activePane === 'left'
                  ? 'bg-accent'
                  : 'bg-gray-300 dark:bg-white/20'
              )}
            />
            {mainCategoryLabel && (
              <span className="text-[11px] font-mono text-[var(--docs-muted-fg)] truncate max-w-[110px]">
                {mainCategoryLabel} /
              </span>
            )}
            <span className="font-semibold truncate" title={mainFile.title}>
              {mainFile.title}
            </span>
          </div>
          {mainFile.readingMinutes > 0 && (
            <span className="text-[10.5px] font-mono tabular-nums text-[var(--docs-muted-fg)] shrink-0">
              {mainFile.readingMinutes}m
            </span>
          )}
        </div>
        <div
          ref={leftPaneRef}
          onScroll={() => onActivePaneChange('left')}
          className="flex-1 overflow-y-auto scrollbar-thin"
        >
          {mainFile.kind === 'html' ? (
            <HtmlVaultDocument
              file={mainFile}
              content={mainContent}
              isLoading={mainLoading}
              loadError={mainError}
              onRetryLoad={onRetryMain}
              onFileSelect={onMainFileSelect}
              audioOpen={audioOpen}
              categoryLabelMap={categoryLabelMap}
              vaultName={vaultName ?? 'interviews'}
              vaultLabel={vaultLabel}
              categoryLabel={mainCategoryLabel}
              knownVaults={knownVaults}
              prevFile={mainPrevFile}
              nextFile={mainNextFile}
              compactHeader
            />
          ) : (
            <MarkdownContent
              file={mainFile}
              content={mainContent}
              isLoading={mainLoading}
              loadError={mainError}
              onRetryLoad={onRetryMain}
              onFileSelect={onMainFileSelect}
              onNavigateHash={onNavigateHash}
              codeTheme={codeTheme}
              codeWrap={codeWrap}
              appearance={appearance}
              audioOpen={audioOpen}
              categoryLabelMap={categoryLabelMap}
              vaultName={vaultName}
              vaultLabel={vaultLabel}
              categoryLabel={mainCategoryLabel}
              knownVaults={knownVaults}
              prevFile={mainPrevFile}
              nextFile={mainNextFile}
              compactHeader
            />
          )}
        </div>
      </div>

      {/* Divider */}
      <div
        onPointerDown={handlePointerDown}
        onDoubleClick={() => setLeftPct(DEFAULT_PCT)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            setLeftPct((p) => Math.max(MIN_PANE_PCT, p - 5));
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            setLeftPct((p) => Math.min(MAX_PANE_PCT, p + 5));
          } else if (e.key === 'Home') {
            e.preventDefault();
            setLeftPct(MIN_PANE_PCT);
          } else if (e.key === 'End') {
            e.preventDefault();
            setLeftPct(MAX_PANE_PCT);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            setLeftPct(DEFAULT_PCT);
          }
        }}
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-valuemin={MIN_PANE_PCT}
        aria-valuemax={MAX_PANE_PCT}
        aria-valuenow={Math.round(leftPct)}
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

      {/* Right pane */}
      <div
        className="h-full flex flex-col min-w-0"
        style={{ width: `${100 - leftPct}%` }}
        onPointerDown={() => onActivePaneChange('right')}
      >
        <div
          className={cn(
            'h-8 px-3 shrink-0 border-b border-[var(--docs-border)] flex items-center justify-between gap-2 text-xs transition-colors',
            activePane === 'right'
              ? 'bg-accent/[0.06] text-[var(--docs-heading-fg)]'
              : 'bg-[var(--docs-chrome-bg)] text-[var(--docs-muted-fg)]'
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className={cn(
                'w-2 h-2 rounded-full shrink-0',
                activePane === 'right'
                  ? 'bg-accent'
                  : 'bg-gray-300 dark:bg-white/20'
              )}
            />
            {splitCategoryLabel && (
              <span className="text-[11px] font-mono text-[var(--docs-muted-fg)] truncate max-w-[110px]">
                {splitCategoryLabel} /
              </span>
            )}
            <span className="font-semibold truncate" title={splitFile.title}>
              {splitFile.title}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {splitFile.readingMinutes > 0 && (
              <span className="text-[10.5px] font-mono tabular-nums text-[var(--docs-muted-fg)] mr-1">
                {splitFile.readingMinutes}m
              </span>
            )}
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
          </div>
        </div>
        <div
          ref={rightPaneRef}
          onScroll={() => onActivePaneChange('right')}
          className="flex-1 overflow-y-auto scrollbar-thin"
        >
          {splitFile.kind === 'html' ? (
            <HtmlVaultDocument
              file={splitFile}
              content={splitContent}
              isLoading={splitLoading}
              loadError={splitError}
              onRetryLoad={onRetrySplit}
              onFileSelect={onSplitFileSelect}
              audioOpen={audioOpen}
              categoryLabelMap={categoryLabelMap}
              vaultName={vaultName ?? 'interviews'}
              vaultLabel={vaultLabel}
              categoryLabel={splitCategoryLabel}
              knownVaults={knownVaults}
              prevFile={splitPrevFile}
              nextFile={splitNextFile}
              compactHeader
            />
          ) : (
            <MarkdownContent
              file={splitFile}
              content={splitContent}
              isLoading={splitLoading}
              loadError={splitError}
              onRetryLoad={onRetrySplit}
              onFileSelect={onSplitFileSelect}
              onNavigateHash={onNavigateHash}
              codeTheme={codeTheme}
              codeWrap={codeWrap}
              appearance={appearance}
              audioOpen={audioOpen}
              categoryLabelMap={categoryLabelMap}
              vaultName={vaultName}
              vaultLabel={vaultLabel}
              categoryLabel={splitCategoryLabel}
              knownVaults={knownVaults}
              prevFile={splitPrevFile}
              nextFile={splitNextFile}
              compactHeader
            />
          )}
        </div>
      </div>
    </div>
  );
}
