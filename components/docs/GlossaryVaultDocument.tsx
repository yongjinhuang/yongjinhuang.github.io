'use client';

import {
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
  HiArrowPath,
  HiClock,
  HiChevronLeft,
  HiChevronRight,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import type { GlossaryEntry, InterviewFileMeta } from '@/types';
import {
  parseFolderGlossary,
  prefetchDocContent,
  pronounceGlossaryText,
  stopGlossaryPronunciation,
  findHeadingBySlug,
} from '@/lib/docs';
import {
  CambridgeTermCard,
  formatGlossaryModuleChip,
} from './CambridgeTermCard';

type GlossaryViewMode = 'cards' | 'table';

interface ActiveTableSpeech {
  readonly entryId: string;
  readonly target: 'uk' | 'us' | 'sentence';
}

export interface GlossaryVaultDocumentProps {
  readonly file: InterviewFileMeta;
  readonly content?: string;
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

const CEFR_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

export function GlossaryVaultDocument({
  file,
  content,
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
  const [tableSpeech, setTableSpeech] = useState<ActiveTableSpeech | null>(
    null
  );

  const articleRef = useRef<HTMLElement>(null);
  const mountedRef = useRef(true);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHandledHashKeyRef = useRef<string>('');
  const pendingScrollIdRef = useRef<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (highlightTimerRef.current !== null) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  // Reset filters when switching to a different folder's glossary
  useEffect(() => {
    setSearchQuery('');
    setSelectedDomain('all');
    setSelectedModule('all');
    setSelectedCefr('all');
    setHighlightedId(null);
    setTableSpeech(null);
  }, [file.slug]);

  const glossary = useMemo(
    () => (content ? parseFolderGlossary(content, file.category) : null),
    [content, file.category]
  );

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
  }, [glossary, file, fileTitleBySlug]);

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
        const ia = CEFR_ORDER.indexOf(a as (typeof CEFR_ORDER)[number]);
        const ib = CEFR_ORDER.indexOf(b as (typeof CEFR_ORDER)[number]);
        if (ia >= 0 && ib >= 0) return ia - ib;
        if (ia >= 0) return -1;
        if (ib >= 0) return 1;
        return a.localeCompare(b);
      })
      .map(([cefr, count]) => ({ cefr, count }));
  }, [glossary]);

  const filteredEntries = useMemo(() => {
    if (!glossary) return [];
    const q = deferredQuery.trim().toLowerCase();

    return glossary.entries.filter((entry) => {
      if (selectedDomain !== 'all' && entry.domain !== selectedDomain) {
        return false;
      }
      if (selectedModule !== 'all' && entry.sourceModule !== selectedModule) {
        return false;
      }
      if (
        selectedCefr !== 'all' &&
        (entry.cefr?.toUpperCase() ?? '') !== selectedCefr
      ) {
        return false;
      }
      if (!q) return true;

      return (
        entry.term.toLowerCase().includes(q) ||
        entry.forms.some((f) => f.toLowerCase().includes(q)) ||
        entry.enDef.toLowerCase().includes(q) ||
        entry.zhDef.toLowerCase().includes(q) ||
        entry.example.toLowerCase().includes(q) ||
        entry.docQuote.toLowerCase().includes(q) ||
        entry.domain.toLowerCase().includes(q) ||
        entry.pos.toLowerCase().includes(q) ||
        (entry.register?.toLowerCase().includes(q) ?? false) ||
        entry.sourceModule.toLowerCase().includes(q)
      );
    });
  }, [glossary, deferredQuery, selectedDomain, selectedModule, selectedCefr]);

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
        if (mountedRef.current) setHighlightedId(null);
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
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
      if (tableSpeech?.entryId === entry.id && tableSpeech.target === target) {
        stopGlossaryPronunciation();
        setTableSpeech(null);
        return;
      }

      const nextSpeech: ActiveTableSpeech = { entryId: entry.id, target };
      setTableSpeech(nextSpeech);

      const handleEnded = () => {
        if (!mountedRef.current) return;
        setTableSpeech((curr) =>
          curr?.entryId === entry.id && curr.target === target ? null : curr
        );
      };

      if (target === 'sentence') {
        void pronounceGlossaryText(entry.example, 'us', {
          isHeadword: false,
          onEnd: handleEnded,
        });
      } else {
        void pronounceGlossaryText(entry.term, target, {
          isHeadword: true,
          onEnd: handleEnded,
        });
      }
    },
    [tableSpeech]
  );

  const handleNavigateModule = useCallback(
    (moduleSlug: string, options?: { split?: boolean }) => {
      onFileSelect?.(moduleSlug, {
        vault: vaultName,
        split: options?.split,
      });
    },
    [onFileSelect, vaultName]
  );

  const renderNavBtn = (item?: InterviewFileMeta | null, isNext = false) => {
    if (!item) return <div className="hidden sm:block" />;
    const adjCatLabel =
      item.category !== file.category
        ? (categoryLabelMap?.get(item.category) ?? item.category)
        : null;

    return (
      <button
        type="button"
        onClick={() => onFileSelect?.(item.slug)}
        onMouseEnter={() => prefetchDocContent(vaultName, item)}
        onTouchStart={() => prefetchDocContent(vaultName, item)}
        title={item.title}
        className={`group p-4 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] hover:border-accent/60 hover:bg-accent/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-200 font-sans ${isNext ? 'text-right' : 'text-left'}`}
      >
        <span
          className={`flex items-center gap-1.5 text-[11px] font-semibold text-[var(--docs-muted-fg)] group-hover:text-accent-text mb-1.5 ${isNext ? 'justify-end' : ''}`}
        >
          {!isNext && (
            <HiChevronLeft
              aria-hidden="true"
              className="w-3.5 h-3.5 shrink-0"
            />
          )}
          <span>{isNext ? 'Next' : 'Previous'}</span>
          {adjCatLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[140px]">{adjCatLabel}</span>
            </>
          )}
          {item.kind === 'glossary' ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono text-[10.5px]">
                {item.wordCount} terms
              </span>
            </>
          ) : item.readingMinutes > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono text-[10.5px]">
                {item.readingMinutes}m
              </span>
            </>
          ) : null}
          {isNext && (
            <HiChevronRight
              aria-hidden="true"
              className="w-3.5 h-3.5 shrink-0"
            />
          )}
        </span>
        <span className="block text-sm font-semibold text-[var(--docs-heading-fg)] group-hover:text-accent-text line-clamp-2 leading-snug">
          {item.title}
        </span>
      </button>
    );
  };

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
          <div
            data-docs-ui="true"
            className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b border-[var(--docs-border)] text-[11.5px] text-[var(--docs-muted-fg)]"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {vaultLabel && (
                <>
                  <span className="px-2 py-0.5 rounded-md bg-accent/10 text-accent-text font-semibold truncate max-w-[190px] sm:max-w-none">
                    {vaultLabel}
                  </span>
                  {categoryLabel && <span aria-hidden="true">/</span>}
                </>
              )}
              {categoryLabel && (
                <span className="truncate text-[var(--docs-body-fg)] font-medium">
                  {categoryLabel}
                </span>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5 shrink-0 text-[var(--docs-muted-fg)] font-mono text-[11px] tabular-nums">
              <HiClock aria-hidden="true" className="w-3.5 h-3.5" />
              <span>{Math.max(1, file.readingMinutes)} min study</span>
              <span aria-hidden="true">·</span>
              <span>{totalTermCount.toLocaleString()} terms</span>
            </div>
          </div>
        )}

        {loadError ? (
          <div className="my-8 p-6 rounded-xl border-2 border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 text-center">
            <p className="text-sm font-semibold text-red-600 dark:text-red-400 mb-1.5">
              Failed to load folder glossary
            </p>
            <p className="text-xs text-[var(--docs-muted-fg)] mb-4">
              {loadError}
            </p>
            {onRetryLoad && (
              <button
                type="button"
                onClick={onRetryLoad}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-[var(--accent-foreground,#000)] hover:opacity-90 transition-opacity"
              >
                <HiArrowPath aria-hidden="true" className="w-3.5 h-3.5" />
                Retry
              </button>
            )}
          </div>
        ) : isLoading && !content ? (
          <div
            role="status"
            aria-live="polite"
            aria-label="Loading folder glossary"
            className="space-y-4 py-2 animate-pulse"
          >
            <div className="h-28 rounded-2xl bg-[#1d2a57]/15 dark:bg-[#1d2a57]/30 border border-[var(--docs-border)]" />
            <div className="h-11 rounded-xl bg-black/[0.04] dark:bg-white/[0.05]" />
            <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-4">
              <div className="h-56 rounded-2xl bg-black/[0.04] dark:bg-white/[0.04] border border-[var(--docs-border)]" />
              <div className="h-56 rounded-2xl bg-black/[0.04] dark:bg-white/[0.04] border border-[var(--docs-border)]" />
              <div className="h-56 rounded-2xl bg-black/[0.04] dark:bg-white/[0.04] border border-[var(--docs-border)]" />
              <div className="h-56 rounded-2xl bg-black/[0.04] dark:bg-white/[0.04] border border-[var(--docs-border)]" />
            </div>
          </div>
        ) : !glossary ? (
          <div className="my-8 p-8 rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] text-center">
            <p className="text-sm font-semibold text-[var(--docs-heading-fg)] mb-1">
              No glossary entries available
            </p>
            <p className="text-xs text-[var(--docs-muted-fg)]">
              This folder does not have valid vocabulary entries yet.
            </p>
          </div>
        ) : (
          <>
            {/* Cambridge Dictionary Banner */}
            <header className="rounded-2xl overflow-hidden border border-[#1d2a57]/25 dark:border-[#fec400]/30 bg-[#1d2a57] text-white shadow-md mb-5">
              <div className="px-5 py-4 @sm:px-6 @sm:py-5 border-b-[3px] border-[#fec400]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm bg-[#fec400] text-[#1d2a57] text-[10.5px] font-extrabold uppercase tracking-wider">
                    <HiBookOpen aria-hidden="true" className="w-3.5 h-3.5" />
                    Cambridge Bilingual Lexicon
                  </span>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-white/80 tabular-nums">
                    <span>{glossary.entries.length} expressions</span>
                    <span aria-hidden="true" className="text-[#fec400]">
                      ·
                    </span>
                    <span>{domainOptions.length} domains</span>
                    <span aria-hidden="true" className="text-[#fec400]">
                      ·
                    </span>
                    <span>{moduleOptions.length} chapters</span>
                  </div>
                </div>

                <h1 className="text-xl @sm:text-2xl font-extrabold tracking-tight text-white leading-tight">
                  {glossary.title}
                </h1>
                {glossary.description && (
                  <p className="mt-1.5 text-xs @sm:text-[13.5px] leading-relaxed text-white/85 max-w-3xl">
                    {glossary.description}
                  </p>
                )}
              </div>
            </header>

            {/* Interactive Search, View Switcher & Filter Toolbar */}
            <div
              data-docs-ui="true"
              className="rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] p-3.5 @sm:p-4 mb-5 space-y-3 shadow-2xs"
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
                    placeholder="Search headwords, idioms, English definitions, 中文释义, or examples…"
                    aria-label="Filter folder vocabulary and idioms"
                    className="w-full h-9 pl-9 pr-8 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-canvas-bg)] text-xs @sm:text-[13px] text-[var(--docs-heading-fg)] placeholder:text-[var(--docs-muted-fg)] focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search query"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <HiXMark aria-hidden="true" className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between @md:justify-end gap-2 shrink-0">
                  <span className="text-[11px] font-mono tabular-nums text-[var(--docs-muted-fg)]">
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
                        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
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
                        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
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
                  <span className="text-[10.5px] font-mono uppercase tracking-wider font-semibold text-[var(--docs-muted-fg)] mr-1">
                    Domain:
                  </span>
                  <button
                    type="button"
                    aria-pressed={selectedDomain === 'all'}
                    onClick={() => setSelectedDomain('all')}
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                      selectedDomain === 'all'
                        ? 'bg-[#1d2a57] text-white border-[#fec400]/80'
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
                          'px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                          active
                            ? 'bg-[#1d2a57] text-white border-[#fec400]/80 font-semibold'
                            : 'border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent/50'
                        )}
                      >
                        {item.domain}{' '}
                        <span className="font-mono text-[10px] opacity-75">
                          ({item.count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Chapter (sourceModule) & CEFR Filter Row */}
              {(moduleOptions.length > 1 || cefrOptions.length > 1) && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--docs-border)]">
                  {moduleOptions.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="text-[10.5px] font-mono uppercase tracking-wider font-semibold text-[var(--docs-muted-fg)] mr-1">
                        Chapter:
                      </span>
                      <button
                        type="button"
                        aria-pressed={selectedModule === 'all'}
                        onClick={() => setSelectedModule('all')}
                        className={cn(
                          'px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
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
                            title={mod.sourceModule}
                            className={cn(
                              'px-2 py-0.5 rounded-md text-[11px] font-medium border max-w-[200px] truncate transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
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
                    <div className="flex flex-wrap items-center gap-1 shrink-0">
                      <span className="text-[10.5px] font-mono uppercase tracking-wider font-semibold text-[var(--docs-muted-fg)] mr-1">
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
                              'px-2 py-0.5 rounded text-[10.5px] font-mono font-bold uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                              active
                                ? 'bg-[#1d2a57] text-[#fec400] border-[#fec400]'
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
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-1"
                  >
                    <HiXMark aria-hidden="true" className="w-3.5 h-3.5" />
                    Reset all filters
                  </button>
                </div>
              )}
            </div>

            {/* Empty Filter State */}
            {filteredEntries.length === 0 ? (
              <div className="my-8 p-8 rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] text-center space-y-2">
                <p className="text-sm font-semibold text-[var(--docs-heading-fg)]">
                  No expressions match your current filters
                </p>
                <p className="text-xs text-[var(--docs-muted-fg)]">
                  Try clearing a domain/chapter filter or broadening your search
                  term.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent text-[var(--accent-foreground,#000)] hover:opacity-90 transition-opacity"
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
                      onCopyTermLink={(termHash) => onNavigateHash?.(termHash)}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] overflow-hidden shadow-2xs">
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="min-w-full border-collapse text-left text-xs @sm:text-[13px]">
                    <thead className="bg-[#1d2a57] text-white border-b-2 border-[#fec400]">
                      <tr>
                        <th className="px-3.5 py-2.5 font-bold whitespace-nowrap">
                          Expression
                        </th>
                        <th className="px-3.5 py-2.5 font-bold whitespace-nowrap">
                          Pronunciation
                        </th>
                        <th className="px-3.5 py-2.5 font-bold min-w-[240px]">
                          Definition &amp; 中文释义
                        </th>
                        <th className="px-3.5 py-2.5 font-bold min-w-[230px]">
                          Example &amp; Chapter
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--docs-border)]">
                      {filteredEntries.map((entry) => {
                        const isUkSpeaking =
                          tableSpeech?.entryId === entry.id &&
                          tableSpeech.target === 'uk';
                        const isUsSpeaking =
                          tableSpeech?.entryId === entry.id &&
                          tableSpeech.target === 'us';
                        const isSentSpeaking =
                          tableSpeech?.entryId === entry.id &&
                          tableSpeech.target === 'sentence';
                        const isHighlighted = highlightedId === entry.id;
                        const modSlug = `${file.category}/${entry.sourceModule}`;
                        const modLabel = formatGlossaryModuleChip(
                          entry.sourceModule,
                          fileTitleBySlug.get(modSlug)
                        );

                        return (
                          <tr
                            key={entry.id}
                            id={`term-${entry.id}`}
                            className={cn(
                              'align-top scroll-mt-24 transition-colors',
                              isHighlighted
                                ? 'bg-[#fec400]/18 dark:bg-[#fec400]/14 ring-2 ring-inset ring-[#fec400]'
                                : 'even:bg-black/[0.015] dark:even:bg-white/[0.018] hover:bg-accent/[0.04]'
                            )}
                          >
                            <td className="px-3.5 py-3">
                              <div className="font-extrabold text-sm text-[#1d2a57] dark:text-[#f8fafc] leading-snug">
                                {entry.term}
                              </div>
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                <span className="italic font-serif text-[11.5px] text-[var(--docs-muted-fg)]">
                                  {entry.pos}
                                </span>
                                {entry.cefr && (
                                  <span className="px-1.5 py-[1px] rounded text-[9.5px] font-mono font-extrabold uppercase bg-[#1d2a57] text-[#fec400] dark:bg-[#fec400]/20 dark:text-[#fec400]">
                                    {entry.cefr}
                                  </span>
                                )}
                                {entry.register && (
                                  <span className="px-1.5 py-[1px] rounded text-[10px] italic bg-black/[0.045] dark:bg-white/[0.07] text-[var(--docs-muted-fg)]">
                                    {entry.register}
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 text-[10px] font-mono text-[var(--docs-muted-fg)]">
                                {entry.domain}
                              </div>
                            </td>

                            <td className="px-3.5 py-3 whitespace-nowrap">
                              <div className="flex flex-col items-start gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleTableSpeak(entry, 'uk')}
                                  aria-pressed={isUkSpeaking}
                                  aria-label={`Pronounce ${entry.term} in British English`}
                                  className={cn(
                                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                                    isUkSpeaking
                                      ? 'border-[#1d2a57] dark:border-[#fec400] bg-[#1d2a57]/10 dark:bg-[#fec400]/15'
                                      : 'border-[var(--docs-border)] hover:border-[#1d2a57]/60 dark:hover:border-[#fec400]/60'
                                  )}
                                >
                                  <span className="font-extrabold text-[10px] text-[#1d2a57] dark:text-[#93c5fd]">
                                    UK
                                  </span>
                                  <HiSpeakerWave
                                    aria-hidden="true"
                                    className={cn(
                                      'w-3 h-3 text-[#1d2a57] dark:text-[#93c5fd]',
                                      isUkSpeaking && 'animate-pulse'
                                    )}
                                  />
                                  <span className="font-mono text-[10.5px] text-[var(--docs-muted-fg)]">
                                    {entry.ukIpa}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleTableSpeak(entry, 'us')}
                                  aria-pressed={isUsSpeaking}
                                  aria-label={`Pronounce ${entry.term} in American English`}
                                  className={cn(
                                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                                    isUsSpeaking
                                      ? 'border-[#b91c1c] dark:border-[#fca5a5] bg-[#b91c1c]/10 dark:bg-[#fca5a5]/15'
                                      : 'border-[var(--docs-border)] hover:border-[#b91c1c]/60 dark:hover:border-[#fca5a5]/60'
                                  )}
                                >
                                  <span className="font-extrabold text-[10px] text-[#b91c1c] dark:text-[#fca5a5]">
                                    US
                                  </span>
                                  <HiSpeakerWave
                                    aria-hidden="true"
                                    className={cn(
                                      'w-3 h-3 text-[#b91c1c] dark:text-[#fca5a5]',
                                      isUsSpeaking && 'animate-pulse'
                                    )}
                                  />
                                  <span className="font-mono text-[10.5px] text-[var(--docs-muted-fg)]">
                                    {entry.usIpa}
                                  </span>
                                </button>
                              </div>
                            </td>

                            <td className="px-3.5 py-3 space-y-1">
                              <p className="font-medium leading-relaxed text-[var(--docs-heading-fg)]">
                                {entry.enDef}
                              </p>
                              <p className="font-semibold leading-relaxed text-[#0369a1] dark:text-[#38bdf8]">
                                {entry.zhDef}
                              </p>
                            </td>

                            <td className="px-3.5 py-3 space-y-1.5">
                              <div className="flex items-start gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleTableSpeak(entry, 'sentence')
                                  }
                                  aria-pressed={isSentSpeaking}
                                  aria-label={`Listen to example sentence for ${entry.term}`}
                                  title="Play example sentence"
                                  className="mt-0.5 p-1 rounded-md border border-[var(--docs-border)] hover:border-accent text-[var(--docs-body-fg)] hover:text-accent-text shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                >
                                  {isSentSpeaking ? (
                                    <HiStop
                                      aria-hidden="true"
                                      className="w-3 h-3 text-amber-600 dark:text-[#fec400] animate-pulse"
                                    />
                                  ) : (
                                    <HiPlay
                                      aria-hidden="true"
                                      className="w-3 h-3"
                                    />
                                  )}
                                </button>
                                <p className="text-xs leading-relaxed text-[var(--docs-body-fg)]">
                                  {entry.example}
                                </p>
                              </div>

                              {onFileSelect ? (
                                <button
                                  type="button"
                                  onClick={() => handleNavigateModule(modSlug)}
                                  title={`Open ${entry.sourceModule}`}
                                  className="inline-flex items-center gap-1 text-[10.5px] font-mono font-semibold text-accent-text hover:underline max-w-[210px] truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                                >
                                  <span className="truncate">{modLabel}</span>
                                  <HiArrowUpRight
                                    aria-hidden="true"
                                    className="w-2.5 h-2.5 shrink-0"
                                  />
                                </button>
                              ) : (
                                <span className="block text-[10.5px] font-mono text-[var(--docs-muted-fg)] truncate max-w-[210px]">
                                  {modLabel}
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

        {(prevFile || nextFile) && onFileSelect && (
          <nav
            aria-label="Document navigation"
            className="mt-12 pt-6 border-t border-[var(--docs-border)] grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
          >
            {renderNavBtn(prevFile, false)}
            {renderNavBtn(nextFile, true)}
          </nav>
        )}
      </div>
    </article>
  );
}
