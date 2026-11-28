'use client';

import {
  useState,
  useMemo,
  useEffect,
  useRef,
  useCallback,
  useDeferredValue,
} from 'react';
import { cn } from '@/lib/utils';
import type {
  InterviewMetaCategory,
  SearchIndexEntry,
  VaultInfo,
} from '@/types';
import { getCachedSearchIndex, loadSearchIndex } from '@/lib/docs';
import { SidebarItem } from './SidebarItem';
import { VaultPicker } from './VaultPicker';
import {
  HiChevronDown,
  HiChevronRight,
  HiFolder,
  HiFolderOpen,
  HiMagnifyingGlass,
  HiXMark,
  HiMapPin,
  HiMinus,
  HiBars3BottomLeft,
  HiStar,
  HiOutlineStar,
} from 'react-icons/hi2';

const HIGHLIGHTED_FOLDERS_STORAGE_KEY = 'docs-highlighted-folders-v1';

interface SidebarProps {
  readonly categories: readonly InterviewMetaCategory[];
  readonly selectedSlug: string;
  readonly onSelect: (slug: string) => void;
  readonly vaults?: readonly VaultInfo[];
  readonly currentVault?: string;
  readonly vaultDocCounts?: Readonly<Record<string, number>>;
  readonly onVaultChange?: (vault: string) => void;
  readonly highlightedMap?: Readonly<Record<string, boolean>>;
  readonly onToggleHighlightFolder?: (categoryName: string) => void;
  readonly onOpenGlobalSearch?: (initialQuery?: string) => void;
}

