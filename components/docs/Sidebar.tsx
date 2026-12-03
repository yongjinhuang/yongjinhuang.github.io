'use client';

import {
  useState,
  useMemo,
  useEffect,
  useRef,
  useCallback,
  useDeferredValue,
  useId,
  type PointerEvent as ReactPointerEvent,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { cn } from '@/lib/utils';
import type {
  InterviewFileMeta,
  InterviewMetaCategory,
  SearchIndexEntry,
  VaultInfo,
} from '@/types';
import {
  getCachedSearchIndex,
  loadSearchIndex,
  highlightMatches,
  tokenizeSearchQuery,
} from '@/lib/docs';
import { SidebarItem } from './SidebarItem';
import { SidebarTooltip, type SidebarTooltipData } from './SidebarTooltip';
import { VaultPicker } from './VaultPicker';
import {
  HiChevronDown,
  HiChevronRight,
  HiChevronDoubleDown,
  HiChevronDoubleUp,
  HiFolder,
  HiFolderOpen,
  HiMagnifyingGlass,
  HiXMark,
  HiViewfinderCircle,
  HiStar,
  HiOutlineStar,
} from 'react-icons/hi2';

const HIGHLIGHTED_FOLDERS_STORAGE_KEY = 'docs-highlighted-folders-v1';
const EXPANDED_FOLDERS_STORAGE_KEY = 'docs-sidebar-expanded-v1';

const TOOLTIP_COLD_OPEN_MS = 380;
const TOOLTIP_FOCUS_OPEN_MS = 150;
const TOOLTIP_CLOSE_GRACE_MS = 80;
const TOOLTIP_WARM_COOLDOWN_MS = 300;

interface VisibleFolderNode {
  readonly kind: 'folder';
  readonly key: string;
  readonly section: 'pinned' | 'main';
  readonly category: InterviewMetaCategory;
  readonly isExpanded: boolean;
}

interface VisibleFileNode {
  readonly kind: 'file';
  readonly key: string;
  readonly section: 'pinned' | 'main' | 'flat';
  readonly file: InterviewFileMeta;
  readonly parentFolderKey: string | null;
}

type VisibleTreeNode = VisibleFolderNode | VisibleFileNode;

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

interface ActiveTooltipState extends SidebarTooltipData {
  readonly nodeKey: string;
}

function buildFileTooltipSubtitle(
  file: InterviewFileMeta,
  isSelected: boolean,
  isSplit: boolean,
  isOpenTab: boolean
): string | undefined {
  const parts: string[] = [];
  if (file.kind === 'glossary') {
    if (file.wordCount > 0) parts.push(`${file.wordCount} terms`);
    parts.push('Glossary');
  } else {
    if (file.readingMinutes > 0) parts.push(`${file.readingMinutes} min read`);
    if (file.kind === 'html') parts.push('HTML');
  }
  if (isSplit && !isSelected) {
    parts.push('In Split');
  } else if (isOpenTab && !isSelected) {
    parts.push('Open');
  }
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

export function Sidebar({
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
  currentVault = 'interviews',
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
  const [searchIndex, setSearchIndex] = useState<
    readonly SearchIndexEntry[] | null
  >(() => getCachedSearchIndex());

  const [focusedNodeKey, setFocusedNodeKey] = useState<string | null>(null);
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltipState | null>(
    null
  );
  const [portalContainer, setPortalContainer] = useState<Element | null>(null);

  const sidebarRootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const treeScrollRef = useRef<HTMLDivElement>(null);
  const nodeRefsMap = useRef<Map<string, HTMLButtonElement>>(new Map());
  const folderLabelRefsMap = useRef<Map<string, HTMLSpanElement>>(new Map());

  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const warmUntilRef = useRef(0);
  const prevFocusTriggerRef = useRef(focusTreeTrigger);

  const highlightedMap = externalHighlightedMap ?? internalHighlightedMap;

  const validCategoryNames = useMemo(
    () => new Set(categories.map((c) => c.name)),
    [categories]
  );

  // Resolve portal container inside [data-docs-root] so ambient paper themes apply
  useEffect(() => {
    setPortalContainer(
      sidebarRootRef.current?.closest('[data-docs-root]') ?? null
    );
  }, []);

  // Hydrate per-vault expanded folders from localStorage once on mount
  useEffect(() => {
    if (expandedHydratedRef.current) return;
    expandedHydratedRef.current = true;

    try {
      const raw = window.localStorage.getItem(EXPANDED_FOLDERS_STORAGE_KEY);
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
          EXPANDED_FOLDERS_STORAGE_KEY,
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

  const dismissTooltip = useCallback((resetWarm = false) => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (resetWarm) {
      warmUntilRef.current = 0;
    }
    setActiveTooltip(null);
  }, []);

  // Reset local filter query, stale highlight-only filter, tooltip & scroll top on vault switch
  useEffect(() => {
    setQuery('');
    dismissTooltip(true);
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

  // Dismiss tooltip when sidebar resize drag starts or filter query changes
  useEffect(() => {
    if (isResizing) {
      dismissTooltip(true);
    }
  }, [isResizing, dismissTooltip]);

  useEffect(() => {
    dismissTooltip(true);
  }, [query, dismissTooltip]);

  // Dismiss tooltip on scroll, wheel, touch, pointerdown, Escape, blur, or unmount
  useEffect(() => {
    const scrollEl = treeScrollRef.current;
    const handleDismiss = () => dismissTooltip(true);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissTooltip(true);
    };

    scrollEl?.addEventListener('scroll', handleDismiss, {
      passive: true,
      capture: true,
    });
    scrollEl?.addEventListener('wheel', handleDismiss, {
      passive: true,
      capture: true,
    });
    window.addEventListener('touchstart', handleDismiss, { passive: true });
    window.addEventListener('pointerdown', handleDismiss, { passive: true });
    window.addEventListener('blur', handleDismiss);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      scrollEl?.removeEventListener('scroll', handleDismiss, true);
      scrollEl?.removeEventListener('wheel', handleDismiss, true);
      window.removeEventListener('touchstart', handleDismiss);
      window.removeEventListener('pointerdown', handleDismiss);
      window.removeEventListener('blur', handleDismiss);
      window.removeEventListener('keydown', handleKeyDown, true);
      dismissTooltip(true);
      if (locatePulseTimerRef.current !== null) {
        window.clearTimeout(locatePulseTimerRef.current);
      }
    };
  }, [dismissTooltip]);

  const ensureFullTextIndex = useCallback(() => {
    if (searchIndex) return;
    loadSearchIndex()
      .then((data) => setSearchIndex(data))
      .catch(() => {
        // Metadata filtering remains active
      });
  }, [searchIndex]);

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
    () => (isSearching ? tokenizeSearchQuery(deferredQuery) : []),
    [isSearching, deferredQuery]
  );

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

  // Build ordered visible node list matching exact DOM order for WAI-ARIA tree navigation
  const visibleNodes = useMemo<VisibleTreeNode[]>(() => {
    const nodes: VisibleTreeNode[] = [];
    if (isFlatSingleCategory && mainCategories[0]) {
      for (const file of mainCategories[0].files) {
        nodes.push({
          kind: 'file',
          key: `flat:file:${file.slug}`,
          section: 'flat',
          file,
          parentFolderKey: null,
        });
      }
      return nodes;
    }

    const pushSection = (
      list: readonly InterviewMetaCategory[],
      section: 'pinned' | 'main'
    ) => {
      for (const category of list) {
        const isCatExpanded = isSearching
          ? true
          : Boolean(expanded[category.name]);
        const folderKey = `${section}:folder:${category.name}`;
        nodes.push({
          kind: 'folder',
          key: folderKey,
          section,
          category,
          isExpanded: isCatExpanded,
        });
        if (isCatExpanded) {
          for (const file of category.files) {
            nodes.push({
              kind: 'file',
              key: `${section}:file:${file.slug}`,
              section,
              file,
              parentFolderKey: folderKey,
            });
          }
        }
      }
    };

    pushSection(pinnedHighlightedCategories, 'pinned');
    pushSection(mainCategories, 'main');
    return nodes;
  }, [
    isFlatSingleCategory,
    pinnedHighlightedCategories,
    mainCategories,
    isSearching,
    expanded,
  ]);

  const activeFocusKey = useMemo(() => {
    if (focusedNodeKey && visibleNodes.some((n) => n.key === focusedNodeKey)) {
      return focusedNodeKey;
    }
    const selectedNode = visibleNodes.find(
      (n) => n.kind === 'file' && n.file.slug === selectedSlug
    );
    if (selectedNode) return selectedNode.key;
    return visibleNodes[0]?.key ?? null;
  }, [focusedNodeKey, visibleNodes, selectedSlug]);

  const focusNodeByKey = useCallback((key: string) => {
    setFocusedNodeKey(key);
    const el = nodeRefsMap.current.get(key);
    if (el) {
      el.focus();
      return;
    }
    window.requestAnimationFrame(() => {
      nodeRefsMap.current.get(key)?.focus();
    });
  }, []);

  // Global Cmd/Ctrl+Shift+E trigger from DocsViewer focuses active file in the tree
  useEffect(() => {
    if (focusTreeTrigger === prevFocusTriggerRef.current) return;
    prevFocusTriggerRef.current = focusTreeTrigger;

    const selectedCategory = categories.find((c) =>
      c.files.some((f) => f.slug === selectedSlug)
    );
    if (selectedCategory) {
      updateCurrentVaultExpanded((prev) =>
        prev[selectedCategory.name]
          ? prev
          : { ...prev, [selectedCategory.name]: true }
      );
    }

    const section = isFlatSingleCategory
      ? 'flat'
      : selectedCategory &&
          !isSearching &&
          !showHighlightedOnly &&
          isFolderHighlighted(selectedCategory.name)
        ? 'pinned'
        : 'main';
    const targetKey = selectedSlug
      ? `${section}:file:${selectedSlug}`
      : visibleNodes[0]?.key;

    if (targetKey) {
      setFocusedNodeKey(targetKey);
      window.requestAnimationFrame(() => {
        const el =
          nodeRefsMap.current.get(targetKey) ??
          (visibleNodes[0]
            ? nodeRefsMap.current.get(visibleNodes[0].key)
            : null);
        el?.focus();
      });
    }
  }, [
    focusTreeTrigger,
    categories,
    selectedSlug,
    updateCurrentVaultExpanded,
    isFlatSingleCategory,
    isSearching,
    showHighlightedOnly,
    isFolderHighlighted,
    visibleNodes,
  ]);

  const scheduleTooltip = useCallback(
    (
      nodeKey: string,
      anchorEl: HTMLElement,
      labelEl: HTMLSpanElement | null,
      title: string,
      subtitle: string | undefined,
      delayMs: number
    ) => {
      if (isResizing) return;
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }

      if (!labelEl || labelEl.scrollWidth <= labelEl.clientWidth + 1) {
        setActiveTooltip((prev) => {
          if (prev) {
            warmUntilRef.current = Date.now() + TOOLTIP_WARM_COOLDOWN_MS;
          }
          return null;
        });
        return;
      }

      const buildPayload = (): ActiveTooltipState | null => {
        const sidebarEl = sidebarRootRef.current;
        if (!sidebarEl || !anchorEl.isConnected || !labelEl.isConnected) {
          return null;
        }
        if (labelEl.scrollWidth <= labelEl.clientWidth + 1) {
          return null;
        }
        const anchorRect = anchorEl.getBoundingClientRect();
        const sidebarRect = sidebarEl.getBoundingClientRect();
        return {
          id: tooltipId,
          nodeKey,
          title,
          highlightTokens: isSearching ? highlightTokens : undefined,
          subtitle,
          anchorCenterY: (anchorRect.top + anchorRect.bottom) / 2,
          sidebarRight: sidebarRect.right,
        };
      };

      const isWarm =
        activeTooltip !== null || Date.now() < warmUntilRef.current;
      if (isWarm || delayMs <= 0) {
        const payload = buildPayload();
        setActiveTooltip(payload);
        return;
      }

      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = null;
        const payload = buildPayload();
        if (payload) {
          setActiveTooltip(payload);
        }
      }, delayMs);
    },
    [isResizing, tooltipId, isSearching, highlightTokens, activeTooltip]
  );

  const scheduleCloseTooltip = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (activeTooltip !== null) {
      warmUntilRef.current = Date.now() + TOOLTIP_WARM_COOLDOWN_MS;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setActiveTooltip(null);
    }, TOOLTIP_CLOSE_GRACE_MS);
  }, [activeTooltip]);

  const handleTreeNodeKeyDown = useCallback(
    (nodeKey: string, e: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      const idx = visibleNodes.findIndex((n) => n.key === nodeKey);
      if (idx < 0) return;
      const node = visibleNodes[idx];

      if (e.key === '/') {
        e.preventDefault();
        e.stopPropagation();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = visibleNodes[idx + 1];
        if (next) focusNodeByKey(next.key);
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (idx === 0) {
          if (isSearching || query.length > 0) {
            searchInputRef.current?.focus();
          }
          return;
        }
        const prev = visibleNodes[idx - 1];
        if (prev) focusNodeByKey(prev.key);
        return;
      }

      if (e.key === 'Home') {
        e.preventDefault();
        if (visibleNodes[0]) focusNodeByKey(visibleNodes[0].key);
        return;
      }

      if (e.key === 'End') {
        e.preventDefault();
        const last = visibleNodes[visibleNodes.length - 1];
        if (last) focusNodeByKey(last.key);
        return;
      }

      if (e.key === 'ArrowRight') {
        if (node.kind === 'folder') {
          e.preventDefault();
          if (!node.isExpanded) {
            updateCurrentVaultExpanded((prev) => ({
              ...prev,
              [node.category.name]: true,
            }));
          } else if (node.category.files.length > 0) {
            const firstChildKey = `${node.section}:file:${node.category.files[0].slug}`;
            focusNodeByKey(firstChildKey);
          }
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        if (node.kind === 'folder') {
          e.preventDefault();
          if (node.isExpanded && !isSearching) {
            updateCurrentVaultExpanded((prev) => ({
              ...prev,
              [node.category.name]: false,
            }));
          }
        } else if (node.parentFolderKey) {
          e.preventDefault();
          focusNodeByKey(node.parentFolderKey);
        }
        return;
      }

      if (
        (e.key === 'Enter' || e.key === ' ') &&
        node.kind === 'file' &&
        (e.metaKey || e.ctrlKey)
      ) {
        e.preventDefault();
        if (canShowSplit) {
          onSelect(node.file.slug, { split: true });
        } else {
          onSelect(node.file.slug);
        }
        return;
      }

      if (
        (e.key === 's' || e.key === 'S') &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        node.kind === 'folder'
      ) {
        e.preventDefault();
        e.stopPropagation();
        const wasHighlighted = isFolderHighlighted(node.category.name);
        toggleHighlightFolder(node.category.name);
        if (!isSearching && !showHighlightedOnly) {
          const nextSection = wasHighlighted ? 'main' : 'pinned';
          const nextKey = `${nextSection}:folder:${node.category.name}`;
          setFocusedNodeKey(nextKey);
          window.requestAnimationFrame(() => {
            nodeRefsMap.current.get(nextKey)?.focus();
          });
        }
      }
    },
    [
      visibleNodes,
      focusNodeByKey,
      isSearching,
      query.length,
      updateCurrentVaultExpanded,
      canShowSplit,
      onSelect,
      isFolderHighlighted,
      toggleHighlightFolder,
      showHighlightedOnly,
    ]
  );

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

  const registerNodeRef = useCallback(
    (key: string, el: HTMLButtonElement | null) => {
      if (el) {
        nodeRefsMap.current.set(key, el);
      } else {
        nodeRefsMap.current.delete(key);
      }
    },
    []
  );

  const renderFileItem = (
    file: InterviewFileMeta,
    section: 'pinned' | 'main' | 'flat',
    ariaLevel: number
  ) => {
    const nodeKey = `${section}:file:${file.slug}`;
    const isSelected = file.slug === selectedSlug;
    const isSplit = Boolean(splitSlug && file.slug === splitSlug);
    const isOpenTab = Boolean(openTabs?.has(file.slug));
    const subtitle = buildFileTooltipSubtitle(
      file,
      isSelected,
      isSplit,
      isOpenTab
    );

    return (
      <SidebarItem
        key={nodeKey}
        file={file}
        vaultName={currentVault}
        isSelected={isSelected}
        isSplit={isSplit}
        isOpenTab={isOpenTab}
        canShowSplit={canShowSplit}
        highlightTokens={highlightTokens}
        matchedInContent={Boolean(contentOnlyMatchSlugs?.has(file.slug))}
        locateTrigger={locateTrigger}
        locatePulse={locatePulseSlug === file.slug}
        tabIndex={activeFocusKey === nodeKey ? 0 : -1}
        ariaLevel={ariaLevel}
        describedById={
          activeTooltip?.nodeKey === nodeKey ? activeTooltip.id : undefined
        }
        onSelect={onSelect}
        onToggleSplit={onToggleSplit}
        onTreeFocus={() => setFocusedNodeKey(nodeKey)}
        onTreeKeyDown={(e) => handleTreeNodeKeyDown(nodeKey, e)}
        onRegisterRef={(el) => registerNodeRef(nodeKey, el)}
        onTooltipEnter={(e, labelEl) => {
          if (e.pointerType !== 'mouse') return;
          scheduleTooltip(
            nodeKey,
            e.currentTarget,
            labelEl,
            file.title,
            subtitle,
            TOOLTIP_COLD_OPEN_MS
          );
        }}
        onTooltipLeave={(e) => {
          if (e.pointerType !== 'mouse') return;
          scheduleCloseTooltip();
        }}
        onTooltipFocus={(e, labelEl) => {
          if (!e.currentTarget.matches(':focus-visible')) return;
          scheduleTooltip(
            nodeKey,
            e.currentTarget,
            labelEl,
            file.title,
            subtitle,
            TOOLTIP_FOCUS_OPEN_MS
          );
        }}
        onTooltipBlur={() => dismissTooltip(false)}
      />
    );
  };

  const renderCategoryNode = (
    category: InterviewMetaCategory,
    section: 'pinned' | 'main'
  ) => {
    const isExpanded = isSearching ? true : Boolean(expanded[category.name]);
    const hasSelected = category.files.some((f) => f.slug === selectedSlug);
    const isHighlighted = isFolderHighlighted(category.name);
    const folderKey = `${section}:folder:${category.name}`;
    const groupId = `${instanceId}-${section}-group-${category.name}`;
    const folderSubtitle = `${category.files.length} doc${category.files.length === 1 ? '' : 's'}`;

    return (
      <div key={folderKey} className="group/folder">
        <div
          className={cn(
            'group/row w-full px-2 py-2 lg:py-1.5 rounded-md border flex items-center gap-1.5 transition-colors duration-150',
            'text-xs font-medium',
            isHighlighted
              ? hasSelected
                ? 'bg-amber-500/15 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300 font-semibold border-amber-500/35 dark:border-amber-400/30'
                : 'bg-amber-500/8 dark:bg-amber-400/8 text-amber-900 dark:text-amber-200 border-amber-500/25 dark:border-amber-400/20 hover:bg-amber-500/15 dark:hover:bg-amber-400/15'
              : hasSelected
                ? 'border-transparent text-accent-text font-semibold bg-accent/[0.06]'
                : 'border-transparent text-[var(--docs-body-fg)] hover:text-[var(--docs-heading-fg)] hover:bg-black/[0.04] dark:hover:bg-white/5'
          )}
        >
          <button
            ref={(el) => registerNodeRef(folderKey, el)}
            type="button"
            role="treeitem"
            tabIndex={activeFocusKey === folderKey ? 0 : -1}
            aria-level={1}
            aria-selected={false}
            aria-expanded={isExpanded}
            aria-controls={isExpanded ? groupId : undefined}
            aria-describedby={
              activeTooltip?.nodeKey === folderKey
                ? activeTooltip.id
                : undefined
            }
            onClick={() => toggleCategory(category.name)}
            onKeyDown={(e) => handleTreeNodeKeyDown(folderKey, e)}
            onPointerEnter={(e: ReactPointerEvent<HTMLButtonElement>) => {
              if (e.pointerType !== 'mouse') return;
              scheduleTooltip(
                folderKey,
                e.currentTarget,
                folderLabelRefsMap.current.get(folderKey) ?? null,
                category.label,
                folderSubtitle,
                TOOLTIP_COLD_OPEN_MS
              );
            }}
            onPointerLeave={(e: ReactPointerEvent<HTMLButtonElement>) => {
              if (e.pointerType !== 'mouse') return;
              scheduleCloseTooltip();
            }}
            onFocus={(e: ReactFocusEvent<HTMLButtonElement>) => {
              setFocusedNodeKey(folderKey);
              if (!e.currentTarget.matches(':focus-visible')) return;
              scheduleTooltip(
                folderKey,
                e.currentTarget,
                folderLabelRefsMap.current.get(folderKey) ?? null,
                category.label,
                folderSubtitle,
                TOOLTIP_FOCUS_OPEN_MS
              );
            }}
            onBlur={() => dismissTooltip(false)}
            className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent rounded"
          >
            {isExpanded ? (
              <HiChevronDown
                aria-hidden="true"
                className="w-3.5 h-3.5 shrink-0 text-[var(--docs-muted-fg)]"
              />
            ) : (
              <HiChevronRight
                aria-hidden="true"
                className="w-3.5 h-3.5 shrink-0 text-[var(--docs-muted-fg)]"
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
                    : 'text-[var(--docs-muted-fg)]'
                )}
              />
            )}
            <span
              ref={(el) => {
                if (el) folderLabelRefsMap.current.set(folderKey, el);
                else folderLabelRefsMap.current.delete(folderKey);
              }}
              className="truncate"
            >
              {highlightTokens.length > 0
                ? highlightMatches(category.label, highlightTokens, {
                    variant: 'inline',
                  })
                : category.label}
            </span>
          </button>

          {isHighlighted ? (
            <>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => toggleHighlightFolder(category.name, e)}
                aria-pressed={true}
                aria-label={`Remove highlight from ${category.label}`}
                title="Unpin / remove folder highlight"
                className="p-1.5 lg:p-0.5 rounded cursor-pointer shrink-0 text-amber-500 dark:text-amber-400 hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <HiStar aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] font-mono tabular-nums font-normal text-[var(--docs-muted-fg)]/85 shrink-0 min-w-[16px] text-right">
                {category.files.length}
              </span>
            </>
          ) : (
            <div className="relative flex items-center justify-end shrink-0">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => toggleHighlightFolder(category.name, e)}
                aria-pressed={false}
                aria-label={`Highlight ${category.label} folder`}
                title="Highlight & pin folder to top"
                className={cn(
                  'p-1.5 lg:p-0.5 rounded cursor-pointer text-[var(--docs-muted-fg)] hover:text-amber-500 dark:hover:text-amber-400 transition-opacity',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:opacity-100',
                  '[@media(hover:hover)]:absolute [@media(hover:hover)]:right-0 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/row:opacity-100 [@media(hover:hover)]:group-focus-within/row:opacity-100'
                )}
              >
                <HiOutlineStar aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
              <span
                className={cn(
                  'text-[10px] font-mono tabular-nums font-normal text-[var(--docs-muted-fg)]/80 min-w-[16px] text-right transition-opacity',
                  '[@media(hover:hover)]:group-hover/row:opacity-0 [@media(hover:hover)]:group-focus-within/row:opacity-0'
                )}
              >
                {category.files.length}
              </span>
            </div>
          )}
        </div>

        {isExpanded && (
          <div
            id={groupId}
            role="group"
            className={cn(
              'ml-3.5 mt-0.5 mb-1 space-y-0.5 border-l pl-1.5 transition-colors duration-150',
              isHighlighted
                ? 'border-amber-500/30 dark:border-amber-400/25 group-hover/folder:border-amber-500/55 dark:group-hover/folder:border-amber-400/50'
                : 'border-[var(--docs-border)] group-hover/folder:border-accent/40'
            )}
          >
            {category.files.map((file) => renderFileItem(file, section, 2))}
          </div>
        )}
      </div>
    );
  };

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
                  {pinnedHighlightedCategories.map((cat) =>
                    renderCategoryNode(cat, 'pinned')
                  )}
                </div>
              </div>
            )}

            <div className="space-y-0.5">
              {isFlatSingleCategory && mainCategories[0] ? (
                <div className="space-y-0.5">
                  {mainCategories[0].files.map((file) =>
                    renderFileItem(file, 'flat', 1)
                  )}
                </div>
              ) : (
                mainCategories.map((category) =>
                  renderCategoryNode(category, 'main')
                )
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
}
