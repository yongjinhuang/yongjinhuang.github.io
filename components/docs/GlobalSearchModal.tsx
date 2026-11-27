'use client';

import {
  useState,
  useEffect,
  useMemo,
  useRef,
  useDeferredValue,
  type ReactNode,
} from 'react';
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
  InterviewMetaCategory,
  InterviewFileMeta,
  SearchIndexEntry,
  SearchHeadingItem,
  RecentDocEntry,
} from '@/types';
import { getCachedSearchIndex, loadSearchIndex } from '@/lib/docs';
import { VaultIconGlyph } from './VaultPicker';

interface VaultMetaBundle {
  readonly categories: readonly InterviewMetaCategory[];
  readonly files: readonly InterviewFileMeta[];
}

export interface GlobalSearchModalProps {
  readonly isOpen: boolean;
  readonly initialQuery?: string;
  readonly onClose: () => void;
  readonly vaults: readonly VaultInfo[];
  readonly vaultMeta: Readonly<Record<string, VaultMetaBundle>>;
  readonly currentVault: string;
  readonly recentDocs: readonly RecentDocEntry[];
  readonly onSelectDoc: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
  readonly onSelectVault: (vaultName: string) => void;
}

interface RankedSearchResult {
  readonly key: string;
  readonly vault: string;
  readonly vaultLabel: string;
  readonly categoryLabel: string;
  readonly slug: string;
  readonly title: string;
  readonly matchedHeadings: readonly SearchHeadingItem[];
  readonly snippet: string | null;
  readonly score: number;
}