export function Sidebar({
  categories,
  selectedSlug,
  onSelect,
  vaults,
  currentVault = 'interviews',
  vaultDocCounts,
  onVaultChange,
  highlightedMap: externalHighlightedMap,
  onToggleHighlightFolder,
  onOpenGlobalSearch,
}: SidebarProps) {
  // Default: ONLY expand the category that contains the active file!
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const activeCat = categories.find((c) =>
      c.files.some((f) => f.slug === selectedSlug)
    );
    return activeCat ? { [activeCat.name]: true } : {};
  });
  const [locateTrigger, setLocateTrigger] = useState(0);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [internalHighlightedMap, setInternalHighlightedMap] = useState<
    Record<string, boolean>
  >({});
  const [showHighlightedOnly, setShowHighlightedOnly] = useState(false);
  const [searchIndex, setSearchIndex] = useState<
    readonly SearchIndexEntry[] | null
  >(() => getCachedSearchIndex());
  const searchInputRef = useRef<HTMLInputElement>(null);
  const treeScrollRef = useRef<HTMLDivElement>(null);

  const highlightedMap = externalHighlightedMap ?? internalHighlightedMap;

  // Hydrate highlighted folders from localStorage on mount if uncontrolled
  useEffect(() => {
    if (externalHighlightedMap !== undefined) return;
    try {
      const raw = window.localStorage.getItem(HIGHLIGHTED_FOLDERS_STORAGE_KEY);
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

  // Reset local filter query and scroll top when switching vaults
  useEffect(() => {
    setQuery('');
    treeScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [currentVault]);

  const ensureFullTextIndex = useCallback(() => {
    if (searchIndex) return;
    loadSearchIndex()
      .then((data) => setSearchIndex(data))
      .catch(() => {
        // Metadata filtering remains active
      });
  }, [searchIndex]);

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

  const toggleHighlightFolder = useCallback(
    (categoryName: string, e: React.MouseEvent) => {
      e.stopPropagation();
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
            HIGHLIGHTED_FOLDERS_STORAGE_KEY,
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

  const toggleCategory = (name: string) => {
    setExpanded((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    categories.forEach((c) => {
      next[c.name] = true;
    });
    setExpanded(next);
  };

  const collapseAll = () => {
    setExpanded({});
  };

  // Auto-expand the category containing the selected file when selection changes
  useEffect(() => {
    const selectedCategory = categories.find((c) =>
      c.files.some((f) => f.slug === selectedSlug)
    );
    if (selectedCategory) {
      setExpanded((prev) =>
        prev[selectedCategory.name]
          ? prev
          : { ...prev, [selectedCategory.name]: true }
      );
    }
  }, [selectedSlug, categories]);

  const isSearching = deferredQuery.trim().length > 0;

  const vaultTextLookup = useMemo(() => {
    if (!searchIndex) return null;
    const map = new Map<string, string>();
    for (const entry of searchIndex) {
      if (entry.vault === currentVault) {
        map.set(
          entry.slug,
          `${entry.headings.map((h) => h.text).join(' ')} ${entry.text}`.toLowerCase()
        );
      }
    }
    return map;
  }, [searchIndex, currentVault]);

  const highlightedCount = useMemo(
    () => categories.filter((c) => isFolderHighlighted(c.name)).length,
    [categories, isFolderHighlighted]
  );

  const filteredCategories = useMemo(() => {
    const base = showHighlightedOnly
      ? categories.filter((c) => isFolderHighlighted(c.name))
      : categories;

    if (!isSearching) return base;
    const lowerQuery = deferredQuery.trim().toLowerCase();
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
  }, [
    categories,
    deferredQuery,
    isSearching,
    showHighlightedOnly,
    isFolderHighlighted,
    vaultTextLookup,
  ]);

  const pinnedHighlightedCategories = useMemo(
    () =>
      !isSearching && !showHighlightedOnly
        ? categories.filter((c) => isFolderHighlighted(c.name))
        : [],
    [categories, isSearching, showHighlightedOnly, isFolderHighlighted]
  );

  const totalResults = useMemo(
    () =>
      isSearching || showHighlightedOnly
        ? filteredCategories.reduce((sum, c) => sum + c.files.length, 0)
        : categories.reduce((sum, c) => sum + c.files.length, 0),
    [filteredCategories, categories, isSearching, showHighlightedOnly]
  );

  const renderCategoryNode = (
    category: InterviewMetaCategory,
    keyPrefix = 'main'
  ) => {
    const isExpanded = isSearching ? true : Boolean(expanded[category.name]);
    const hasSelected = category.files.some((f) => f.slug === selectedSlug);
    const isHighlighted = isFolderHighlighted(category.name);

    return (
      <div key={`${keyPrefix}-${category.name}`}>
        <div
          className={cn(
            'group w-full px-2 py-2 lg:py-1.5 rounded-md flex items-center gap-1.5 transition-colors duration-150',
            'text-xs font-medium',
            isHighlighted
              ? hasSelected
                ? 'bg-amber-500/15 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300 font-semibold border border-amber-500/35 dark:border-amber-400/30'
                : 'bg-amber-500/8 dark:bg-amber-400/8 text-amber-900 dark:text-amber-200 border border-amber-500/25 dark:border-amber-400/20 hover:bg-amber-500/15 dark:hover:bg-amber-400/15'
              : hasSelected
                ? 'text-accent-text font-semibold bg-accent/[0.06]'
                : 'text-[var(--docs-body-fg)] hover:text-[var(--docs-heading-fg)] hover:bg-black/[0.04] dark:hover:bg-white/5'
          )}
        >
          <button
            type="button"
            title={category.label}
            onClick={() => toggleCategory(category.name)}
            aria-expanded={isExpanded}
            className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
          >
            {isExpanded ? (
              <HiChevronDown
                aria-hidden="true"
                className="w-3.5 h-3.5 shrink-0 text-gray-400 dark:text-gray-500"
              />
            ) : (
              <HiChevronRight
                aria-hidden="true"
                className="w-3.5 h-3.5 shrink-0 text-gray-400 dark:text-gray-500"
              />
            )}
            {isExpanded ? (
              <HiFolderOpen
                aria-hidden="true"
                className={cn(
                  'w-3.5 h-3.5 shrink-0',
                  isHighlighted
                    ? 'text-amber-500 dark:text-amber-400'
                    : 'text-accent'
                )}
              />
            ) : (
              <HiFolder
                aria-hidden="true"
                className={cn(
                  'w-3.5 h-3.5 shrink-0',
                  isHighlighted
                    ? 'text-amber-500 dark:text-amber-400'
                    : 'text-gray-400 dark:text-gray-500'
                )}
              />
            )}
            <span className="truncate">{category.label}</span>
          </button>

          <button
            type="button"
            onClick={(e) => toggleHighlightFolder(category.name, e)}
            aria-pressed={isHighlighted}
            aria-label={
              isHighlighted
                ? `Remove highlight from ${category.label}`
                : `Highlight ${category.label} folder`
            }
            title={
              isHighlighted
                ? 'Unpin / remove folder highlight'
                : 'Highlight & pin folder to top'
            }
            className={cn(
              'p-1.5 lg:p-0.5 rounded transition-opacity cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:opacity-100',
              isHighlighted
                ? 'opacity-100 text-amber-500 dark:text-amber-400 hover:text-amber-600'
                : 'opacity-70 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100 text-gray-400 hover:text-amber-500 dark:hover:text-amber-400'
            )}
          >
            {isHighlighted ? (
              <HiStar aria-hidden="true" className="w-3.5 h-3.5" />
            ) : (
              <HiOutlineStar aria-hidden="true" className="w-3.5 h-3.5" />
            )}
          </button>

          <span className="text-[10px] font-mono tabular-nums font-normal text-gray-400 dark:text-gray-500 shrink-0 min-w-[16px] text-right">
            {category.files.length}
          </span>
        </div>

        {isExpanded && (
          <div
            className={cn(
              'ml-3.5 mt-0.5 mb-1 space-y-0.5 border-l pl-1.5',
              isHighlighted
                ? 'border-amber-500/30 dark:border-amber-400/25'
                : 'border-gray-200 dark:border-white/10'
            )}
          >
            {category.files.map((file) => (
              <SidebarItem
                key={`${keyPrefix}-${file.slug}`}
                file={file}
                vaultName={currentVault}
                isSelected={file.slug === selectedSlug}
                onSelect={onSelect}
                locateTrigger={keyPrefix === 'main' ? locateTrigger : 0}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[var(--docs-chrome-bg)]">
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
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 dark:text-gray-500 pointer-events-none"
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
              if (e.key === 'Escape') {
                setQuery('');
                searchInputRef.current?.blur();
              } else if (
                e.key === 'Enter' &&
                query.trim() &&
                totalResults === 0 &&
                onOpenGlobalSearch
              ) {
                e.preventDefault();
                onOpenGlobalSearch(query.trim());
              }
            }}
            placeholder="Filter vault…"
            aria-label="Filter files in current vault"
            className={cn(
              'w-full pl-8 pr-14 py-2 lg:py-1.5 text-base lg:text-xs rounded-md [&::-webkit-search-cancel-button]:hidden',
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
              className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded transition-colors"
            >
              <HiXMark aria-hidden="true" className="w-4 h-4" />
            </button>
          ) : onOpenGlobalSearch ? (
            <button
              type="button"
              onClick={() => onOpenGlobalSearch()}
              title="Global search across all vaults (⌘K)"
              className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold text-gray-500 dark:text-gray-400 bg-gray-200/80 dark:bg-white/10 hover:text-accent hover:border-accent/50 rounded border border-gray-300/60 dark:border-white/10 absolute right-2 top-1/2 -translate-y-1/2 transition-colors"
            >
              All ⌘K
            </button>
          ) : null}
        </div>

        {/* Explorer Header + Quick Actions */}
        <div className="flex items-center justify-between px-1 pt-0.5">
          <span
            aria-live="polite"
            className="text-[11px] font-mono tabular-nums font-medium text-gray-500 dark:text-gray-400"
          >
            {isSearching
              ? `${totalResults} match${totalResults !== 1 ? 'es' : ''}`
              : showHighlightedOnly
                ? `${filteredCategories.length} pinned · ${totalResults} docs`
                : `${categories.length} folders · ${totalResults} docs`}
          </span>
          <div className="flex items-center gap-1">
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
                    : 'text-gray-400 dark:text-gray-500 hover:text-amber-500 hover:bg-gray-100 dark:hover:bg-white/5'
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
              aria-label="Expand all folders"
              className="p-2 lg:p-1 rounded text-gray-400 dark:text-gray-500 hover:text-accent hover:bg-gray-100 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
              title="Expand all folders"
            >
              <HiBars3BottomLeft aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={collapseAll}
              aria-label="Collapse all folders"
              className="p-2 lg:p-1 rounded text-gray-400 dark:text-gray-500 hover:text-accent hover:bg-gray-100 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
              title="Collapse all folders"
            >
              <HiMinus aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const selectedCategory = categories.find((c) =>
                  c.files.some((f) => f.slug === selectedSlug)
                );
                if (selectedCategory) {
                  setExpanded((prev) => ({
                    ...prev,
                    [selectedCategory.name]: true,
                  }));
                }
                setLocateTrigger((prev) => prev + 1);
              }}
              aria-label="Locate active file"
              className="p-2 lg:p-1 rounded text-gray-400 dark:text-gray-500 hover:text-accent hover:bg-gray-100 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
              title="Locate active file"
            >
              <HiMapPin aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable File Tree */}
      <div
        ref={treeScrollRef}
        className="flex-1 overflow-y-auto p-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] scrollbar-thin"
      >
        {isSearching && totalResults === 0 && (
          <div className="py-8 px-4 text-center space-y-2.5">
            <p className="text-xs text-gray-500 dark:text-gray-400">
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
              <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                No highlighted folders yet
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mb-3">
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

        {/* Pinned Highlighted Folders Section */}
        {pinnedHighlightedCategories.length > 0 && (
          <div className="mb-3 pb-2.5 border-b border-gray-200/80 dark:border-white/10">
            <div className="flex items-center justify-between px-1.5 mb-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                <HiStar className="w-3 h-3" />
                Highlighted Folders ({pinnedHighlightedCategories.length})
              </span>
            </div>
            <div className="space-y-0.5">
              {pinnedHighlightedCategories.map((cat) =>
                renderCategoryNode(cat, 'pinned')
              )}
            </div>
          </div>
        )}

        <nav className="space-y-0.5">
          {filteredCategories
            .filter(
              (cat) =>
                pinnedHighlightedCategories.length === 0 ||
                !isFolderHighlighted(cat.name)
            )
            .map((category) => {
              if (
                filteredCategories.length === 1 &&
                !isSearching &&
                !showHighlightedOnly &&
                categories.length === 1
              ) {
                return (
                  <div key={category.name} className="space-y-0.5">
                    {category.files.map((file) => (
                      <SidebarItem
                        key={file.slug}
                        file={file}
                        vaultName={currentVault}
                        isSelected={file.slug === selectedSlug}
                        onSelect={onSelect}
                        locateTrigger={locateTrigger}
                      />
                    ))}
                  </div>
                );
              }

              return renderCategoryNode(category, 'main');
            })}
        </nav>
      </div>
    </div>
  );
}
