'use client';

import { useState, useEffect, useMemo, useRef, useDeferredValue } from 'react';
import {
  HiMagnifyingGlass,
  HiXMark,
  HiClock,
  HiDocumentText,
  HiHashtag,
  HiArrowsPointingOut,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import type {
  VaultInfo,
  VaultMetaData,
  PreprocessedSearchRecord,
  RecentDocEntry,
} from '@/types';
import {
  getCachedVaultSearchShard,
  loadVaultSearchShard,
  loadAllVaultSearchShards,
} from '@/lib/docs/content-loader';
import { highlightMatches } from '@/lib/docs/highlight-matches';
import {
  rankSearchRecords,
  tokenizeSearchQuery,
  type SearchResultMatch,
} from '@/lib/docs/search-utils';
import { useFocusTrap } from '@/lib/docs/hooks/useFocusTrap';
import { VaultIconGlyph } from './VaultPicker';

interface GlobalSearchModalProps {
  readonly isOpen: boolean;
  readonly initialQuery?: string;
  readonly onClose: () => void;
  readonly vaults: readonly VaultInfo[];
  readonly vaultMeta: Readonly<Record<string, VaultMetaData>>;
  readonly currentVault: string;
  readonly recentDocs: readonly RecentDocEntry[];
  readonly onSelectDoc: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
  readonly onSelectVault: (vaultName: string) => void;
}

const MAX_RESULTS = 30;
const EMPTY_RECORDS: readonly PreprocessedSearchRecord[] = [];
const EMPTY_TOKENS: readonly string[] = [];
const EMPTY_RESULTS: readonly SearchResultMatch[] = [];

export function GlobalSearchModal({
  isOpen,
  initialQuery = '',
  onClose,
  vaults,
  vaultMeta,
  currentVault,
  recentDocs,
  onSelectDoc,
  onSelectVault,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const [scope, setScope] = useState<string>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [loadedRecords, setLoadedRecords] = useState<
    readonly PreprocessedSearchRecord[] | null
  >(null);
  const [indexLoading, setIndexLoading] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const deferredQuery = useDeferredValue(query);

  const vaultNames = useMemo(() => vaults.map((v) => v.name), [vaults]);

  useFocusTrap({
    isOpen,
    containerRef: dialogRef,
    initialFocusRef: inputRef,
    onEscape: onClose,
    restoreFocus: true,
  });

  // Sync initial query and select input text when modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (initialQuery) {
      setQuery(initialQuery);
    }
    setActiveIndex(0);

    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.select();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen, initialQuery]);

  // Sharded full-text search index loader
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    if (scope !== 'all') {
      const cached = getCachedVaultSearchShard(scope);
      if (cached) {
        setLoadedRecords(cached);
        setIndexLoading(false);
        return;
      }
      setIndexLoading(true);
      loadVaultSearchShard(scope)
        .then((records) => {
          if (!cancelled) {
            setLoadedRecords(records);
          }
        })
        .catch(() => {
          // Fallback metadata search stays active
        })
        .finally(() => {
          if (!cancelled) {
            setIndexLoading(false);
          }
        });
      return () => {
        cancelled = true;
      };
    }

    const allCached = vaultNames.every(
      (name) => getCachedVaultSearchShard(name) !== undefined
    );
    if (!allCached) {
      setIndexLoading(true);
    }

    loadAllVaultSearchShards(vaultNames, currentVault, (partial) => {
      if (!cancelled) {
        setLoadedRecords(partial);
      }
    })
      .then((all) => {
        if (!cancelled) {
          setLoadedRecords(all);
        }
      })
      .catch(() => {
        // Fallback metadata search stays active
      })
      .finally(() => {
        if (!cancelled) {
          setIndexLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, scope, vaultNames, currentVault]);

  const totalAllDocs = useMemo(
    () => (isOpen ? vaults.reduce((sum, v) => sum + v.docCount, 0) : 0),
    [isOpen, vaults]
  );

  const currentVaultInfo =
    vaults.find((v) => v.name === currentVault) ?? vaults[0];

  // Build fallback records from lightweight metadata before full search shards resolve
  const fallbackRecords = useMemo<readonly PreprocessedSearchRecord[]>(() => {
    if (!isOpen) return EMPTY_RECORDS;
    const list: PreprocessedSearchRecord[] = [];
    for (const v of vaults) {
      const categories = vaultMeta[v.name]?.categories ?? [];
      if (categories.length === 0) continue;
      const lowerVault = v.label.toLowerCase();
      for (const cat of categories) {
        const lowerCategory = cat.label.toLowerCase();
        for (const f of cat.files) {
          list.push({
            key: `${v.name}:${f.slug}`,
            vault: v.name,
            vaultLabel: v.label,
            lowerVault,
            category: cat.name,
            categoryLabel: cat.label,
            lowerCategory,
            slug: f.slug,
            title: f.title,
            lowerTitle: f.title.toLowerCase(),
            kind: f.kind,
            headings: [],
            text: '',
            lowerText: '',
          });
        }
      }
    }
    return list;
  }, [isOpen, vaults, vaultMeta]);

  const searchableRecords = useMemo<readonly PreprocessedSearchRecord[]>(() => {
    if (!isOpen) return EMPTY_RECORDS;

    if (scope !== 'all') {
      const cached = getCachedVaultSearchShard(scope);
      if (cached) return cached;
      if (
        loadedRecords &&
        loadedRecords.length > 0 &&
        loadedRecords[0].vault === scope
      ) {
        return loadedRecords;
      }
      return fallbackRecords.filter((r) => r.vault === scope);
    }

    if (!loadedRecords || loadedRecords.length === 0) {
      return fallbackRecords;
    }

    const loadedVaults = new Set<string>();
    for (let i = 0; i < loadedRecords.length; i++) {
      loadedVaults.add(loadedRecords[i].vault);
    }
    const missingFallbacks = fallbackRecords.filter(
      (r) => !loadedVaults.has(r.vault)
    );
    return missingFallbacks.length > 0
      ? [...loadedRecords, ...missingFallbacks]
      : loadedRecords;
  }, [isOpen, scope, loadedRecords, fallbackRecords]);

  const tokens = useMemo<readonly string[]>(
    () => (isOpen ? tokenizeSearchQuery(deferredQuery) : EMPTY_TOKENS),
    [isOpen, deferredQuery]
  );

  const searchResults = useMemo<readonly SearchResultMatch[]>(() => {
    if (!isOpen || tokens.length === 0) return EMPTY_RESULTS;
    return rankSearchRecords(searchableRecords, tokens, {
      currentVault,
      maxResults: MAX_RESULTS,
    });
  }, [isOpen, tokens, searchableRecords, currentVault]);

  useEffect(() => {
    setActiveIndex(0);
  }, [deferredQuery, scope]);

  const navigableCount =
    tokens.length > 0
      ? searchResults.length
      : recentDocs.length + vaults.length;

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>(
      `[data-nav-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!isOpen) return null;

  const triggerNavigableAt = (idx: number, split = false) => {
    if (tokens.length > 0) {
      const item = searchResults[idx];
      if (!item) return;
      onSelectDoc(item.slug, {
        vault: item.vault,
        hash: item.matchedHeadings[0]?.slug,
        split,
      });
      onClose();
      return;
    }

    if (idx < recentDocs.length) {
      const recent = recentDocs[idx];
      if (!recent) return;
      onSelectDoc(recent.slug, { vault: recent.vault, split });
      onClose();
      return;
    }

    const vaultItem = vaults[idx - recentDocs.length];
    if (vaultItem) {
      onSelectVault(vaultItem.name);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search knowledge base"
      className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-start justify-center p-2.5 sm:p-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-[10vh] overscroll-contain"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] text-[var(--docs-heading-fg)] shadow-2xl overflow-hidden flex flex-col max-h-[min(82dvh,640px)]"
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-2.5 px-3.5 sm:px-4 py-3 border-b border-[var(--docs-border)] focus-within:ring-2 focus-within:ring-inset focus-within:ring-accent/60 transition-shadow">
          <HiMagnifyingGlass
            aria-hidden="true"
            className="w-5 h-5 text-accent shrink-0"
          />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls="docs-search-results"
            aria-activedescendant={
              navigableCount > 0 ? `docs-search-opt-${activeIndex}` : undefined
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (navigableCount > 0) {
                  setActiveIndex((prev) => (prev + 1) % navigableCount);
                }
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (navigableCount > 0) {
                  setActiveIndex(
                    (prev) => (prev - 1 + navigableCount) % navigableCount
                  );
                }
              } else if (e.key === 'Enter') {
                e.preventDefault();
                if (navigableCount > 0) {
                  triggerNavigableAt(activeIndex, e.metaKey || e.ctrlKey);
                }
              }
            }}
            placeholder="Search guides, concepts, headings across all vaults…"
            aria-label="Search across documentation vaults"
            autoComplete="off"
            spellCheck={false}
            className="flex-1 min-w-0 bg-transparent text-base sm:text-sm text-[var(--docs-heading-fg)] placeholder-[var(--docs-muted-fg)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="p-1.5 rounded-lg text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
            >
              <HiXMark aria-hidden="true" className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="px-2 py-1 rounded-md text-[11px] font-mono font-semibold text-[var(--docs-muted-fg)] bg-black/[0.05] dark:bg-white/10 hover:text-[var(--docs-heading-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors shrink-0"
          >
            Esc
          </button>
        </div>

        {/* Scope Filter Pills (All + 12 Vaults) */}
        <div className="flex items-center justify-between gap-2 px-3.5 sm:px-4 py-2 bg-[var(--docs-chrome-bg)] border-b border-[var(--docs-border)] text-xs">
          <div className="relative flex-1 min-w-0">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin pb-0.5 pr-7">
              <button
                type="button"
                onClick={() => setScope('all')}
                aria-pressed={scope === 'all'}
                className={cn(
                  'px-2.5 py-1 rounded-lg font-medium tabular-nums transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                  scope === 'all'
                    ? 'bg-accent text-accent-foreground font-semibold'
                    : 'text-[var(--docs-muted-fg)] hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--docs-heading-fg)]'
                )}
              >
                All ({totalAllDocs})
              </button>
              {[
                ...(currentVaultInfo ? [currentVaultInfo] : []),
                ...vaults.filter((v) => v.name !== currentVaultInfo?.name),
              ].map((v) => {
                const vCount = v.docCount;
                const isSelectedScope = scope === v.name;
                return (
                  <button
                    key={v.name}
                    type="button"
                    onClick={() => setScope(v.name)}
                    aria-pressed={isSelectedScope}
                    className={cn(
                      'px-2.5 py-1 rounded-lg font-medium tabular-nums transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                      isSelectedScope
                        ? 'bg-accent text-accent-foreground font-semibold'
                        : 'text-[var(--docs-muted-fg)] hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--docs-heading-fg)]'
                    )}
                  >
                    {v.label.split(':')[0]} ({vCount})
                  </button>
                );
              })}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[var(--docs-chrome-bg)] to-transparent"
            />
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {tokens.length > 0
              ? `${searchResults.length} matching document${searchResults.length === 1 ? '' : 's'}`
              : ''}
          </span>
          {indexLoading && (
            <span className="text-[11px] font-mono text-[var(--docs-muted-fg)] animate-pulse shrink-0">
              Indexing…
            </span>
          )}
        </div>

        {/* Results Body */}
        <div
          id="docs-search-results"
          role="listbox"
          ref={listRef}
          className="flex-1 overflow-y-auto overscroll-contain p-2 sm:p-2.5 scrollbar-thin"
        >
          {tokens.length > 0 ? (
            searchResults.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <p className="text-sm font-semibold text-[var(--docs-heading-fg)] mb-1">
                  No matching documents found
                </p>
                <p className="text-xs text-[var(--docs-muted-fg)] mb-3">
                  {scope !== 'all'
                    ? `No matches inside \u201C${vaults.find((v) => v.name === scope)?.label ?? scope}\u201D.`
                    : `No matches for \u201C${deferredQuery.trim()}\u201D across all ${vaults.length} vaults.`}
                </p>
                {scope !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setScope('all')}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent/15 text-accent-text hover:bg-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                  >
                    Search all {vaults.length} vaults instead
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                {searchResults.map((item, idx) => {
                  const isActive = idx === activeIndex;

                  return (
                    <div
                      id={`docs-search-opt-${idx}`}
                      role="option"
                      aria-selected={isActive}
                      key={item.key}
                      data-nav-index={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={cn(
                        'group rounded-xl p-2.5 sm:p-3 transition-colors border',
                        isActive
                          ? 'bg-accent/10 border-accent/40'
                          : 'border-transparent hover:bg-black/[0.03] dark:hover:bg-white/5'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => {
                            onSelectDoc(item.slug, {
                              vault: item.vault,
                              hash: item.matchedHeadings[0]?.slug,
                            });
                            onClose();
                          }}
                          className="flex-1 min-w-0 text-left rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--docs-muted-fg)] mb-1">
                            <VaultIconGlyph
                              vaultName={item.vault}
                              className="w-3.5 h-3.5 text-accent-text shrink-0"
                            />
                            <span className="truncate max-w-[150px] sm:max-w-[200px]">
                              {item.vaultLabel}
                            </span>
                            <span aria-hidden="true">/</span>
                            <span className="truncate">
                              {item.categoryLabel}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-[var(--docs-heading-fg)] leading-snug">
                            {highlightMatches(item.title, tokens)}
                          </div>
                          {item.snippet && (
                            <p className="mt-1 text-xs text-[var(--docs-muted-fg)] line-clamp-2 leading-relaxed">
                              {highlightMatches(item.snippet, tokens)}
                            </p>
                          )}
                        </button>

                        {item.vault === currentVault && (
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => {
                              onSelectDoc(item.slug, {
                                vault: item.vault,
                                split: true,
                              });
                              onClose();
                            }}
                            aria-label={`Open ${item.title} in split view`}
                            title="Open in split view (⌘↵)"
                            className={cn(
                              'hidden md:inline-flex p-1.5 rounded-lg text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-accent/15 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-opacity shrink-0',
                              isActive
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100'
                            )}
                          >
                            <HiArrowsPointingOut
                              aria-hidden="true"
                              className="w-4 h-4"
                            />
                          </button>
                        )}
                      </div>

                      {item.matchedHeadings.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.matchedHeadings.map((h) => (
                            <button
                              key={`${item.key}-${h.slug}`}
                              type="button"
                              tabIndex={-1}
                              onClick={() => {
                                onSelectDoc(item.slug, {
                                  vault: item.vault,
                                  hash: h.slug,
                                });
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono bg-black/[0.04] dark:bg-white/10 text-[var(--docs-body-fg)] hover:bg-accent/15 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors max-w-full"
                            >
                              <HiHashtag
                                aria-hidden="true"
                                className="w-3 h-3 text-accent shrink-0"
                              />
                              <span className="truncate">
                                {highlightMatches(h.text, tokens)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="space-y-4 py-1">
              {recentDocs.length > 0 && (
                <div>
                  <div className="px-2.5 mb-1.5 flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--docs-muted-fg)]">
                    <HiClock aria-hidden="true" className="w-3.5 h-3.5" />
                    Recent Documents
                  </div>
                  <div className="space-y-0.5">
                    {recentDocs.map((doc, idx) => {
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={`recent-${doc.vault}:${doc.slug}`}
                          id={`docs-search-opt-${idx}`}
                          role="option"
                          aria-selected={isActive}
                          type="button"
                          data-nav-index={idx}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => {
                            onSelectDoc(doc.slug, { vault: doc.vault });
                            onClose();
                          }}
                          className={cn(
                            'w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
                            isActive
                              ? 'bg-accent/15 text-accent-text'
                              : 'text-[var(--docs-body-fg)] hover:bg-black/[0.04] dark:hover:bg-white/5'
                          )}
                        >
                          <HiDocumentText
                            aria-hidden="true"
                            className="w-4 h-4 text-accent shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-semibold truncate">
                              {doc.title}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--docs-muted-fg)] truncate">
                              {doc.vaultLabel} / {doc.categoryLabel}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="px-2.5 mb-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--docs-muted-fg)]">
                  Switch Knowledge Vault
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {vaults.map((v, vIdx) => {
                    const navIdx = recentDocs.length + vIdx;
                    const isActive = navIdx === activeIndex;
                    const count = v.docCount;

                    return (
                      <button
                        key={v.name}
                        id={`docs-search-opt-${navIdx}`}
                        role="option"
                        aria-selected={isActive}
                        type="button"
                        data-nav-index={navIdx}
                        onMouseEnter={() => setActiveIndex(navIdx)}
                        onClick={() => {
                          onSelectVault(v.name);
                          onClose();
                        }}
                        className={cn(
                          'px-3 py-2 rounded-xl flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
                          isActive
                            ? 'bg-accent/15 text-accent-text'
                            : v.name === currentVault
                              ? 'bg-black/[0.04] dark:bg-white/5 text-[var(--docs-heading-fg)]'
                              : 'text-[var(--docs-body-fg)] hover:bg-black/[0.04] dark:hover:bg-white/5'
                        )}
                      >
                        <span
                          className={cn(
                            'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                            isActive || v.name === currentVault
                              ? 'bg-accent/15 text-accent-text'
                              : 'bg-black/[0.05] dark:bg-white/[0.08] text-[var(--docs-muted-fg)]'
                          )}
                        >
                          <VaultIconGlyph
                            vaultName={v.name}
                            className="w-4 h-4"
                          />
                        </span>
                        <span className="flex-1 text-xs font-semibold truncate">
                          {v.label}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-[var(--docs-muted-fg)] shrink-0">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Desktop Shortcut Footer */}
        <div className="hidden sm:flex items-center justify-between px-4 py-2 border-t border-[var(--docs-border)] bg-[var(--docs-chrome-bg)] text-[11px] text-[var(--docs-muted-fg)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--docs-border)] font-mono font-semibold text-[var(--docs-heading-fg)]">
                ↑↓
              </kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--docs-border)] font-mono font-semibold text-[var(--docs-heading-fg)]">
                ↵
              </kbd>
              <span>Open</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--docs-border)] font-mono font-semibold text-[var(--docs-heading-fg)]">
                ⌘↵
              </kbd>
              <span>Split View</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--docs-border)] font-mono font-semibold text-[var(--docs-heading-fg)]">
                ?
              </kbd>
              <span>Shortcuts</span>
            </span>
          </div>
          <span className="font-mono tabular-nums">
            {vaults.length} vaults · {totalAllDocs} docs
          </span>
        </div>
      </div>
    </div>
  );
}
