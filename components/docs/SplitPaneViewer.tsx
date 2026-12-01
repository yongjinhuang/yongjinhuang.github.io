'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import type { FolderGlossary, InterviewFileMeta } from '@/types';
import { MarkdownContent } from './MarkdownContent';
import { HtmlVaultDocument } from './HtmlSandboxPreview';
import { GlossaryVaultDocument } from './GlossaryVaultDocument';
import type { ReaderAppearancePrefs } from './ReaderAppearancePicker';
import { HiXMark, HiArrowsRightLeft, HiBookOpen } from 'react-icons/hi2';

interface SplitPaneViewerProps {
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

export function SplitPaneViewer({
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

  const mainGlossaryCount =
    mainFolderGlossary?.entries.length ?? mainGlossaryMeta?.wordCount ?? 0;
  const splitGlossaryCount =
    splitFolderGlossary?.entries.length ?? splitGlossaryMeta?.wordCount ?? 0;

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
          <div className="flex items-center gap-1.5 shrink-0">
            {mainFile.kind !== 'glossary' &&
              mainGlossaryCount > 0 &&
              onOpenMainGlossary && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenMainGlossary();
                  }}
                  title="Open Cambridge Vocabulary & Idioms for this folder"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold bg-[#1d2a57] text-white border border-[#fec400]/75 hover:border-[#fec400] hover:bg-[#25366e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  <HiBookOpen
                    aria-hidden="true"
                    className="w-3 h-3 text-[#fec400] shrink-0"
                  />
                  <span className="hidden sm:inline">Glossary</span>
                  <span className="font-mono tabular-nums text-[#fec400]">
                    {mainGlossaryCount}
                  </span>
                </button>
              )}
            {mainFile.kind === 'glossary' ? (
              <span className="text-[10.5px] font-mono tabular-nums text-[var(--docs-muted-fg)]">
                {mainFile.wordCount} terms
              </span>
            ) : mainFile.readingMinutes > 0 ? (
              <span className="text-[10.5px] font-mono tabular-nums text-[var(--docs-muted-fg)]">
                {mainFile.readingMinutes}m
              </span>
            ) : null}
          </div>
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
          ) : mainFile.kind === 'glossary' ? (
            <GlossaryVaultDocument
              file={mainFile}
              content={mainContent}
              isLoading={mainLoading}
              loadError={mainError}
              onRetryLoad={onRetryMain}
              activeHash={activeHash}
              hashTrigger={hashTrigger}
              audioOpen={audioOpen}
              categoryLabelMap={categoryLabelMap}
              files={files}
              vaultName={vaultName ?? 'interviews'}
              vaultLabel={vaultLabel}
              categoryLabel={mainCategoryLabel}
              prevFile={mainPrevFile}
              nextFile={mainNextFile}
              onFileSelect={onMainFileSelect}
              onNavigateHash={onNavigateHash}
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
              folderGlossary={mainFolderGlossary}
              glossaryFileMeta={mainGlossaryMeta}
              onOpenGlossary={onOpenMainGlossary}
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
            {splitFile.kind !== 'glossary' &&
              splitGlossaryCount > 0 &&
              onOpenSplitGlossary && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenSplitGlossary();
                  }}
                  title="Open Cambridge Vocabulary & Idioms for this folder"
                  className="inline-flex items-center gap-1 px-2 py-0.5 mr-1 rounded-full text-[10px] font-sans font-semibold bg-[#1d2a57] text-white border border-[#fec400]/75 hover:border-[#fec400] hover:bg-[#25366e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  <HiBookOpen
                    aria-hidden="true"
                    className="w-3 h-3 text-[#fec400] shrink-0"
                  />
                  <span className="hidden sm:inline">Glossary</span>
                  <span className="font-mono tabular-nums text-[#fec400]">
                    {splitGlossaryCount}
                  </span>
                </button>
              )}
            {splitFile.kind === 'glossary' ? (
              <span className="text-[10.5px] font-mono tabular-nums text-[var(--docs-muted-fg)] mr-1">
                {splitFile.wordCount} terms
              </span>
            ) : splitFile.readingMinutes > 0 ? (
              <span className="text-[10.5px] font-mono tabular-nums text-[var(--docs-muted-fg)] mr-1">
                {splitFile.readingMinutes}m
              </span>
            ) : null}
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
          ) : splitFile.kind === 'glossary' ? (
            <GlossaryVaultDocument
              file={splitFile}
              content={splitContent}
              isLoading={splitLoading}
              loadError={splitError}
              onRetryLoad={onRetrySplit}
              activeHash={activeHash}
              hashTrigger={hashTrigger}
              audioOpen={audioOpen}
              categoryLabelMap={categoryLabelMap}
              files={files}
              vaultName={vaultName ?? 'interviews'}
              vaultLabel={vaultLabel}
              categoryLabel={splitCategoryLabel}
              prevFile={splitPrevFile}
              nextFile={splitNextFile}
              onFileSelect={onSplitFileSelect}
              onNavigateHash={onNavigateHash}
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
              folderGlossary={splitFolderGlossary}
              glossaryFileMeta={splitGlossaryMeta}
              onOpenGlossary={onOpenSplitGlossary}
              compactHeader
            />
          )}
        </div>
      </div>
    </div>
  );
}
