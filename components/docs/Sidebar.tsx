'use client';

import {
  memo,
  useState,
  useMemo,
  useEffect,
  useRef,
  useCallback,
  useDeferredValue,
  useId,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { cn } from '@/lib/utils';
import type {
  InterviewMetaCategory,
  PreprocessedSearchRecord,
  VaultInfo,
} from '@/types';
import {
  DEFAULT_VAULT,
  DOCS_STORAGE_KEYS,
  tokenizeSearchQuery,
} from '@/lib/docs';
import {
  getCachedVaultSearchShard,
  loadVaultSearchShard,
} from '@/lib/docs/content-loader';
import { useSidebarTooltip } from '@/lib/docs/hooks/useSidebarTooltip';
import { useSidebarTreeNavigation } from '@/lib/docs/hooks/useSidebarTreeNavigation';
import { SidebarItem } from './SidebarItem';
import { SidebarCategoryNode } from './SidebarCategoryNode';
import { SidebarTooltip } from './SidebarTooltip';
import { VaultPicker } from './VaultPicker';
import {
  HiChevronDoubleDown,
  HiChevronDoubleUp,
  HiMagnifyingGlass,
  HiXMark,
  HiViewfinderCircle,
  HiStar,
  HiOutlineStar,
} from 'react-icons/hi2';

const EMPTY_TOKENS: readonly string[] = [];

interface SidebarProps {
  readonly categories: readonly InterviewMetaCategory[];
  readonly selectedSlug: string;
  readonly onSelect: (slug: string, options?: { split?: boolean }) => void;
  readonly onToggleSplit?: (slug: string) => void;
  readonly openTabs?: ReadonlySet<string>;
  readonly splitSlug?: string | null;
  readonly canShowSplit?: boolean;
  readonly isResizing?: boolean;
  readonly focusTreeTrigger?: number;
  readonly vaults?: readonly VaultInfo[];
  readonly currentVault?: string;
  readonly vaultDocCounts?: Readonly<Record<string, number>>;
  readonly onVaultChange?: (vault: string) => void;
  readonly highlightedMap?: Readonly<Record<string, boolean>>;
  readonly onToggleHighlightFolder?: (categoryName: string) => void;
  readonly onOpenGlobalSearch?: (initialQuery?: string) => void;
}

export const Sidebar = memo(function Sidebar({
  categories,
  selectedSlug,
  onSelect,
  onToggleSplit,
  openTabs,
  splitSlug = null,
  canShowSplit = false,
  isResizing = false,
  focusTreeTrigger = 0,
  vaults,
  currentVault = DEFAULT_VAULT,
  vaultDocCounts,
  onVaultChange,
  highlightedMap: externalHighlightedMap,
  onToggleHighlightFolder,
  onOpenGlobalSearch,
}: SidebarProps) {
  const instanceId = useId();
  const tooltipId = `${instanceId}-tooltip`;

  // Per-vault persisted expanded folders map: vault -> { categoryName: true }
  const [expandedByVault, setExpandedByVault] = useState<
    Record<string, Record<string, boolean>>
  >(() => {
    const activeCat = categories.find((c) =>
      c.files.some((f) => f.slug === selectedSlug)
    );
    return activeCat ? { [currentVault]: { [activeCat.name]: true } } : {};
  });
  const expandedHydratedRef = useRef(false);

  const [locateTrigger, setLocateTrigger] = useState(0);
  const [locatePulseSlug, setLocatePulseSlug] = useState<string | null>(null);
  const locatePulseTimerRef = useRef<number | null>(null);

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [internalHighlightedMap, setInternalHighlightedMap] = useState<
    Record<string, boolean>
  >({});
  const [showHighlightedOnly, setShowHighlightedOnly] = useState(false);
  const [vaultShard, setVaultShard] = useState<
    readonly PreprocessedSearchRecord[] | null
  >(() => getCachedVaultSearchShard(currentVault) ?? null);

  const sidebarRootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const treeScrollRef = useRef<HTMLDivElement>(null);
  const currentVaultRef = useRef(currentVault);

  const highlightedMap = externalHighlightedMap ?? internalHighlightedMap;

  const validCategoryNames = useMemo(
    () => new Set(categories.map((c) => c.name)),
    [categories]
  );

  // Hydrate per-vault expanded folders from localStorage once on mount
  useEffect(() => {
    if (expandedHydratedRef.current) return;
    expandedHydratedRef.current = true;

    try {
      const raw = window.localStorage.getItem(
        DOCS_STORAGE_KEYS.sidebarExpanded
      );
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const hydrated: Record<string, Record<string, boolean>> = {};
          for (const [vKey, list] of Object.entries(
            parsed as Record<string, unknown>
          )) {
            if (!Array.isArray(list)) continue;
            const map: Record<string, boolean> = {};
            for (const name of list) {
              if (typeof name === 'string') map[name] = true;
            }
            hydrated[vKey] = map;
          }
          setExpandedByVault((prev) => {
            const activeCat = categories.find((c) =>
              c.files.some((f) => f.slug === selectedSlug)
            );
            const currentMap = hydrated[currentVault] ?? prev[currentVault];
            return {
              ...hydrated,
              ...(currentMap || activeCat
                ? {
                    [currentVault]: {
                      ...(currentMap ?? {}),
                      ...(activeCat ? { [activeCat.name]: true } : {}),
                    },
                  }
                : {}),
            };
          });
        }
      }
    } catch {
      // Ignore storage read errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hydrate highlighted folders from localStorage on mount if uncontrolled
  useEffect(() => {
    if (externalHighlightedMap !== undefined) return;
    try {
      const raw = window.localStorage.getItem(
        DOCS_STORAGE_KEYS.highlightedFolders
      );
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          setInternalHighlightedMap(parsed as Record<string, boolean>);
        }
      }
    } catch {
      // Ignore storage errors in private browsing / restricted environments
    }
  }, [externalHighlightedMap]);

  const persistExpandedByVault = useCallback(
    (next: Record<string, Record<string, boolean>>) => {
      try {
        const serialized: Record<string, string[]> = {};
        for (const [vKey, map] of Object.entries(next)) {
          serialized[vKey] = Object.entries(map)
            .filter(([, open]) => open)
            .map(([name]) => name);
        }
        window.localStorage.setItem(
          DOCS_STORAGE_KEYS.sidebarExpanded,
          JSON.stringify(serialized)
        );
      } catch {
        // Ignore storage write errors
      }
    },
    []
  );

  const updateCurrentVaultExpanded = useCallback(
    (updater: (prev: Record<string, boolean>) => Record<string, boolean>) => {
      setExpandedByVault((prev) => {
        const currentRaw = prev[currentVault] ?? {};
        const pruned: Record<string, boolean> = {};
        for (const [name, isOpen] of Object.entries(currentRaw)) {
          if (isOpen && validCategoryNames.has(name)) {
            pruned[name] = true;
          }
        }
        const nextForVault = updater(pruned);
        const nextAll = { ...prev, [currentVault]: nextForVault };
        persistExpandedByVault(nextAll);
        return nextAll;
      });
    },
    [currentVault, validCategoryNames, persistExpandedByVault]
  );

  const expanded = useMemo(() => {
    const saved = expandedByVault[currentVault];
    if (saved) return saved;
    const activeCat = categories.find((c) =>
      c.files.some((f) => f.slug === selectedSlug)
    );
    return activeCat ? { [activeCat.name]: true } : {};
  }, [expandedByVault, currentVault, categories, selectedSlug]);

  const makeFolderKey = useCallback(
    (categoryName: string) => `${currentVault}:${categoryName}`,
    [currentVault]
  );

  const isFolderHighlighted = useCallback(
    (categoryName: string) =>
      Boolean(
        highlightedMap[makeFolderKey(categoryName)] ||
        highlightedMap[categoryName]
      ),
    [highlightedMap, makeFolderKey]
  );

  // Reset local filter query, stale highlight-only filter, shard cache & scroll top on vault switch
  useEffect(() => {
    currentVaultRef.current = currentVault;
    setQuery('');
    setVaultShard(getCachedVaultSearchShard(currentVault) ?? null);
    treeScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' });
    const hasHighlightedInVault = categories.some((c) =>
      Boolean(
        highlightedMap[`${currentVault}:${c.name}`] || highlightedMap[c.name]
      )
    );
    if (!hasHighlightedInVault) {
      setShowHighlightedOnly(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentVault]);

  useEffect(() => {
    return () => {
      if (locatePulseTimerRef.current !== null) {
        window.clearTimeout(locatePulseTimerRef.current);
      }
    };
  }, []);

  const ensureFullTextIndex = useCallback(() => {
    const cached = getCachedVaultSearchShard(currentVault);
    if (cached) {
      setVaultShard((prev) => (prev === cached ? prev : cached));
      return;
    }
    const targetVault = currentVault;
    loadVaultSearchShard(targetVault)
      .then((records) => {
        if (currentVaultRef.current === targetVault) {
          setVaultShard(records);
        }
      })
      .catch(() => {
        // Metadata filtering remains active
      });
  }, [currentVault]);

  const toggleHighlightFolder = useCallback(
    (categoryName: string, e?: ReactMouseEvent) => {
      e?.stopPropagation();
      if (onToggleHighlightFolder) {
        onToggleHighlightFolder(categoryName);
        return;
      }
      const key = makeFolderKey(categoryName);
      setInternalHighlightedMap((prev) => {
        const currentlyOn = Boolean(prev[key] || prev[categoryName]);
        const next = { ...prev, [key]: !currentlyOn };
        if (categoryName in next) {
          delete next[categoryName];
        }
        try {
          window.localStorage.setItem(
            DOCS_STORAGE_KEYS.highlightedFolders,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage write errors
        }
        return next;
      });
    },
    [makeFolderKey, onToggleHighlightFolder]
  );

  const toggleCategory = useCallback(
    (name: string) => {
      updateCurrentVaultExpanded((prev) => ({ ...prev, [name]: !prev[name] }));
    },
    [updateCurrentVaultExpanded]
  );

  const expandAll = useCallback(() => {
    updateCurrentVaultExpanded(() => {
      const next: Record<string, boolean> = {};
      for (const c of categories) {
        next[c.name] = true;
      }
      return next;
    });
  }, [categories, updateCurrentVaultExpanded]);

  const collapseAll = useCallback(() => {
    updateCurrentVaultExpanded(() => ({}));
  }, [updateCurrentVaultExpanded]);

  // Auto-expand the category containing the selected file when selection changes
  useEffect(() => {
    const selectedCategory = categories.find((c) =>
      c.files.some((f) => f.slug === selectedSlug)
    );
    if (!selectedCategory) return;
    setExpandedByVault((prev) => {
      const currentMap = prev[currentVault];
      if (currentMap && currentMap[selectedCategory.name]) return prev;
      const nextForVault = {
        ...(currentMap ?? {}),
        [selectedCategory.name]: true,
      };
      const nextAll = { ...prev, [currentVault]: nextForVault };
      if (expandedHydratedRef.current) {
        persistExpandedByVault(nextAll);
      }
      return nextAll;
    });
  }, [selectedSlug, categories, currentVault, persistExpandedByVault]);

  const isSearching = deferredQuery.trim().length > 0;
  const highlightTokens = useMemo(
    () => (isSearching ? tokenizeSearchQuery(deferredQuery) : EMPTY_TOKENS),
    [isSearching, deferredQuery]
  );

  const vaultTextLookup = useMemo(() => {
    if (!vaultShard) return null;
    const map = new Map<string, string>();
    for (const entry of vaultShard) {
      const headingsLower =
        entry.headings.length > 0
          ? entry.headings.map((h) => h.lowerText).join(' ')
          : '';
      map.set(
        entry.slug,
        headingsLower ? `${headingsLower} ${entry.lowerText}` : entry.lowerText
      );
    }
    return map;
  }, [vaultShard]);

  const highlightedCount = useMemo(
    () => categories.filter((c) => isFolderHighlighted(c.name)).length,
    [categories, isFolderHighlighted]
  );

  const filterCategoriesByQuery = useCallback(
    (rawQuery: string) => {
      const base = showHighlightedOnly
        ? categories.filter((c) => isFolderHighlighted(c.name))
        : categories;

      const lowerQuery = rawQuery.trim().toLowerCase();
      if (!lowerQuery) return base;

      return base
        .map((category) => {
          const categoryMatches = category.label
            .toLowerCase()
            .includes(lowerQuery);
          return {
            ...category,
            files: category.files.filter(
              (f) =>
                categoryMatches ||
                f.title.toLowerCase().includes(lowerQuery) ||
                Boolean(vaultTextLookup?.get(f.slug)?.includes(lowerQuery))
            ),
          };
        })
        .filter((category) => category.files.length > 0);
    },
    [categories, showHighlightedOnly, isFolderHighlighted, vaultTextLookup]
  );

  const filteredCategories = useMemo(
    () => filterCategoriesByQuery(deferredQuery),
    [filterCategoriesByQuery, deferredQuery]
  );

  const contentOnlyMatchSlugs = useMemo(() => {
    if (!isSearching) return null;
    const lowerQuery = deferredQuery.trim().toLowerCase();
    const set = new Set<string>();
    for (const category of filteredCategories) {
      const catMatches = category.label.toLowerCase().includes(lowerQuery);
      for (const f of category.files) {
        if (!catMatches && !f.title.toLowerCase().includes(lowerQuery)) {
          set.add(f.slug);
        }
      }
    }
    return set;
  }, [isSearching, deferredQuery, filteredCategories]);

  const pinnedHighlightedCategories = useMemo(
    () =>
      !isSearching && !showHighlightedOnly
        ? categories.filter((c) => isFolderHighlighted(c.name))
        : [],
    [categories, isSearching, showHighlightedOnly, isFolderHighlighted]
  );

  const mainCategories = useMemo(
    () =>
      filteredCategories.filter(
        (cat) =>
          pinnedHighlightedCategories.length === 0 ||
          !isFolderHighlighted(cat.name)
      ),
    [filteredCategories, pinnedHighlightedCategories, isFolderHighlighted]
  );

  const isFlatSingleCategory =
    filteredCategories.length === 1 &&
    !isSearching &&
    !showHighlightedOnly &&
    categories.length === 1;

  const totalResults = useMemo(
    () =>
      isSearching || showHighlightedOnly
        ? filteredCategories.reduce((sum, c) => sum + c.files.length, 0)
        : categories.reduce((sum, c) => sum + c.files.length, 0),
    [filteredCategories, categories, isSearching, showHighlightedOnly]
  );

  const visibleFolders = useMemo(
    () => [...pinnedHighlightedCategories, ...mainCategories],
    [pinnedHighlightedCategories, mainCategories]
  );
  const allVisibleExpanded =
    visibleFolders.length > 0 &&
    visibleFolders.every((c) => Boolean(expanded[c.name]));
  const noneVisibleExpanded = visibleFolders.every((c) => !expanded[c.name]);

  const {
    activeTooltip,
    portalContainer,
    scheduleTooltip,
    scheduleCloseTooltip,
    dismissTooltip,
  } = useSidebarTooltip({
    tooltipId,
    sidebarRootRef,
    treeScrollRef,
    isResizing,
    isSearching,
    highlightTokens,
    currentVault,
    query,
  });

  const {
    visibleNodes,
    activeFocusKey,
    setFocusedNodeKey,
    registerNodeRef,
    focusNodeByKey,
    handleTreeNodeKeyDown,
  } = useSidebarTreeNavigation({
    categories,
    pinnedHighlightedCategories,
    mainCategories,
    isFlatSingleCategory,
    isSearching,
    queryLength: query.length,
    showHighlightedOnly,
    expanded,
    selectedSlug,
    canShowSplit,
    focusTreeTrigger,
    searchInputRef,
    isFolderHighlighted,
    toggleHighlightFolder,
    updateCurrentVaultExpanded,
    onSelect,
  });

  const handleLocateActiveFile = useCallback(() => {
    const selectedCategory = categories.find((c) =>
      c.files.some((f) => f.slug === selectedSlug)
    );
    if (!selectedCategory) return;

    if (query.trim().length > 0) {
      setQuery('');
    }
    if (showHighlightedOnly && !isFolderHighlighted(selectedCategory.name)) {
      setShowHighlightedOnly(false);
    }

    updateCurrentVaultExpanded((prev) => ({
      ...prev,
      [selectedCategory.name]: true,
    }));
    setLocateTrigger((prev) => prev + 1);

    if (selectedSlug) {
      setLocatePulseSlug(selectedSlug);
      if (locatePulseTimerRef.current !== null) {
        window.clearTimeout(locatePulseTimerRef.current);
      }
      locatePulseTimerRef.current = window.setTimeout(() => {
        locatePulseTimerRef.current = null;
        setLocatePulseSlug(null);
      }, 900);
    }
  }, [
    categories,
    selectedSlug,
    query,
    showHighlightedOnly,
    isFolderHighlighted,
    updateCurrentVaultExpanded,
  ]);

  const activeTooltipNodeKey = activeTooltip?.nodeKey ?? null;
  const activeTooltipId = activeTooltip?.id;

  const fullCountLabel = isSearching
    ? `${totalResults} match${totalResults !== 1 ? 'es' : ''}`
    : showHighlightedOnly
      ? `${filteredCategories.length} pinned · ${totalResults} docs`
      : `${categories.length} folders · ${totalResults} docs`;

  const compactCountLabel = isSearching
    ? `${totalResults} match${totalResults !== 1 ? 'es' : ''}`
    : `${totalResults} docs`;

  const disableExpandAll =
    isSearching || isFlatSingleCategory || allVisibleExpanded;
  const disableCollapseAll =
    isSearching || isFlatSingleCategory || noneVisibleExpanded;

  return (
    <div
      ref={sidebarRootRef}
      className="@container/sidebar min-w-0 overflow-x-hidden flex flex-col h-full bg-[var(--docs-chrome-bg)]"
    >
      {/* Fixed Top Controls: Vault + Search + Actions */}
      <div className="p-3 border-b border-[var(--docs-border)] space-y-2.5 shrink-0">
        {vaults && vaults.length > 1 && onVaultChange && (
          <VaultPicker
            vaults={vaults}
            currentVault={currentVault}
            vaultDocCounts={vaultDocCounts}
            onChange={onVaultChange}
          />
        )}

        {/* Search input */}
        <div className="relative">
          <HiMagnifyingGlass
            aria-hidden="true"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--docs-muted-fg)] pointer-events-none"
          />
          <input
            ref={searchInputRef}
            type="search"
            name="docs-search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onFocus={ensureFullTextIndex}
            onChange={(e) => {
              ensureFullTextIndex();
              setQuery(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.keyCode === 229) return;
              if (e.key === 'Escape') {
                e.stopPropagation();
                if (query.length > 0) {
                  setQuery('');
                } else {
                  searchInputRef.current?.blur();
                }
              } else if (e.key === 'ArrowDown') {
                const firstFile =
                  visibleNodes.find((n) => n.kind === 'file') ??
                  visibleNodes[0];
                if (firstFile) {
                  e.preventDefault();
                  focusNodeByKey(firstFile.key);
                }
              } else if (e.key === 'Enter') {
                const trimmed = query.trim();
                if (!trimmed) return;
                const liveMatches = filterCategoriesByQuery(trimmed);
                const firstMatch = liveMatches[0]?.files[0];
                if (firstMatch) {
                  e.preventDefault();
                  const wantsSplit = Boolean(
                    canShowSplit && (e.metaKey || e.ctrlKey)
                  );
                  onSelect(
                    firstMatch.slug,
                    wantsSplit ? { split: true } : undefined
                  );
                } else if (onOpenGlobalSearch) {
                  e.preventDefault();
                  onOpenGlobalSearch(trimmed);
                }
              }
            }}
            placeholder="Filter vault…"
            aria-label="Filter files in current vault"
            className={cn(
              'w-full pl-8 py-2 lg:py-1.5 text-base lg:text-xs rounded-md [&::-webkit-search-cancel-button]:hidden',
              query.length > 0
                ? 'pr-8'
                : onOpenGlobalSearch
                  ? 'pr-10 @[235px]/sidebar:pr-14'
                  : 'pr-3',
              'bg-[var(--docs-canvas-bg)]',
              'border border-[var(--docs-border)]',
              'text-[var(--docs-heading-fg)]',
              'placeholder-[var(--docs-muted-fg)]',
              'focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent',
              'transition-colors duration-200'
            )}
          />
          {query.length > 0 ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded transition-colors"
            >
              <HiXMark aria-hidden="true" className="w-4 h-4" />
            </button>
          ) : onOpenGlobalSearch ? (
            <button
              type="button"
              onClick={() => onOpenGlobalSearch()}
              title="Global search across all vaults (⌘K)"
              className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[var(--docs-muted-fg)] bg-black/[0.05] dark:bg-white/10 hover:text-accent hover:border-accent/50 rounded border border-[var(--docs-border)] absolute right-2 top-1/2 -translate-y-1/2 transition-colors"
            >
              <span className="hidden @[235px]/sidebar:inline">All&nbsp;</span>
              ⌘K
            </button>
          ) : null}
        </div>

        {/* Explorer Header + Quick Actions */}
        <div className="flex items-center justify-between gap-1 px-0.5 pt-0.5 min-w-0">
          <span
            aria-live="polite"
            title={fullCountLabel}
            className="min-w-0 truncate whitespace-nowrap text-[10.5px] font-mono tabular-nums font-medium text-[var(--docs-muted-fg)]"
          >
            <span className="hidden @[260px]/sidebar:inline">
              {fullCountLabel}
            </span>
            <span className="@[260px]/sidebar:hidden">{compactCountLabel}</span>
          </span>

          <div className="flex items-center gap-0.5 @[290px]/sidebar:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowHighlightedOnly((prev) => !prev)}
              aria-pressed={showHighlightedOnly}
              className={cn(
                'px-2 py-1.5 lg:px-1.5 lg:py-1 rounded text-[11px] font-mono inline-flex items-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                showHighlightedOnly
                  ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40'
                  : highlightedCount > 0
                    ? 'text-amber-500 dark:text-amber-400 hover:bg-amber-500/10'
                    : 'text-[var(--docs-muted-fg)] hover:text-amber-500 hover:bg-black/[0.04] dark:hover:bg-white/5'
              )}
              title={
                showHighlightedOnly
                  ? 'Show all folders'
                  : 'Filter by highlighted folders only'
              }
              aria-label="Filter highlighted folders"
            >
              {showHighlightedOnly || highlightedCount > 0 ? (
                <HiStar aria-hidden="true" className="w-3.5 h-3.5" />
              ) : (
                <HiOutlineStar aria-hidden="true" className="w-3.5 h-3.5" />
              )}
              {highlightedCount > 0 && <span>{highlightedCount}</span>}
            </button>
            <button
              type="button"
              onClick={expandAll}
              disabled={disableExpandAll}
              aria-label="Expand all folders"
              className={cn(
                'p-2 lg:p-1 rounded text-[var(--docs-muted-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
                disableExpandAll
                  ? 'opacity-35 cursor-not-allowed'
                  : 'hover:text-accent hover:bg-black/[0.04] dark:hover:bg-white/5'
              )}
              title={
                isSearching
                  ? 'All matching folders are expanded during search'
                  : isFlatSingleCategory
                    ? 'No nested folders in this vault'
                    : allVisibleExpanded
                      ? 'All folders are already expanded'
                      : 'Expand all folders'
              }
            >
              <HiChevronDoubleDown aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={collapseAll}
              disabled={disableCollapseAll}
              aria-label="Collapse all folders"
              className={cn(
                'p-2 lg:p-1 rounded text-[var(--docs-muted-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
                disableCollapseAll
                  ? 'opacity-35 cursor-not-allowed'
                  : 'hover:text-accent hover:bg-black/[0.04] dark:hover:bg-white/5'
              )}
              title={
                isSearching
                  ? 'Clear filter to collapse folders'
                  : isFlatSingleCategory
                    ? 'No nested folders in this vault'
                    : noneVisibleExpanded
                      ? 'All folders are already collapsed'
                      : 'Collapse all folders'
              }
            >
              <HiChevronDoubleUp aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleLocateActiveFile}
              disabled={!selectedSlug}
              aria-label="Locate active file"
              className={cn(
                'p-2 lg:p-1 rounded text-[var(--docs-muted-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
                !selectedSlug
                  ? 'opacity-35 cursor-not-allowed'
                  : 'hover:text-accent hover:bg-black/[0.04] dark:hover:bg-white/5'
              )}
              title="Locate active file"
            >
              <HiViewfinderCircle aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable File Tree */}
      <div
        ref={treeScrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden p-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] scrollbar-thin"
      >
        {isSearching && totalResults === 0 && (
          <div className="py-8 px-4 text-center space-y-2.5">
            <p className="text-xs text-[var(--docs-muted-fg)]">
              No matching documents in this vault for &ldquo;
              {deferredQuery.trim()}&rdquo;.
            </p>
            <div className="flex flex-col items-center gap-2">
              {onOpenGlobalSearch && (
                <button
                  type="button"
                  onClick={() => onOpenGlobalSearch(query.trim())}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md bg-accent text-[var(--accent-foreground,#000)] hover:opacity-90 transition-opacity"
                >
                  Search across all vaults
                </button>
              )}
              <button
                type="button"
                onClick={() => setQuery('')}
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-accent/15 text-accent hover:bg-accent/25 transition-colors"
              >
                Clear filter
              </button>
            </div>
          </div>
        )}

        {!isSearching &&
          showHighlightedOnly &&
          filteredCategories.length === 0 && (
            <div className="py-8 px-4 text-center">
              <HiOutlineStar className="w-6 h-6 mx-auto mb-2 text-amber-500/70" />
              <p className="text-xs font-medium text-[var(--docs-heading-fg)] mb-1">
                No highlighted folders yet
              </p>
              <p className="text-[11px] text-[var(--docs-muted-fg)] mb-3">
                Tap or click the ★ icon on any folder to highlight and pin it to
                the top.
              </p>
              <button
                type="button"
                onClick={() => setShowHighlightedOnly(false)}
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-accent/15 text-accent hover:bg-accent/25 transition-colors"
              >
                Show all folders
              </button>
            </div>
          )}

        <nav aria-label="Vault navigation">
          <div role="tree" aria-label="Vault files">
            {/* Pinned Highlighted Folders Section */}
            {pinnedHighlightedCategories.length > 0 && (
              <div className="mb-3 pb-2.5 border-b border-[var(--docs-border)]">
                <div className="flex items-center justify-between px-1.5 mb-1.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 truncate">
                    <HiStar className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      Highlighted ({pinnedHighlightedCategories.length})
                    </span>
                  </span>
                </div>
                <div className="space-y-0.5">
                  {pinnedHighlightedCategories.map((cat) => (
                    <SidebarCategoryNode
                      key={`pinned:folder:${cat.name}`}
                      category={cat}
                      section="pinned"
                      instanceId={instanceId}
                      currentVault={currentVault}
                      isExpanded={
                        isSearching ? true : Boolean(expanded[cat.name])
                      }
                      isHighlighted={isFolderHighlighted(cat.name)}
                      selectedSlug={selectedSlug}
                      splitSlug={splitSlug}
                      openTabs={openTabs}
                      canShowSplit={canShowSplit}
                      highlightTokens={highlightTokens}
                      contentOnlyMatchSlugs={contentOnlyMatchSlugs}
                      locateTrigger={locateTrigger}
                      locatePulseSlug={locatePulseSlug}
                      activeFocusKey={activeFocusKey}
                      activeTooltipNodeKey={activeTooltipNodeKey}
                      activeTooltipId={activeTooltipId}
                      onToggleCategory={toggleCategory}
                      onToggleHighlightFolder={toggleHighlightFolder}
                      onSelect={onSelect}
                      onToggleSplit={onToggleSplit}
                      onTreeFocus={setFocusedNodeKey}
                      onTreeKeyDown={handleTreeNodeKeyDown}
                      onRegisterRef={registerNodeRef}
                      onScheduleTooltip={scheduleTooltip}
                      onScheduleCloseTooltip={scheduleCloseTooltip}
                      onDismissTooltip={dismissTooltip}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-0.5">
              {isFlatSingleCategory && mainCategories[0] ? (
                <div className="space-y-0.5">
                  {mainCategories[0].files.map((file) => {
                    const nodeKey = `flat:file:${file.slug}`;
                    return (
                      <SidebarItem
                        key={nodeKey}
                        nodeKey={nodeKey}
                        file={file}
                        vaultName={currentVault}
                        isSelected={file.slug === selectedSlug}
                        isSplit={Boolean(splitSlug && file.slug === splitSlug)}
                        isOpenTab={Boolean(openTabs?.has(file.slug))}
                        canShowSplit={canShowSplit}
                        highlightTokens={highlightTokens}
                        matchedInContent={Boolean(
                          contentOnlyMatchSlugs?.has(file.slug)
                        )}
                        locateTrigger={locateTrigger}
                        locatePulse={locatePulseSlug === file.slug}
                        tabIndex={activeFocusKey === nodeKey ? 0 : -1}
                        ariaLevel={1}
                        describedById={
                          activeTooltipNodeKey === nodeKey
                            ? activeTooltipId
                            : undefined
                        }
                        onSelect={onSelect}
                        onToggleSplit={onToggleSplit}
                        onTreeFocus={setFocusedNodeKey}
                        onTreeKeyDown={handleTreeNodeKeyDown}
                        onRegisterRef={registerNodeRef}
                        onScheduleTooltip={scheduleTooltip}
                        onScheduleCloseTooltip={scheduleCloseTooltip}
                        onDismissTooltip={dismissTooltip}
                      />
                    );
                  })}
                </div>
              ) : (
                mainCategories.map((category) => (
                  <SidebarCategoryNode
                    key={`main:folder:${category.name}`}
                    category={category}
                    section="main"
                    instanceId={instanceId}
                    currentVault={currentVault}
                    isExpanded={
                      isSearching ? true : Boolean(expanded[category.name])
                    }
                    isHighlighted={isFolderHighlighted(category.name)}
                    selectedSlug={selectedSlug}
                    splitSlug={splitSlug}
                    openTabs={openTabs}
                    canShowSplit={canShowSplit}
                    highlightTokens={highlightTokens}
                    contentOnlyMatchSlugs={contentOnlyMatchSlugs}
                    locateTrigger={locateTrigger}
                    locatePulseSlug={locatePulseSlug}
                    activeFocusKey={activeFocusKey}
                    activeTooltipNodeKey={activeTooltipNodeKey}
                    activeTooltipId={activeTooltipId}
                    onToggleCategory={toggleCategory}
                    onToggleHighlightFolder={toggleHighlightFolder}
                    onSelect={onSelect}
                    onToggleSplit={onToggleSplit}
                    onTreeFocus={setFocusedNodeKey}
                    onTreeKeyDown={handleTreeNodeKeyDown}
                    onRegisterRef={registerNodeRef}
                    onScheduleTooltip={scheduleTooltip}
                    onScheduleCloseTooltip={scheduleCloseTooltip}
                    onDismissTooltip={dismissTooltip}
                  />
                ))
              )}
            </div>
          </div>
        </nav>
      </div>

      <SidebarTooltip
        tooltip={activeTooltip}
        portalContainer={portalContainer}
      />
    </div>
  );
});