const MAX_RESULTS = 30;

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightMatches(text: string, tokens: readonly string[]): ReactNode {
  if (!text || tokens.length === 0) return text;
  const valid = tokens.filter((t) => t.length > 0);
  if (valid.length === 0) return text;

  const pattern = new RegExp(`(${valid.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  if (parts.length <= 1) return text;

  const lowerSet = new Set(valid.map((t) => t.toLowerCase()));
  return parts.map((part, idx) =>
    lowerSet.has(part.toLowerCase()) ? (
      <mark
        key={idx}
        className="bg-accent/25 text-accent font-semibold rounded px-0.5"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function extractContextSnippet(
  fullText: string,
  lowerText: string,
  tokens: readonly string[]
): string | null {
  if (!fullText) return null;
  let firstIdx = -1;
  for (const token of tokens) {
    const idx = lowerText.indexOf(token);
    if (idx >= 0 && (firstIdx === -1 || idx < firstIdx)) {
      firstIdx = idx;
    }
  }
  if (firstIdx < 0) return null;

  const radius = 58;
  const start = Math.max(0, firstIdx - 36);
  const end = Math.min(fullText.length, firstIdx + radius + 36);
  const slice = fullText.slice(start, end).trim();
  return `${start > 0 ? '…' : ''}${slice}${end < fullText.length ? '…' : ''}`;
}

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
  const [scope, setScope] = useState<'all' | 'current'>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [fullIndex, setFullIndex] = useState<
    readonly SearchIndexEntry[] | null
  >(() => getCachedSearchIndex());
  const [indexLoading, setIndexLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    if (!isOpen) return;
    if (initialQuery) {
      setQuery(initialQuery);
    }
    setActiveIndex(0);

    const timer = setTimeout(() => {
      inputRef.current?.focus();
      if (initialQuery) {
        inputRef.current?.select();
      }
    }, 10);

    if (!fullIndex) {
      setIndexLoading(true);
      loadSearchIndex()
        .then((data) => {
          setFullIndex(data);
        })
        .catch(() => {
          // Fallback metadata search stays active
        })
        .finally(() => {
          setIndexLoading(false);
        });
    }

    return () => clearTimeout(timer);
  }, [isOpen, initialQuery, fullIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const totalAllDocs = useMemo(
    () =>
      vaults.reduce(
        (sum, v) => sum + (vaultMeta[v.name]?.files.length ?? 0),
        0
      ),
    [vaults, vaultMeta]
  );

  const currentVaultInfo =
    vaults.find((v) => v.name === currentVault) ?? vaults[0];
  const currentVaultCount = vaultMeta[currentVault]?.files.length ?? 0;

  // Build fallback entries from lightweight metadata before full search index resolves
  const fallbackEntries = useMemo<readonly SearchIndexEntry[]>(() => {
    if (fullIndex) return fullIndex;
    const list: SearchIndexEntry[] = [];
    for (const v of vaults) {
      const categories = vaultMeta[v.name]?.categories ?? [];
      for (const cat of categories) {
        for (const f of cat.files) {
          list.push({
            vault: v.name,
            vaultLabel: v.label,
            category: cat.name,
            categoryLabel: cat.label,
            slug: f.slug,
            title: f.title,
            publicPath: f.publicPath,
            headings: [],
            text: '',
          });
        }
      }
    }
    return list;
  }, [fullIndex, vaults, vaultMeta]);

  const tokens = useMemo(
    () =>
      deferredQuery
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t.length > 0),
    [deferredQuery]
  );

  const searchResults = useMemo<readonly RankedSearchResult[]>(() => {
    if (tokens.length === 0) return [];

    const source =
      scope === 'current'
        ? fallbackEntries.filter((e) => e.vault === currentVault)
        : fallbackEntries;

    const scored: RankedSearchResult[] = [];

    for (const entry of source) {
      const lowerTitle = entry.title.toLowerCase();
      const lowerCat = entry.categoryLabel.toLowerCase();
      const lowerVault = entry.vaultLabel.toLowerCase();
      const lowerText = entry.text ? entry.text.toLowerCase() : '';
      const headingTextsLower = entry.headings.map((h) => h.text.toLowerCase());

      let allMatched = true;
      for (const token of tokens) {
        const inTitle = lowerTitle.includes(token);
        const inCat = lowerCat.includes(token) || lowerVault.includes(token);
        const inHeadings = headingTextsLower.some((ht) => ht.includes(token));
        const inBody = lowerText.includes(token);
        if (!inTitle && !inCat && !inHeadings && !inBody) {
          allMatched = false;
          break;
        }
      }
      if (!allMatched) continue;

      let score = entry.vault === currentVault ? 6 : 0;
      const joinedQuery = tokens.join(' ');

      if (lowerTitle === joinedQuery) score += 150;
      else if (lowerTitle.startsWith(joinedQuery)) score += 100;
      else if (lowerTitle.includes(joinedQuery)) score += 70;

      for (const token of tokens) {
        if (lowerTitle.includes(token)) score += 35;
        if (lowerCat.includes(token)) score += 15;
      }

      const matchedHeadings = entry.headings
        .filter((h) => {
          const lh = h.text.toLowerCase();
          return tokens.some((t) => lh.includes(t));
        })
        .slice(0, 2);

      if (matchedHeadings.length > 0) {
        score += 28;
      }

      const needSnippet =
        lowerText.length > 0 && tokens.some((t) => lowerText.includes(t));
      const snippet = needSnippet
        ? extractContextSnippet(entry.text, lowerText, tokens)
        : null;
      if (snippet) score += 10;

      scored.push({
        key: `${entry.vault}:${entry.slug}`,
        vault: entry.vault,
        vaultLabel: entry.vaultLabel,
        categoryLabel: entry.categoryLabel,
        slug: entry.slug,
        title: entry.title,
        matchedHeadings,
        snippet,
        score,
      });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, MAX_RESULTS);
  }, [tokens, scope, fallbackEntries, currentVault]);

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
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border-2 border-gray-200 dark:border-white/15 bg-white dark:bg-[#111118] shadow-2xl overflow-hidden flex flex-col max-h-[min(82dvh,640px)]"
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-2.5 px-3.5 sm:px-4 py-3 border-b border-gray-200/80 dark:border-white/10">
          <HiMagnifyingGlass
            aria-hidden="true"
            className="w-5 h-5 text-accent shrink-0"
          />
          <input
            ref={inputRef}
            type="search"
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
            className="flex-1 min-w-0 bg-transparent text-base sm:text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
            >
              <HiXMark aria-hidden="true" className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="px-2 py-1 rounded-md text-[11px] font-mono font-semibold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-white/10 hover:text-gray-800 dark:hover:text-white transition-colors shrink-0"
          >
            Esc
          </button>
        </div>

        {/* Scope Filter Pills */}
        <div className="flex items-center justify-between gap-2 px-3.5 sm:px-4 py-2 bg-gray-50/80 dark:bg-[#0c0c12] border-b border-gray-200/70 dark:border-white/10 text-xs">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setScope('all')}
              aria-pressed={scope === 'all'}
              className={cn(
                'px-2.5 py-1 rounded-lg font-medium transition-colors shrink-0',
                scope === 'all'
                  ? 'bg-accent text-[var(--accent-foreground,#000)] font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200/60 dark:hover:bg-white/10'
              )}
            >
              All Vaults ({totalAllDocs})
            </button>
            {currentVaultInfo && (
              <button
                type="button"
                onClick={() => setScope('current')}
                aria-pressed={scope === 'current'}
                className={cn(
                  'px-2.5 py-1 rounded-lg font-medium transition-colors truncate max-w-[200px] sm:max-w-[260px]',
                  scope === 'current'
                    ? 'bg-accent text-[var(--accent-foreground,#000)] font-semibold'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200/60 dark:hover:bg-white/10'
                )}
              >
                {currentVaultInfo.label} ({currentVaultCount})
              </button>
            )}
          </div>
          {indexLoading && (
            <span className="text-[11px] font-mono text-gray-400 animate-pulse shrink-0">
              Indexing full text…
            </span>
          )}
        </div>

        {/* Results Body */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto p-2 sm:p-2.5 scrollbar-thin"
        >
          {tokens.length > 0 ? (
            searchResults.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1">
                  No matching documents found
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                  {scope === 'current'
                    ? `No matches inside "${currentVaultInfo?.label}".`
                    : `No matches for "${deferredQuery.trim()}" across all ${vaults.length} vaults.`}
                </p>
                {scope === 'current' && (
                  <button
                    type="button"
                    onClick={() => setScope('all')}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent/15 text-accent hover:bg-accent/25 transition-colors"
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
                      key={item.key}
                      data-nav-index={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={cn(
                        'group rounded-xl p-2.5 sm:p-3 transition-colors border',
                        isActive
                          ? 'bg-accent/10 border-accent/40'
                          : 'border-transparent hover:bg-gray-100/80 dark:hover:bg-white/5'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDoc(item.slug, {
                              vault: item.vault,
                              hash: item.matchedHeadings[0]?.slug,
                            });
                            onClose();
                          }}
                          className="flex-1 min-w-0 text-left focus-visible:outline-none"
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-mono text-gray-500 dark:text-gray-400 mb-1">
                            <VaultIconGlyph
                              vaultName={item.vault}
                              className="w-3.5 h-3.5 text-accent shrink-0"
                            />
                            <span className="truncate max-w-[150px] sm:max-w-[200px]">
                              {item.vaultLabel}
                            </span>
                            <span aria-hidden="true">/</span>
                            <span className="truncate">
                              {item.categoryLabel}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-gray-900 dark:text-white leading-snug">
                            {highlightMatches(item.title, tokens)}
                          </div>
                          {item.snippet && (
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed">
                              {highlightMatches(item.snippet, tokens)}
                            </p>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onSelectDoc(item.slug, {
                              vault: item.vault,
                              split: true,
                            });
                            onClose();
                          }}
                          aria-label={`Open ${item.title} in split view`}
                          title="Open in split view (⌘↵)"
                          className="hidden md:inline-flex p-1.5 rounded-lg text-gray-400 hover:text-accent hover:bg-accent/15 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity shrink-0"
                        >
                          <HiArrowsPointingOut
                            aria-hidden="true"
                            className="w-4 h-4"
                          />
                        </button>
                      </div>

                      {item.matchedHeadings.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.matchedHeadings.map((h) => (
                            <button
                              key={`${item.key}-${h.slug}`}
                              type="button"
                              onClick={() => {
                                onSelectDoc(item.slug, {
                                  vault: item.vault,
                                  hash: h.slug,
                                });
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-accent/15 hover:text-accent transition-colors max-w-full"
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
                  <div className="px-2.5 mb-1.5 flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    <HiClock aria-hidden="true" className="w-3.5 h-3.5" />
                    Recent Documents
                  </div>
                  <div className="space-y-0.5">
                    {recentDocs.map((doc, idx) => {
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={`recent-${doc.vault}:${doc.slug}`}
                          type="button"
                          data-nav-index={idx}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => {
                            onSelectDoc(doc.slug, { vault: doc.vault });
                            onClose();
                          }}
                          className={cn(
                            'w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-left transition-colors',
                            isActive
                              ? 'bg-accent/15 text-accent'
                              : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5'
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
                            <div className="text-[11px] font-mono text-gray-400 dark:text-gray-500 truncate">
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
                <div className="px-2.5 mb-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                  Switch Knowledge Vault
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {vaults.map((v, vIdx) => {
                    const navIdx = recentDocs.length + vIdx;
                    const isActive = navIdx === activeIndex;
                    const count = vaultMeta[v.name]?.files.length ?? 0;

                    return (
                      <button
                        key={v.name}
                        type="button"
                        data-nav-index={navIdx}
                        onMouseEnter={() => setActiveIndex(navIdx)}
                        onClick={() => {
                          onSelectVault(v.name);
                          onClose();
                        }}
                        className={cn(
                          'px-3 py-2 rounded-xl flex items-center gap-2.5 text-left transition-colors',
                          isActive
                            ? 'bg-accent/15 text-accent'
                            : v.name === currentVault
                              ? 'bg-gray-100/80 dark:bg-white/5 text-gray-900 dark:text-white'
                              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5'
                        )}
                      >
                        <span className="w-7 h-7 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                          <VaultIconGlyph
                            vaultName={v.name}
                            className="w-4 h-4"
                          />
                        </span>
                        <span className="flex-1 text-xs font-semibold truncate">
                          {v.label}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-gray-400 dark:text-gray-500 shrink-0">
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
        <div className="hidden sm:flex items-center justify-between px-4 py-2 border-t border-gray-200/80 dark:border-white/10 bg-gray-50/80 dark:bg-[#0c0c12] text-[11px] font-mono text-gray-400 dark:text-gray-500">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>⌘↵ Split View</span>
          </div>
          <span>
            {vaults.length} vaults · {totalAllDocs} docs
          </span>
        </div>
      </div>
    </div>
  );
}
