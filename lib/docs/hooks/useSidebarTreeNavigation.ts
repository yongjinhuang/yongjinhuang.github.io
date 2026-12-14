'use client';

import {
  useState,
  useMemo,
  useEffect,
  useRef,
  useCallback,
  type RefObject,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import type { InterviewFileMeta, InterviewMetaCategory } from '@/types';

export interface VisibleFolderNode {
  readonly kind: 'folder';
  readonly key: string;
  readonly section: 'pinned' | 'main';
  readonly category: InterviewMetaCategory;
  readonly isExpanded: boolean;
}

export interface VisibleFileNode {
  readonly kind: 'file';
  readonly key: string;
  readonly section: 'pinned' | 'main' | 'flat';
  readonly file: InterviewFileMeta;
  readonly parentFolderKey: string | null;
}

export type VisibleTreeNode = VisibleFolderNode | VisibleFileNode;

export interface UseSidebarTreeNavigationOptions {
  readonly categories: readonly InterviewMetaCategory[];
  readonly pinnedHighlightedCategories: readonly InterviewMetaCategory[];
  readonly mainCategories: readonly InterviewMetaCategory[];
  readonly isFlatSingleCategory: boolean;
  readonly isSearching: boolean;
  readonly queryLength: number;
  readonly showHighlightedOnly: boolean;
  readonly expanded: Readonly<Record<string, boolean>>;
  readonly selectedSlug: string;
  readonly canShowSplit: boolean;
  readonly focusTreeTrigger: number;
  readonly searchInputRef: RefObject<HTMLInputElement | null>;
  readonly isFolderHighlighted: (categoryName: string) => boolean;
  readonly toggleHighlightFolder: (categoryName: string) => void;
  readonly updateCurrentVaultExpanded: (
    updater: (prev: Record<string, boolean>) => Record<string, boolean>
  ) => void;
  readonly onSelect: (slug: string, options?: { split?: boolean }) => void;
}

export interface UseSidebarTreeNavigationResult {
  readonly visibleNodes: readonly VisibleTreeNode[];
  readonly activeFocusKey: string | null;
  readonly setFocusedNodeKey: (key: string | null) => void;
  readonly registerNodeRef: (key: string, el: HTMLButtonElement | null) => void;
  readonly focusNodeByKey: (key: string) => void;
  readonly handleTreeNodeKeyDown: (
    nodeKey: string,
    e: ReactKeyboardEvent<HTMLButtonElement>
  ) => void;
}

export function useSidebarTreeNavigation({
  categories,
  pinnedHighlightedCategories,
  mainCategories,
  isFlatSingleCategory,
  isSearching,
  queryLength,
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
}: UseSidebarTreeNavigationOptions): UseSidebarTreeNavigationResult {
  const [focusedNodeKey, setFocusedNodeKey] = useState<string | null>(null);
  const nodeRefsMap = useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevFocusTriggerRef = useRef(focusTreeTrigger);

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
          if (isSearching || queryLength > 0) {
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
      searchInputRef,
      isSearching,
      queryLength,
      updateCurrentVaultExpanded,
      canShowSplit,
      onSelect,
      isFolderHighlighted,
      toggleHighlightFolder,
      showHighlightedOnly,
    ]
  );

  return {
    visibleNodes,
    activeFocusKey,
    setFocusedNodeKey,
    registerNodeRef,
    focusNodeByKey,
    handleTreeNodeKeyDown,
  };
}
