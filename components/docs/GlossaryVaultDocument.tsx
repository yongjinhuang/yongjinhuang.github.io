'use client';

import {
  memo,
  useState,
  useMemo,
  useEffect,
  useRef,
  useCallback,
  useDeferredValue,
} from 'react';
import {
  HiBookOpen,
  HiMagnifyingGlass,
  HiXMark,
  HiSquares2X2,
  HiTableCells,
  HiSpeakerWave,
  HiPlay,
  HiStop,
  HiArrowUpRight,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import type { FolderGlossary, GlossaryEntry, InterviewFileMeta } from '@/types';
import { parseFolderGlossary, findHeadingBySlug } from '@/lib/docs';
import { getPreferredScrollBehavior } from '@/lib/docs/markdown-utils';
import { CEFR_LEVELS } from '@/lib/docs/glossary-surface.mjs';
import { useGlossaryPronunciation } from '@/lib/docs/hooks/useGlossaryPronunciation';
import {
  CambridgeTermCard,
  formatGlossaryModuleChip,
} from './CambridgeTermCard';
import { DocArticleHeader } from './doc-shell/DocArticleHeader';
import { DocLoadError } from './doc-shell/DocLoadError';
import { DocPrevNextNav } from './doc-shell/DocPrevNextNav';

type GlossaryViewMode = 'cards' | 'table';

interface IndexedGlossaryEntry {
  readonly entry: GlossaryEntry;
  readonly cefrUpper: string;
  readonly haystack: string;
}

export interface GlossaryVaultDocumentProps {
  readonly file: InterviewFileMeta;
  readonly content?: string;
  readonly parsedGlossary?: FolderGlossary | null;
  readonly isLoading?: boolean;
  readonly loadError?: string | null;
  readonly onRetryLoad?: () => void;
  readonly activeHash?: string;
  readonly hashTrigger?: number;
  readonly audioOpen?: boolean;
  readonly vaultName: string;
  readonly vaultLabel?: string;
  readonly categoryLabel?: string;
  readonly categoryLabelMap?: ReadonlyMap<string, string>;
  readonly files?: readonly InterviewFileMeta[];
  readonly prevFile?: InterviewFileMeta | null;
  readonly nextFile?: InterviewFileMeta | null;
  readonly compactHeader?: boolean;
  readonly onFileSelect?: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
  readonly onNavigateHash?: (hash: string) => void;
}

export const GlossaryVaultDocument = memo(function GlossaryVaultDocument({
  file,
  content,
  parsedGlossary,
  isLoading = false,
  loadError = null,
  onRetryLoad,
  activeHash,
  hashTrigger = 0,
  audioOpen = false,
  vaultName,
  vaultLabel,
  categoryLabel,
  categoryLabelMap,
  files = [],
  prevFile,
  nextFile,
  compactHeader = false,
  onFileSelect,
  onNavigateHash,
}: GlossaryVaultDocumentProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);
  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [selectedModule, setSelectedModule] = useState<string>('all');
  const [selectedCefr, setSelectedCefr] = useState<string>('all');
  const [viewMode, setViewMode] = useState<GlossaryViewMode>('cards');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const {
    speakingKey: tableSpeechKey,
    toggleSpeak: toggleTableSpeak,
    stopSpeaking: stopTableSpeaking,
  } = useGlossaryPronunciation<string>();

  const articleRef = useRef<HTMLElement>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHandledHashKeyRef = useRef<string>('');
  const pendingScrollIdRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  // Stop active table pronunciation when switching away from table view
  useEffect(() => {
    if (viewMode !== 'table') {
      stopTableSpeaking();
    }
  }, [viewMode, stopTableSpeaking]);

  // Reset filters and stop active table speech when switching to a different folder's glossary
  useEffect(() => {
    setSearchQuery('');
    setSelectedDomain('all');
    setSelectedModule('all');
    setSelectedCefr('all');
    setHighlightedId(null);
    stopTableSpeaking();
  }, [file.slug, stopTableSpeaking]);

  const glossary = useMemo(
    () =>
      parsedGlossary ??
      (content ? parseFolderGlossary(content, file.category) : null),
    [parsedGlossary, content, file.category]
  );

  const indexedEntries = useMemo<readonly IndexedGlossaryEntry[]>(() => {
    if (!glossary) return [];
    return glossary.entries.map((entry) => ({
      entry,
      cefrUpper: entry.cefr ? entry.cefr.toUpperCase() : '',
      haystack: [
        entry.term,
        ...entry.forms,
        entry.enDef,
        entry.zhDef,
        entry.example,
        entry.docQuote,
        entry.domain,
        entry.pos,
        entry.register ?? '',
        entry.sourceModule,
      ]
        .join('\n')
        .toLowerCase(),
    }));
  }, [glossary]);

  const fileTitleBySlug = useMemo(
    () => new Map(files.map((f) => [f.slug, f.title])),
    [files]
  );

  const domainOptions = useMemo(() => {
    if (!glossary) return [];
    const counts = new Map<string, number>();
    for (const entry of glossary.entries) {
      counts.set(entry.domain, (counts.get(entry.domain) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([domain, count]) => ({
      domain,
      count,
    }));
  }, [glossary]);

  const moduleOptions = useMemo(() => {
    if (!glossary) return [];
    const counts = new Map<string, number>();
    for (const entry of glossary.entries) {
      counts.set(entry.sourceModule, (counts.get(entry.sourceModule) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
      .map(([sourceModule, count]) => {
        const slug = `${file.category}/${sourceModule}`;
        const title = fileTitleBySlug.get(slug);
        return {
          sourceModule,
          label: formatGlossaryModuleChip(sourceModule, title),
          count,
        };
      });
  }, [glossary, file.category, fileTitleBySlug]);

  const cefrOptions = useMemo(() => {
    if (!glossary) return [];
    const counts = new Map<string, number>();
    for (const entry of glossary.entries) {
      if (entry.cefr) {
        const upper = entry.cefr.toUpperCase();
        counts.set(upper, (counts.get(upper) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => {
        const ia = CEFR_LEVELS.indexOf(a as (typeof CEFR_LEVELS)[number]);
        const ib = CEFR_LEVELS.indexOf(b as (typeof CEFR_LEVELS)[number]);
        if (ia >= 0 && ib >= 0) return ia - ib;
        if (ia >= 0) return -1;
        if (ib >= 0) return 1;
        return a.localeCompare(b);
      })
      .map(([cefr, count]) => ({ cefr, count }));
  }, [glossary]);

  const filteredEntries = useMemo(() => {
    if (indexedEntries.length === 0) return [];
    const q = deferredQuery.trim().toLowerCase();

    const result: GlossaryEntry[] = [];
    for (const item of indexedEntries) {
      const { entry } = item;
      if (selectedDomain !== 'all' && entry.domain !== selectedDomain) {
        continue;
      }
      if (selectedModule !== 'all' && entry.sourceModule !== selectedModule) {
        continue;
      }
      if (selectedCefr !== 'all' && item.cefrUpper !== selectedCefr) {
        continue;
      }
      if (q && !item.haystack.includes(q)) {
        continue;
      }
      result.push(entry);
    }
    return result;
  }, [
    indexedEntries,
    deferredQuery,
    selectedDomain,
    selectedModule,
    selectedCefr,
  ]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedDomain !== 'all' ||
    selectedModule !== 'all' ||
    selectedCefr !== 'all';

  const resetAllFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedDomain('all');
    setSelectedModule('all');
    setSelectedCefr('all');
  }, []);

  // Deep-link #term-<id> scroll + highlight (auto-reveals term once per navigation without hijacking later filter edits)
  useEffect(() => {
    if (!glossary || !activeHash || !activeHash.startsWith('term-')) return;
    const targetId = activeHash.slice(5);
    if (!targetId) return;

    const hashKey = `${file.slug}:${activeHash}:${hashTrigger}`;
    const isNewNavigation = lastHandledHashKeyRef.current !== hashKey;
    const isPendingReveal = pendingScrollIdRef.current === targetId;

    if (!isNewNavigation && !isPendingReveal) return;

    const existsInGlossary = glossary.entries.some((e) => e.id === targetId);
    if (!existsInGlossary) {
      lastHandledHashKeyRef.current = hashKey;
      pendingScrollIdRef.current = null;
      return;
    }

    if (isNewNavigation) {
      lastHandledHashKeyRef.current = hashKey;
      setHighlightedId(targetId);
      if (highlightTimerRef.current !== null) {
        clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedId(null);
        highlightTimerRef.current = null;
      }, 3600);

      const visibleNow = filteredEntries.some((e) => e.id === targetId);
      if (!visibleNow) {
        pendingScrollIdRef.current = targetId;
        resetAllFilters();
        return;
      }
    }

    if (!filteredEntries.some((e) => e.id === targetId)) return;
    pendingScrollIdRef.current = null;

    const raf = window.requestAnimationFrame(() => {
      const el = findHeadingBySlug(articleRef.current, `term-${targetId}`);
      if (el) {
        el.scrollIntoView({
          behavior: getPreferredScrollBehavior(),
          block: 'center',
        });
      }
    });

    return () => window.cancelAnimationFrame(raf);
  }, [
    glossary,
    file.slug,
    activeHash,
    hashTrigger,
    filteredEntries,
    resetAllFilters,
  ]);

  const handleTableSpeak = useCallback(
    (entry: GlossaryEntry, target: 'uk' | 'us' | 'sentence') => {
      const key = `${entry.id}:${target}`;
      if (target === 'sentence') {
        toggleTableSpeak(key, entry.example, 'us', false);
      } else {
        toggleTableSpeak(key, entry.term, target, true);
      }
    },
    [toggleTableSpeak]
  );

  const handleNavigateModule = useCallback(
    (moduleSlug: string) => {
      onFileSelect?.(moduleSlug, {
        vault: vaultName,
      });
    },
    [onFileSelect, vaultName]
  );

  const totalTermCount = glossary?.entries.length ?? file.wordCount;

  return (
    <article
      ref={articleRef}
      className={cn(
        '@container px-4 py-5 @sm:px-7 @sm:py-8 @lg:px-10 @lg:py-9 max-w-none font-sans',
        audioOpen
          ? 'pb-[max(9rem,calc(env(safe-area-inset-bottom)+8rem))]'
          : 'pb-[max(3rem,calc(env(safe-area-inset-bottom)+2rem))]'
      )}
    >
      <div className="max-w-6xl mx-auto">
        {!compactHeader && (
          <DocArticleHeader
            vaultLabel={vaultLabel}
            categoryLabel={categoryLabel}
            readingMinutes={file.readingMinutes}
            wordCount={totalTermCount}
            kind="glossary"
          />
        )}

        {loadError ? (
          <DocLoadError
            title="Failed to load folder glossary"
            message={loadError}
            onRetry={onRetryLoad}
          />
        ) : isLoading && !glossary ? (
          <div
            role="status"
            aria-live="polite"
            aria-label="Loading folder glossary"
            className="space-y-4 py-2 animate-pulse"
          >
            <div className="h-28 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-[var(--docs-border)]" />
            <div className="h-11 rounded-xl bg-black/[0.04] dark:bg-white/[0.05]" />
            <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-4">
              <div className="h-56 rounded-xl bg-black/[0.04] dark:bg-white/[0.04] border border-[var(--docs-border)]" />
              <div className="h-56 rounded-xl bg-black/[0.04] dark:bg-white/[0.04] border border-[var(--docs-border)]" />
              <div className="h-56 rounded-xl bg-black/[0.04] dark:bg-white/[0.04] border border-[var(--docs-border)]" />
              <div className="h-56 rounded-xl bg-black/[0.04] dark:bg-white/[0.04] border border-[var(--docs-border)]" />
            </div>
          </div>
        ) : !glossary ? (
          <div className="my-8 p-8 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] text-center">
            <p className="text-sm font-semibold text-[var(--docs-heading-fg)] mb-1 text-balance">
              No glossary entries available
            </p>
            <p className="text-xs text-[var(--docs-muted-fg)] text-pretty">
              This folder does not have valid vocabulary entries yet.
            </p>
          </div>
        ) : (
          <>
            {/* Cambridge Dictionary Banner */}
            <header className="rounded-xl overflow-hidden border border-[var(--docs-border)] border-t-2 border-t-[var(--docs-glossary-gold-rule)] bg-[var(--docs-elevated-bg)] text-[var(--docs-heading-fg)] shadow-2xs mb-5">
              <div className="px-5 py-4 @sm:px-6 @sm:py-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border border-[var(--docs-border)] bg-[var(--docs-chrome-bg)] text-[var(--docs-body-fg)] text-xs font-semibold">
                    <HiBookOpen
                      aria-hidden="true"
                      className="w-3.5 h-3.5 text-[var(--docs-glossary-gold-rule)]"
                    />
                    Cambridge Bilingual Lexicon
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--docs-muted-fg)] tabular-nums">
                    <span>{glossary.entries.length} expressions</span>
                    <span
                      aria-hidden="true"
                      className="text-[var(--docs-glossary-gold-rule)]"
                    >
                      ·
                    </span>
                    <span>{domainOptions.length} domains</span>
                    <span
                      aria-hidden="true"
                      className="text-[var(--docs-glossary-gold-rule)]"
                    >
                      ·
                    </span>
                    <span>{moduleOptions.length} chapters</span>
                  </div>
                </div>

                <h1 className="text-xl @sm:text-2xl font-extrabold tracking-tight text-[var(--docs-heading-fg)] leading-tight text-balance">
                  {glossary.title}
                </h1>
                {glossary.description && (
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--docs-body-fg)] max-w-3xl text-pretty">
                    {glossary.description}
                  </p>
                )}
              </div>
            </header>

            {/* Interactive Search, View Switcher & Filter Toolbar */}
            <div
              data-docs-ui="true"
              className="rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] p-3.5 @sm:p-4 mb-5 space-y-3 shadow-2xs"
            >
              {/* Top Row: Search Input + Cards/Table Toggle */}
              <div className="flex flex-col @md:flex-row items-stretch @md:items-center gap-2.5">
                <div className="relative flex-1">
                  <HiMagnifyingGlass
                    aria-hidden="true"
                    className="w-4 h-4 text-[var(--docs-muted-fg)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search terms, definitions, or examples…"
                    aria-label="Filter folder vocabulary and idioms"
                    className="w-full h-10 sm:h-9 pl-9 pr-10 sm:pr-8 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-canvas-bg)] text-sm sm:text-[13px] text-[var(--docs-heading-fg)] placeholder:text-[var(--docs-muted-fg)] focus:outline-none focus:ring-2 focus:ring-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search query"
                      className="absolute right-0.5 sm:right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-7 sm:h-7 inline-flex items-center justify-center rounded-md text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                    >
                      <HiXMark
                        aria-hidden="true"
                        className="w-4 h-4 sm:w-3.5 sm:h-3.5"
                      />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between @md:justify-end gap-2 shrink-0">
                  <span className="text-xs font-mono tabular-nums text-[var(--docs-muted-fg)]">
                    Showing {filteredEntries.length} of{' '}
                    {glossary.entries.length}
                  </span>

                  <div
                    role="group"
                    aria-label="Glossary layout mode"
                    className="inline-flex items-center p-0.5 rounded-xl bg-black/[0.045] dark:bg-white/[0.06] border border-[var(--docs-border)]"
                  >
                    <button
                      type="button"
                      aria-pressed={viewMode === 'cards'}
                      onClick={() => setViewMode('cards')}
                      className={cn(
                        'inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-semibold transition-[background-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                        viewMode === 'cards'
                          ? 'bg-[var(--docs-canvas-bg)] text-accent-text shadow-2xs'
                          : 'text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)]'
                      )}
                    >
                      <HiSquares2X2
                        aria-hidden="true"
                        className="w-3.5 h-3.5"
                      />
                      <span>Cards</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={viewMode === 'table'}
                      onClick={() => setViewMode('table')}
                      className={cn(
                        'inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-semibold transition-[background-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                        viewMode === 'table'
                          ? 'bg-[var(--docs-canvas-bg)] text-accent-text shadow-2xs'
                          : 'text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)]'
                      )}
                    >
                      <HiTableCells
                        aria-hidden="true"
                        className="w-3.5 h-3.5"
                      />
                      <span>Table</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Domain Filter Pills */}
              {domainOptions.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-mono font-medium text-[var(--docs-muted-fg)] mr-1">
                    Domain:
                  </span>
                  <button
                    type="button"
                    aria-pressed={selectedDomain === 'all'}
                    onClick={() => setSelectedDomain('all')}
                    className={cn(
                      'min-h-10 sm:min-h-7 px-3 sm:px-2.5 py-1 rounded-full text-xs font-semibold border tabular-nums transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                      selectedDomain === 'all'
                        ? 'border-accent bg-accent/12 text-accent-text'
                        : 'border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent/50'
                    )}
                  >
                    All ({glossary.entries.length})
                  </button>
                  {domainOptions.map((item) => {
                    const active = selectedDomain === item.domain;
                    return (
                      <button
                        key={item.domain}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setSelectedDomain(active ? 'all' : item.domain)
                        }
                        className={cn(
                          'min-h-10 sm:min-h-7 px-3 sm:px-2.5 py-1 rounded-full text-xs font-medium border tabular-nums transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                          active
                            ? 'border-accent bg-accent/12 text-accent-text font-semibold'
                            : 'border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent/50'
                        )}
                      >
                        {item.domain}{' '}
                        <span className="font-mono text-xs tabular-nums opacity-75">
                          ({item.count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Chapter (sourceModule) & CEFR Filter Row */}
              {(moduleOptions.length > 1 || cefrOptions.length > 1) && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--docs-border)]">
                  {moduleOptions.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="text-xs font-mono font-medium text-[var(--docs-muted-fg)] mr-1">
                        Chapter:
                      </span>
                      <button
                        type="button"
                        aria-pressed={selectedModule === 'all'}
                        onClick={() => setSelectedModule('all')}
                        className={cn(
                          'min-h-10 sm:min-h-7 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-md text-xs font-semibold border transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                          selectedModule === 'all'
                            ? 'border-accent bg-accent/12 text-accent-text'
                            : 'border-[var(--docs-border)] text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)]'
                        )}
                      >
                        All
                      </button>
                      {moduleOptions.map((mod) => {
                        const active = selectedModule === mod.sourceModule;
                        return (
                          <button
                            key={mod.sourceModule}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setSelectedModule(
                                active ? 'all' : mod.sourceModule
                              )
                            }
                            title={mod.label}
                            className={cn(
                              'min-h-10 sm:min-h-7 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-md text-xs font-medium border max-w-[220px] truncate tabular-nums transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                              active
                                ? 'border-accent bg-accent/12 text-accent-text font-semibold'
                                : 'border-[var(--docs-border)] text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)]'
                            )}
                          >
                            {mod.label} ({mod.count})
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {cefrOptions.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <span className="text-xs font-mono font-medium text-[var(--docs-muted-fg)] mr-1">
                        CEFR:
                      </span>
                      {cefrOptions.map((item) => {
                        const active = selectedCefr === item.cefr;
                        return (
                          <button
                            key={item.cefr}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setSelectedCefr(active ? 'all' : item.cefr)
                            }
                            className={cn(
                              'min-h-10 sm:min-h-7 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-md text-xs font-mono font-semibold uppercase tabular-nums border transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                              active
                                ? 'border-accent bg-accent/12 text-accent-text'
                                : 'border-[var(--docs-border)] text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)]'
                            )}
                          >
                            {item.cefr} ({item.count})
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {hasActiveFilters && (
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="min-h-10 sm:min-h-7 inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-2 sm:px-1 transition-colors"
                  >
                    <HiXMark aria-hidden="true" className="w-3.5 h-3.5" />
                    Reset all filters
                  </button>
                </div>
              )}
            </div>

            {/* Empty Filter State */}
            {filteredEntries.length === 0 ? (
              <div className="my-8 p-8 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] text-center space-y-2">
                <p className="text-sm font-semibold text-[var(--docs-heading-fg)] text-balance">
                  No expressions match your current filters
                </p>
                <p className="text-xs text-[var(--docs-muted-fg)] text-pretty">
                  Try clearing a domain/chapter filter or broadening your search
                  term.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-2 min-h-10 sm:min-h-8 inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-accent-foreground hover:opacity-90 transition-[opacity,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1"
                >
                  Show all {glossary.entries.length} expressions
                </button>
              </div>
            ) : viewMode === 'cards' ? (
              <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-4 items-stretch">
                {filteredEntries.map((entry) => {
                  const modSlug = `${file.category}/${entry.sourceModule}`;
                  return (
                    <CambridgeTermCard
                      key={entry.id}
                      idAttribute={`term-${entry.id}`}
                      className="[content-visibility:auto] [contain-intrinsic-size:auto_280px]"
                      entry={entry}
                      category={file.category}
                      moduleTitle={fileTitleBySlug.get(modSlug)}
                      isHighlighted={highlightedId === entry.id}
                      onNavigateModule={
                        onFileSelect ? handleNavigateModule : undefined
                      }
                      onCopyTermLink={onNavigateHash}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] overflow-hidden shadow-2xs">
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="min-w-full border-collapse text-left text-xs @sm:text-[13px]">
                    <thead className="bg-[var(--docs-chrome-bg)] text-[var(--docs-heading-fg)] border-b border-[var(--docs-border)]">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                          Expression
                        </th>
                        <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                          Pronunciation
                        </th>
                        <th className="px-3.5 py-2.5 font-semibold min-w-[240px]">
                          Definition &amp; 中文释义
                        </th>
                        <th className="px-3.5 py-2.5 font-semibold min-w-[230px]">
                          Example &amp; Chapter
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--docs-border)]">
                      {filteredEntries.map((entry) => {
                        const isUkSpeaking =
                          tableSpeechKey === `${entry.id}:uk`;
                        const isUsSpeaking =
                          tableSpeechKey === `${entry.id}:us`;
                        const isSentSpeaking =
                          tableSpeechKey === `${entry.id}:sentence`;
                        const isHighlighted = highlightedId === entry.id;
                        const modSlug = `${file.category}/${entry.sourceModule}`;
                        const modTitle = fileTitleBySlug.get(modSlug);
                        const modLabel = formatGlossaryModuleChip(
                          entry.sourceModule,
                          modTitle
                        );
                        const readableModule = modTitle || modLabel;

                        return (
                          <tr
                            key={entry.id}
                            id={`term-${entry.id}`}
                            className={cn(
                              'align-top scroll-mt-24 transition-colors',
                              isHighlighted
                                ? 'bg-[var(--docs-glossary-gold-rule)]/12 ring-2 ring-inset ring-[var(--docs-glossary-gold-rule)]/60'
                                : 'even:bg-black/[0.015] dark:even:bg-white/[0.018] hover:bg-accent/[0.04]'
                            )}
                          >
                            <td className="px-3.5 py-3">
                              <div className="font-extrabold text-sm text-[var(--docs-heading-fg)] leading-snug text-balance">
                                {entry.term}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                <span className="italic font-serif text-xs text-[var(--docs-muted-fg)]">
                                  {entry.pos}
                                </span>
                                {entry.cefr && (
                                  <span className="px-1.5 py-0.5 rounded-md text-xs font-mono font-semibold uppercase tabular-nums border border-[var(--docs-border)] bg-[var(--docs-chrome-bg)] text-[var(--docs-heading-fg)]">
                                    {entry.cefr}
                                  </span>
                                )}
                                {entry.register && (
                                  <span className="px-1.5 py-0.5 rounded-md text-xs italic border border-[var(--docs-border)] bg-[var(--docs-chrome-bg)]/70 text-[var(--docs-muted-fg)]">
                                    {entry.register}
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 text-xs text-[var(--docs-muted-fg)]">
                                {entry.domain}
                              </div>
                            </td>

                            <td className="px-3.5 py-3 whitespace-nowrap">
                              <div className="flex flex-col items-start gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleTableSpeak(entry, 'uk')}
                                  aria-pressed={isUkSpeaking}
                                  aria-label={`Pronounce ${entry.term} in British English`}
                                  className={cn(
                                    'inline-flex items-center gap-1.5 min-h-10 sm:min-h-7 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-md border text-xs transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                                    isUkSpeaking
                                      ? 'border-[var(--docs-glossary-uk-fg)] bg-[var(--docs-glossary-uk-fg)]/10'
                                      : 'border-[var(--docs-border)] hover:border-[var(--docs-glossary-uk-fg)]/60'
                                  )}
                                >
                                  <span className="font-bold text-xs text-[var(--docs-glossary-uk-fg)]">
                                    UK
                                  </span>
                                  <HiSpeakerWave
                                    aria-hidden="true"
                                    className={cn(
                                      'w-3.5 h-3.5 text-[var(--docs-glossary-uk-fg)]',
                                      isUkSpeaking && 'animate-pulse'
                                    )}
                                  />
                                  <span className="font-mono text-xs text-[var(--docs-muted-fg)]">
                                    {entry.ukIpa}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleTableSpeak(entry, 'us')}
                                  aria-pressed={isUsSpeaking}
                                  aria-label={`Pronounce ${entry.term} in American English`}
                                  className={cn(
                                    'inline-flex items-center gap-1.5 min-h-10 sm:min-h-7 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-md border text-xs transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                                    isUsSpeaking
                                      ? 'border-[var(--docs-glossary-us-fg)] bg-[var(--docs-glossary-us-fg)]/10'
                                      : 'border-[var(--docs-border)] hover:border-[var(--docs-glossary-us-fg)]/60'
                                  )}
                                >
                                  <span className="font-bold text-xs text-[var(--docs-glossary-us-fg)]">
                                    US
                                  </span>
                                  <HiSpeakerWave
                                    aria-hidden="true"
                                    className={cn(
                                      'w-3.5 h-3.5 text-[var(--docs-glossary-us-fg)]',
                                      isUsSpeaking && 'animate-pulse'
                                    )}
                                  />
                                  <span className="font-mono text-xs text-[var(--docs-muted-fg)]">
                                    {entry.usIpa}
                                  </span>
                                </button>
                              </div>
                            </td>

                            <td className="px-3.5 py-3 space-y-1">
                              <p className="font-medium leading-relaxed text-[var(--docs-heading-fg)] text-pretty">
                                {entry.enDef}
                              </p>
                              <p className="font-semibold leading-relaxed text-[var(--docs-glossary-zh-fg)] text-pretty">
                                {entry.zhDef}
                              </p>
                            </td>

                            <td className="px-3.5 py-3 space-y-1.5">
                              <div className="flex items-start gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleTableSpeak(entry, 'sentence')
                                  }
                                  aria-pressed={isSentSpeaking}
                                  aria-label={`Listen to example sentence for ${entry.term}`}
                                  title="Play example sentence"
                                  className="mt-0.5 w-10 h-10 sm:w-7 sm:h-7 inline-flex items-center justify-center rounded-md border border-[var(--docs-border)] hover:border-accent text-[var(--docs-body-fg)] hover:text-accent-text shrink-0 transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                >
                                  {isSentSpeaking ? (
                                    <HiStop
                                      aria-hidden="true"
                                      className="w-3.5 h-3.5 text-[var(--docs-glossary-gold-rule)] animate-pulse"
                                    />
                                  ) : (
                                    <HiPlay
                                      aria-hidden="true"
                                      className="w-3.5 h-3.5"
                                    />
                                  )}
                                </button>
                                <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--docs-body-fg)] text-pretty">
                                  {entry.example}
                                </p>
                              </div>

                              {onFileSelect ? (
                                <button
                                  type="button"
                                  onClick={() => handleNavigateModule(modSlug)}
                                  title={`Open ${readableModule}`}
                                  className="inline-flex items-center gap-1 min-h-10 sm:min-h-0 px-1 -mx-1 text-xs font-medium text-accent-text hover:underline max-w-[230px] truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded transition-colors"
                                >
                                  <span className="truncate">
                                    {readableModule}
                                  </span>
                                  <HiArrowUpRight
                                    aria-hidden="true"
                                    className="w-3 h-3 shrink-0"
                                  />
                                </button>
                              ) : (
                                <span className="block text-xs text-[var(--docs-muted-fg)] truncate max-w-[230px]">
                                  {readableModule}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        <DocPrevNextNav
          currentCategory={file.category}
          prevFile={prevFile}
          nextFile={nextFile}
          vaultName={vaultName}
          categoryLabelMap={categoryLabelMap}
          onFileSelect={onFileSelect}
        />
      </div>
    </article>
  );
});
