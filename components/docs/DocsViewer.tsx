'use client';

import {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
  type ComponentProps,
} from 'react';
import dynamic from 'next/dynamic';
import { HiArrowUp, HiArrowsPointingIn } from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import type { VaultInfo, VaultMetaData } from '@/types';
import {
  DEFAULT_VAULT,
  useFileSelection,
  printArticleHtml,
  findHeadingBySlug,
  findFolderGlossaryMeta,
  parseFolderGlossary,
  useSidebarResize,
} from '@/lib/docs';
import { useDocsPreferences } from '@/lib/docs/hooks/useDocsPreferences';
import { useDocsWorkspaces } from '@/lib/docs/hooks/useDocsWorkspaces';
import { useDocContentLoader } from '@/lib/docs/hooks/useDocContentLoader';
import { useDocsKeyboardShortcuts } from '@/lib/docs/hooks/useDocsKeyboardShortcuts';
import { useTtsLineHighlight } from '@/lib/docs/hooks/useTtsLineHighlight';
import {
  useDocsScrollProgressStore,
  usePaneScrollProgress,
} from '@/lib/docs/hooks/useDocScrollProgress';
import { DocsHeader } from './DocsHeader';
import { Sidebar } from './Sidebar';
import { TableOfContents, getFilteredTocItems } from './TableOfContents';
import { TabBar } from './TabBar';
import type {
  AudioSeekRequest,
  AudioReadingSyncState,
} from './DocsAudioPlayer';
import { SelectionActionToolbar } from './SelectionActionToolbar';
import { DocLinkPreviewPopover } from './DocLinkPreviewPopover';
import { CambridgeTermPopover } from './CambridgeTermPopover';
import { DocRenderer } from './doc-shell/DocRenderer';
import { DocLoadError } from './doc-shell/DocLoadError';
import { MobileSidebarDrawer } from './MobileSidebarDrawer';
import { MobileTocBar } from './MobileTocBar';

export type { VaultMetaData };

const DynamicSplitPaneViewer = dynamic(
  () => import('./SplitPaneViewer').then((m) => m.SplitPaneViewer),
  { ssr: false }
);

const DynamicGlobalSearchModal = dynamic(
  () => import('./GlobalSearchModal').then((m) => m.GlobalSearchModal),
  { ssr: false }
);

const DynamicKeyboardShortcutsModal = dynamic(
  () =>
    import('./KeyboardShortcutsModal').then((m) => m.KeyboardShortcutsModal),
  { ssr: false }
);

const DynamicDocsAudioPlayer = dynamic(
  () => import('./DocsAudioPlayer').then((m) => m.DocsAudioPlayer),
  { ssr: false }
);

export interface DocsViewerProps {
  readonly vaults: readonly VaultInfo[];
  readonly vaultMeta: Readonly<Record<string, VaultMetaData>>;
  readonly initialDoc?: {
    readonly vault: string;
    readonly slug: string;
    readonly content: string;
  } | null;
}

export function DocsViewer({
  vaults,
  vaultMeta: rawVaultMeta,
  initialDoc,
}: DocsViewerProps) {
  const firstVault =
    vaults.find((v) => v.name === DEFAULT_VAULT)?.name ??
    vaults[0]?.name ??
    DEFAULT_VAULT;
  const defaultSlug =
    rawVaultMeta[firstVault]?.files[0]?.slug ??
    rawVaultMeta[firstVault]?.categories[0]?.files[0]?.slug ??
    '';

  const {
    activeTab,
    splitSlug,
    vault,
    hash,
    isHydrated,
    hasExplicitUrlParams,
    setActiveTab,
    setSplitSlug,
    setVault,
    setHash,
    navigateTo,
  } = useFileSelection({ defaultSlug, defaultVault: firstVault });

  const prefs = useDocsPreferences(isHydrated);
  const {
    leftPanelOpen,
    setLeftPanelOpen,
    toggleLeftPanel,
    collapseLeftPanel,
    leftPanelWidth,
    setLeftPanelWidth,
    rightPanelOpen,
    setRightPanelOpen,
    toggleRightPanel,
    prefsHydrated,
    canShowSplit,
    appearance,
    handleAppearanceChange,
    codeTheme,
    handleCodeThemeChange,
    codeWrap,
    toggleCodeWrap,
    highlightedFolders,
    toggleHighlightFolder,
    recentDocs,
    recordRecentDoc,
  } = prefs;

  const workspaces = useDocsWorkspaces({
    vaults,
    initialVaultMeta: rawVaultMeta,
    firstVault,
    defaultSlug,
    vault,
    activeTab,
    splitSlug,
    isHydrated,
    hasExplicitUrlParams,
    canShowSplit,
    setActiveTab,
    setSplitSlug,
    setVault,
    navigateTo,
  });
  const {
    vaultMetaMap,
    files,
    categories,
    manifestLoading,
    manifestError,
    retryManifestLoad,
    openTabs,
    vaultDocCounts,
    handleCloseTab,
    handleCloseOtherTabs: closeOtherTabsInVault,
    selectVault,
  } = workspaces;

  const knownVaultNames = useMemo(() => vaults.map((v) => v.name), [vaults]);
  const activeVaultInfo =
    vaults.find((v) => v.name === vault) ?? vaults[0] ?? null;
  const activeVaultLabel = activeVaultInfo?.label ?? vault;

  const categoryLabelMap = useMemo(
    () => new Map(categories.map((c) => [c.name, c.label])),
    [categories]
  );

  const selectedIdx = useMemo(
    () => files.findIndex((f) => f.slug === activeTab),
    [files, activeTab]
  );
  const selectedFile = selectedIdx >= 0 ? files[selectedIdx] : null;
  const activeCategoryLabel = selectedFile
    ? (categoryLabelMap.get(selectedFile.category) ?? selectedFile.category)
    : '';
  const prevFile = selectedIdx > 0 ? files[selectedIdx - 1] : null;
  const nextFile =
    selectedIdx >= 0 && selectedIdx < files.length - 1
      ? files[selectedIdx + 1]
      : null;

  const splitIdx = useMemo(
    () => (splitSlug ? files.findIndex((f) => f.slug === splitSlug) : -1),
    [files, splitSlug]
  );
  const splitFile = splitIdx >= 0 ? files[splitIdx] : null;
  const splitPrevFile = splitIdx > 0 ? files[splitIdx - 1] : null;
  const splitNextFile =
    splitIdx >= 0 && splitIdx < files.length - 1 ? files[splitIdx + 1] : null;
  const splitCategoryLabel = splitFile
    ? (categoryLabelMap.get(splitFile.category) ?? splitFile.category)
    : '';

  const isSplitActive = Boolean(canShowSplit && splitFile && selectedFile);

  const {
    mainDocKey,
    mainContent,
    mainLoading,
    mainError,
    splitContent,
    splitLoading,
    splitError,
    mainGlossaryMeta,
    splitGlossaryMeta,
    mainFolderGlossary,
    splitFolderGlossary,
    glossariesByCategory,
    handleRetryLoad,
  } = useDocContentLoader({
    vault,
    files,
    selectedFile,
    splitFile,
    prevFile,
    nextFile,
    isSplitActive,
    initialDoc,
  });

  // Ephemeral UI chrome state
  const [hashTrigger, setHashTrigger] = useState(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [focusTreeTrigger, setFocusTreeTrigger] = useState(0);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [activeSplitPane, setActiveSplitPane] = useState<'left' | 'right'>(
    'left'
  );
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [hasOpenedSearch, setHasOpenedSearch] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const [audioOpen, setAudioOpen] = useState(false);
  const [hasOpenedAudio, setHasOpenedAudio] = useState(false);
  const [audioSeekRequest, setAudioSeekRequest] =
    useState<AudioSeekRequest | null>(null);
  const [readingSync, setReadingSync] = useState<AudioReadingSyncState>({
    activeLine: null,
    isPlaying: false,
    followAlong: true,
  });
  const seekSeqRef = useRef(0);

  // DOM & scroll tracking refs
  const docsRootRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [singleScrollEl, setSingleScrollEl] = useState<HTMLDivElement | null>(
    null
  );
  const [splitScrollEl, setSplitScrollEl] = useState<HTMLElement | null>(null);
  const scrollProgressStore = useDocsScrollProgressStore();
  const scrollProgressReady = isHydrated && prefsHydrated;
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Update browser document.title & recent documents history
  useEffect(() => {
    if (!selectedFile) return;
    document.title = `${selectedFile.title} — ${activeVaultLabel} | Docs`;

    if (!isHydrated) return;
    recordRecentDoc({
      vault,
      vaultLabel: activeVaultLabel,
      categoryLabel: activeCategoryLabel,
      slug: selectedFile.slug,
      title: selectedFile.title,
    });
  }, [
    isHydrated,
    vault,
    activeVaultLabel,
    activeCategoryLabel,
    selectedFile,
    recordRecentDoc,
  ]);

  // Active scroll container & TOC items (active heading scroll-spy is isolated in MobileTocBar & TableOfContents)
  const activeScrollElement: HTMLElement | null = isSplitActive
    ? splitScrollEl
    : singleScrollEl;
  const activeTocFile =
    isSplitActive && activeSplitPane === 'right' ? splitFile : selectedFile;
  const rawActiveContent =
    isSplitActive && activeSplitPane === 'right'
      ? (splitContent ?? '')
      : (mainContent ?? '');
  const activeTocContent =
    activeTocFile?.kind === 'glossary' ? '' : rawActiveContent;

  const activeAudioMarkdown = useMemo(() => {
    if (!audioOpen) return '';
    if (activeTocFile?.kind !== 'glossary') return rawActiveContent;
    const parsed = parseFolderGlossary(
      rawActiveContent,
      activeTocFile.category
    );
    if (!parsed) return '';
    const lines = [`# ${parsed.title}`];
    if (parsed.description) lines.push(parsed.description);
    for (const entry of parsed.entries) {
      lines.push(
        `## ${entry.term}`,
        `${entry.enDef} For example: ${entry.example}`
      );
    }
    return lines.join('\n\n');
  }, [audioOpen, activeTocFile, rawActiveContent]);

  const tocItems = useMemo(
    () => getFilteredTocItems(activeTocContent),
    [activeTocContent]
  );
  const hasTocItems = tocItems.length > 0;

  // Synchronized Immersion Reading DOM highlight & smooth follow-along scroll
  useTtsLineHighlight({
    scrollElement: activeScrollElement,
    audioOpen,
    readingSync,
    contentVersion: activeTocContent,
  });

  const syncReadingProgress = useCallback(() => {
    const el = activeScrollElement;
    if (!el) {
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = 'scaleX(0)';
      }
      setShowBackToTop(false);
      return;
    }

    const maxScroll = el.scrollHeight - el.clientHeight;
    const ratio =
      maxScroll > 8 ? Math.min(1, Math.max(0, el.scrollTop / maxScroll)) : 0;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${ratio})`;
    }
    const nextBackToTop = el.scrollTop > 560;
    setShowBackToTop((prev) => (prev === nextBackToTop ? prev : nextBackToTop));
  }, [activeScrollElement]);

  // Persist & restore single-pane document reading progress across switches and reloads
  usePaneScrollProgress({
    store: scrollProgressStore,
    scrollElement: isSplitActive ? null : singleScrollEl,
    docKey: mainDocKey,
    isReady: scrollProgressReady,
    isContentReady: mainContent !== undefined && !mainLoading,
    hasHash: Boolean(hash),
    onRestored: syncReadingProgress,
  });

  // Track reading progress ratio via GPU-composited scaleX (0 React re-renders) + ResizeObserver
  useEffect(() => {
    const el = activeScrollElement;
    if (!el) {
      syncReadingProgress();
      return;
    }

    syncReadingProgress();
    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        syncReadingProgress();
      });
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    let ro: ResizeObserver | null = null;
    let mo: MutationObserver | null = null;
    let observedChild: Element | null = null;

    const syncObservedChild = () => {
      if (!ro) return;
      const nextChild = el.firstElementChild;
      if (nextChild === observedChild) return;
      if (observedChild) ro.unobserve(observedChild);
      observedChild = nextChild;
      if (observedChild) ro.observe(observedChild);
    };

    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => onScroll());
      ro.observe(el);
      syncObservedChild();
    }
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => {
        syncObservedChild();
        onScroll();
      });
      mo.observe(el, { childList: true });
    }
    return () => {
      el.removeEventListener('scroll', onScroll);
      ro?.disconnect();
      mo?.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [activeScrollElement, rawActiveContent, syncReadingProgress]);

  // Clear stale #hash once the user manually scrolls away so refresh restores reading progress
  useEffect(() => {
    const el = activeScrollElement;
    if (!el || !hash) return;

    let userScrolled = false;
    const armUserScroll = () => {
      userScrolled = true;
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'PageDown' ||
        event.key === 'PageUp' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        event.key === ' '
      ) {
        userScrolled = true;
      }
    };
    const handleScroll = () => {
      if (!userScrolled) return;
      userScrolled = false;
      setHash('', { replace: true });
    };

    el.addEventListener('wheel', armUserScroll, { passive: true });
    el.addEventListener('touchmove', armUserScroll, { passive: true });
    el.addEventListener('pointerdown', armUserScroll, { passive: true });
    el.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('keydown', handleKeyDown, { passive: true });

    return () => {
      el.removeEventListener('wheel', armUserScroll);
      el.removeEventListener('touchmove', armUserScroll);
      el.removeEventListener('pointerdown', armUserScroll);
      el.removeEventListener('scroll', handleScroll);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeScrollElement, hash, setHash]);

  // Close mobile TOC & handle #hash deep-link scrolling when document or hash changes
  useEffect(() => {
    setMobileTocOpen(false);
    if (!hash) return;
    const scrollRoot = activeScrollElement ?? singleScrollEl;
    if (!scrollRoot) return;

    const targetContent =
      isSplitActive && activeSplitPane === 'right' ? splitContent : mainContent;
    if (!targetContent) return;

    const raf = window.requestAnimationFrame(() => {
      const target = findHeadingBySlug(scrollRoot, hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [
    vault,
    activeTab,
    hash,
    mainContent,
    splitContent,
    isSplitActive,
    activeSplitPane,
    activeScrollElement,
    singleScrollEl,
  ]);

  const handleNavigateDoc = useCallback(
    (
      slug: string,
      options?: { vault?: string; hash?: string; split?: boolean }
    ) => {
      const targetVault = options?.vault ?? vault;

      if (options?.hash) {
        setHashTrigger((n) => n + 1);
      }

      if (options?.split && canShowSplit && targetVault === vault) {
        navigateTo(activeTab, {
          splitSlug: slug,
          hash: options.hash ?? '',
        });
        setActiveSplitPane('right');
        setMobileSidebarOpen(false);
        return;
      }

      if (
        targetVault === vault &&
        slug === activeTab &&
        options?.hash &&
        activeScrollElement
      ) {
        const target = findHeadingBySlug(activeScrollElement, options.hash);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }

      navigateTo(slug, {
        vault: targetVault,
        hash: options?.hash,
      });
      setMobileSidebarOpen(false);
    },
    [vault, activeTab, activeScrollElement, canShowSplit, navigateTo]
  );

  const handleSelectTab = useCallback(
    (slug: string) => handleNavigateDoc(slug),
    [handleNavigateDoc]
  );

  const handleCloseOtherTabs = useCallback(
    (keepSlug: string) => {
      closeOtherTabsInVault(keepSlug, isSplitActive);
    },
    [closeOtherTabsInVault, isSplitActive]
  );

  const handleVaultChange = useCallback(
    (nextVault: string) => {
      if (nextVault === vault) {
        setMobileSidebarOpen(false);
        return;
      }
      selectVault(nextVault);
      setMobileSidebarOpen(false);
    },
    [vault, selectVault]
  );

  const handleToggleHighlightFolder = useCallback(
    (categoryName: string) => {
      toggleHighlightFolder(vault, categoryName);
    },
    [toggleHighlightFolder, vault]
  );

  const handleNavigateHash = useCallback(
    (nextHash: string) => {
      setHashTrigger((n) => n + 1);
      setHash(nextHash);
    },
    [setHash]
  );

  const handleTocSelect = useCallback(
    (slug: string) => {
      setHash(slug);
    },
    [setHash]
  );

  const handleSplitPaneFileSelect = useCallback(
    (
      slug: string,
      opts?: { vault?: string; hash?: string; split?: boolean }
    ) => {
      if (opts?.vault && opts.vault !== vault) {
        handleNavigateDoc(slug, opts);
        return;
      }
      if (opts?.hash !== undefined) {
        setHashTrigger((n) => n + 1);
      }
      navigateTo(activeTab, { splitSlug: slug, hash: opts?.hash ?? '' });
    },
    [vault, activeTab, handleNavigateDoc, navigateTo]
  );

  const handleOpenCategoryGlossary = useCallback(
    (
      category: string,
      options?: { readonly hash?: string; readonly preferSplit?: boolean }
    ) => {
      const meta = findFolderGlossaryMeta(files, category);
      if (!meta) return;

      const glossarySlug = meta.slug;
      const nextHash = options?.hash;
      if (nextHash) {
        setHashTrigger((n) => n + 1);
      }

      if (selectedFile?.slug === glossarySlug) {
        if (isSplitActive) {
          setActiveSplitPane('left');
        }
        if (nextHash !== undefined) {
          setHash(nextHash);
        }
        return;
      }

      if (isSplitActive && splitFile?.slug === glossarySlug) {
        setActiveSplitPane('right');
        if (nextHash !== undefined) {
          setHash(nextHash);
        }
        return;
      }

      if ((options?.preferSplit ?? true) && canShowSplit) {
        navigateTo(activeTab, {
          splitSlug: glossarySlug,
          hash: nextHash ?? '',
        });
        setActiveSplitPane('right');
        return;
      }

      handleNavigateDoc(glossarySlug, { hash: nextHash });
    },
    [
      files,
      activeTab,
      selectedFile?.slug,
      splitFile?.slug,
      isSplitActive,
      canShowSplit,
      navigateTo,
      setHash,
      handleNavigateDoc,
    ]
  );

  const handleOpenMainGlossary = useMemo(
    () =>
      mainGlossaryMeta && selectedFile
        ? () =>
            handleOpenCategoryGlossary(selectedFile.category, {
              preferSplit: true,
            })
        : undefined,
    [mainGlossaryMeta, selectedFile, handleOpenCategoryGlossary]
  );

  const handleOpenSplitGlossary = useMemo(
    () =>
      splitGlossaryMeta && splitFile
        ? () =>
            handleOpenCategoryGlossary(splitFile.category, {
              preferSplit: true,
            })
        : undefined,
    [splitGlossaryMeta, splitFile, handleOpenCategoryGlossary]
  );

  const handleOpenGlossaryEntry = useCallback(
    (category: string, entryId: string, opts?: { split?: boolean }) => {
      handleOpenCategoryGlossary(category, {
        hash: `term-${entryId}`,
        preferSplit: Boolean(opts?.split),
      });
    },
    [handleOpenCategoryGlossary]
  );

  const handleOpenGlobalSearch = useCallback((initialQuery = '') => {
    setMobileSidebarOpen(false);
    setHasOpenedSearch(true);
    setSearchInitialQuery(initialQuery);
    setSearchModalOpen(true);
  }, []);

  const handleOpenSearchDefault = useCallback(() => {
    handleOpenGlobalSearch('');
  }, [handleOpenGlobalSearch]);

  const handleToggleSearch = useCallback(() => {
    setHasOpenedSearch(true);
    setSearchInitialQuery('');
    setSearchModalOpen((prev) => !prev);
  }, []);

  const handleCloseSearch = useCallback(() => {
    setSearchModalOpen(false);
  }, []);

  const handleToggleAudio = useCallback(() => {
    setHasOpenedAudio(true);
    setAudioOpen((prev) => !prev);
  }, []);

  const handleCloseAudio = useCallback(() => {
    setAudioOpen(false);
  }, []);

  const handleListenFromSelection = useCallback(
    (payload: { readonly startLine: number | null; readonly text: string }) => {
      seekSeqRef.current += 1;
      setHasOpenedAudio(true);
      setAudioOpen(true);
      setAudioSeekRequest({
        id: seekSeqRef.current,
        startLine: payload.startLine,
        text: payload.text,
      });
    },
    []
  );

  const handleAudioJumpToSection = useCallback(
    (slug: string) => {
      const el = findHeadingBySlug(activeScrollElement, slug);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      setHash(slug);
    },
    [activeScrollElement, setHash]
  );

  const handleToggleMobileSidebar = useCallback(() => {
    setMobileSidebarOpen((prev) => !prev);
  }, []);

  const handleCloseMobileSidebar = useCallback(() => {
    setMobileSidebarOpen(false);
  }, []);

  const handleToggleMobileToc = useCallback(() => {
    setMobileTocOpen((prev) => !prev);
  }, []);

  const handleCloseMobileToc = useCallback(() => {
    setMobileTocOpen(false);
  }, []);

  const handleToggleZenMode = useCallback(() => {
    setZenMode((prev) => !prev);
  }, []);

  const handleExitZenMode = useCallback(() => {
    setZenMode(false);
  }, []);

  const handleOpenShortcuts = useCallback(() => {
    setShortcutsModalOpen(true);
  }, []);

  const handleCloseShortcuts = useCallback(() => {
    setShortcutsModalOpen(false);
  }, []);

  const handleToggleShortcuts = useCallback(() => {
    setShortcutsModalOpen((prev) => !prev);
  }, []);

  const handleFocusExplorer = useCallback(() => {
    setZenMode(false);
    if (window.innerWidth >= 1024) {
      setLeftPanelOpen(true);
    } else {
      setMobileSidebarOpen(true);
    }
    setFocusTreeTrigger((n) => n + 1);
  }, [setLeftPanelOpen]);

  const handleOpenLeftPanelFromZen = useCallback(() => {
    setZenMode(false);
    setLeftPanelOpen(true);
  }, [setLeftPanelOpen]);

  const handleOpenRightPanelFromZen = useCallback(() => {
    setZenMode(false);
    setRightPanelOpen(true);
  }, [setRightPanelOpen]);

  const handleSwapPanes = useCallback(() => {
    if (!selectedFile || !splitFile) return;
    navigateTo(splitFile.slug, { splitSlug: selectedFile.slug });
  }, [selectedFile, splitFile, navigateTo]);

  const handleCloseSplit = useCallback(() => {
    navigateTo(activeTab, { splitSlug: null, hash: '' });
  }, [activeTab, navigateTo]);

  const handleToggleSplitFromSidebar = useCallback(
    (slug: string) => {
      const nextSplit = splitSlug === slug ? null : slug;
      navigateTo(activeTab, { splitSlug: nextSplit, hash: '' });
      if (nextSplit) setActiveSplitPane('right');
    },
    [activeTab, splitSlug, navigateTo]
  );

  const handleScrollToTop = useCallback(() => {
    if (hash) {
      setHash('', { replace: true });
    }
    activeScrollElement?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeScrollElement, hash, setHash]);

  const handleExportPdf = useCallback(() => {
    const activeArticle = activeScrollElement?.querySelector('article');
    const targetFile =
      isSplitActive && activeSplitPane === 'right' ? splitFile : selectedFile;
    if (!activeArticle || !targetFile) return;

    void (async () => {
      try {
        const mermaidMod = (await import('./MermaidDiagram')) as {
          flushMermaidDiagramsForPrint?: (
            root?: ParentNode | null
          ) => Promise<void> | void;
        };
        if (typeof mermaidMod.flushMermaidDiagramsForPrint === 'function') {
          await mermaidMod.flushMermaidDiagramsForPrint(activeArticle);
          await new Promise<void>((resolve) => {
            window.requestAnimationFrame(() => resolve());
          });
        }
      } catch {
        // Proceed with print even if mermaid flush is unavailable
      }
      const freshArticle =
        activeScrollElement?.querySelector('article') ?? activeArticle;
      printArticleHtml(targetFile.title, freshArticle.innerHTML);
    })();
  }, [
    activeScrollElement,
    isSplitActive,
    activeSplitPane,
    splitFile,
    selectedFile,
  ]);

  // Global keyboard shortcuts
  useDocsKeyboardShortcuts({
    shortcutsModalOpen,
    mobileTocOpen,
    mobileSidebarOpen,
    zenMode,
    searchModalOpen,
    prevFile,
    nextFile,
    onCloseShortcuts: handleCloseShortcuts,
    onToggleShortcuts: handleToggleShortcuts,
    onCloseMobileToc: handleCloseMobileToc,
    onCloseMobileSidebar: handleCloseMobileSidebar,
    onExitZenMode: handleExitZenMode,
    onToggleZenMode: handleToggleZenMode,
    onToggleSearch: handleToggleSearch,
    onOpenSearch: handleOpenSearchDefault,
    onFocusExplorer: handleFocusExplorer,
    onToggleLeftPanel: toggleLeftPanel,
    onOpenLeftPanelFromZen: handleOpenLeftPanelFromZen,
    onToggleRightPanel: toggleRightPanel,
    onOpenRightPanelFromZen: handleOpenRightPanelFromZen,
    onToggleAudio: handleToggleAudio,
    onNavigateSlug: handleSelectTab,
  });

  const openTabsSet = useMemo(() => new Set(openTabs), [openTabs]);

  const sidebarResize = useSidebarResize({
    preferredWidth: leftPanelWidth,
    onCommitWidth: setLeftPanelWidth,
    onCollapse: collapseLeftPanel,
    workspaceRef,
    docsRootRef,
    isRightPanelOpen: Boolean(
      !zenMode && rightPanelOpen && selectedFile && hasTocItems
    ),
    isSplitActive,
    isEnabled: Boolean(!zenMode && leftPanelOpen),
  });

  const sidebarProps = useMemo<ComponentProps<typeof Sidebar>>(
    () => ({
      categories,
      selectedSlug: activeTab,
      onSelect: handleNavigateDoc,
      onToggleSplit: handleToggleSplitFromSidebar,
      openTabs: openTabsSet,
      splitSlug: isSplitActive ? splitSlug : null,
      canShowSplit,
      isResizing: sidebarResize.isResizing,
      focusTreeTrigger,
      vaults,
      currentVault: vault,
      vaultDocCounts,
      onVaultChange: handleVaultChange,
      highlightedMap: highlightedFolders,
      onToggleHighlightFolder: handleToggleHighlightFolder,
      onOpenGlobalSearch: handleOpenGlobalSearch,
    }),
    [
      categories,
      activeTab,
      handleNavigateDoc,
      handleToggleSplitFromSidebar,
      openTabsSet,
      isSplitActive,
      splitSlug,
      canShowSplit,
      sidebarResize.isResizing,
      focusTreeTrigger,
      vaults,
      vault,
      vaultDocCounts,
      handleVaultChange,
      highlightedFolders,
      handleToggleHighlightFolder,
      handleOpenGlobalSearch,
    ]
  );

  const activeReadingMinutes =
    (isSplitActive && activeSplitPane === 'right'
      ? splitFile?.readingMinutes
      : selectedFile?.readingMinutes) ?? 0;

  const activeDocTitle =
    (isSplitActive && activeSplitPane === 'right'
      ? splitFile?.title
      : selectedFile?.title) ?? 'Document';

  const activeAudioDocKey =
    isSplitActive && activeSplitPane === 'right' && splitFile
      ? `${vault}:${splitFile.slug}`
      : mainDocKey;

  return (
    <div
      ref={docsRootRef}
      data-docs-root="true"
      data-reader-paper={appearance.paperTheme}
      className="h-dvh w-full flex flex-col overflow-hidden bg-[var(--docs-chrome-bg)] text-[var(--docs-heading-fg)] transition-colors duration-200"
    >
      <a
        href="#docs-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-3.5 focus:py-1.5 focus:rounded-lg focus:bg-accent focus:text-[var(--accent-foreground,#000)] focus:font-bold focus:text-xs focus:shadow-lg focus:outline-none"
      >
        Skip to document content
      </a>

      {!zenMode && (
        <DocsHeader
          mobileSidebarOpen={mobileSidebarOpen}
          onToggleMobileSidebar={handleToggleMobileSidebar}
          leftPanelOpen={leftPanelOpen}
          onToggleLeftPanel={toggleLeftPanel}
          rightPanelOpen={rightPanelOpen}
          onToggleRightPanel={toggleRightPanel}
          zenMode={zenMode}
          onToggleZenMode={handleToggleZenMode}
          activeVaultName={vault}
          activeVaultLabel={activeVaultLabel}
          activeCategoryLabel={activeCategoryLabel}
          activeFileTitle={selectedFile?.title}
          appearance={appearance}
          onAppearanceChange={handleAppearanceChange}
          codeTheme={codeTheme}
          onCodeThemeChange={handleCodeThemeChange}
          codeWrap={codeWrap}
          onToggleCodeWrap={toggleCodeWrap}
          audioOpen={audioOpen}
          onToggleAudio={handleToggleAudio}
          onOpenSearch={handleOpenSearchDefault}
          onOpenShortcuts={handleOpenShortcuts}
          onExportPdf={handleExportPdf}
        />
      )}

      {zenMode && (
        <div
          data-docs-ui="true"
          className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-40 flex items-center gap-1.5"
        >
          <button
            type="button"
            onClick={handleExitZenMode}
            aria-label="Exit Zen focus mode"
            title="Exit Zen Focus (Esc or \)"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--docs-elevated-bg)]/90 backdrop-blur-md border border-[var(--docs-border)] text-[var(--docs-muted-fg)] hover:text-accent-text hover:border-accent shadow-lg opacity-60 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[opacity,color,border-color]"
          >
            <HiArrowsPointingIn aria-hidden="true" className="w-3.5 h-3.5" />
            <span>Exit Zen</span>
            <kbd className="text-[10px] font-mono opacity-75">Esc</kbd>
          </button>
        </div>
      )}

      <div
        ref={workspaceRef}
        className="flex-1 flex min-h-0 relative overflow-hidden"
      >
        {!zenMode && (
          <MobileSidebarDrawer
            isOpen={mobileSidebarOpen}
            onClose={handleCloseMobileSidebar}
            sidebarProps={sidebarProps}
          />
        )}

        {!zenMode && leftPanelOpen && (
          <aside
            id="docs-left-sidebar"
            aria-label="Documentation navigation"
            className="hidden lg:flex relative shrink-0 h-full lg:w-[var(--docs-sidebar-w,272px)] border-r border-[var(--docs-border)]"
          >
            <div
              className={cn(
                'flex-1 min-w-0 h-full transition-opacity duration-150',
                sidebarResize.willCollapse && 'opacity-45'
              )}
            >
              <Sidebar {...sidebarProps} />
            </div>

            {sidebarResize.willCollapse && (
              <div
                aria-live="polite"
                className="pointer-events-none absolute top-1/2 left-full ml-2.5 -translate-y-1/2 z-30 whitespace-nowrap rounded-md px-2.5 py-1 bg-[var(--docs-elevated-bg)] border border-[var(--docs-border)] text-[11px] font-medium text-[var(--docs-heading-fg)] shadow-md"
              >
                Release to hide
              </div>
            )}

            <div
              {...sidebarResize.separatorProps}
              className="group/sash absolute top-0 bottom-0 -right-[6px] w-[10px] z-20 touch-none cursor-col-resize focus-visible:outline-none"
            >
              <div
                aria-hidden="true"
                className={cn(
                  'absolute top-0 bottom-0 left-[4px] w-[3px] -translate-x-1/2 rounded-full transition-[opacity,background-color] duration-150',
                  sidebarResize.isResizing
                    ? 'opacity-100 bg-accent delay-0'
                    : 'opacity-0 bg-accent/70 group-hover/sash:opacity-100 group-hover/sash:delay-100 group-focus-visible/sash:opacity-100 group-focus-visible/sash:bg-accent group-focus-visible/sash:delay-0'
                )}
              />
            </div>
          </aside>
        )}

        <div className="flex-1 min-w-0 flex flex-col h-full bg-[var(--docs-canvas-bg)] relative transition-colors duration-200">
          {!zenMode && (
            <TabBar
              tabs={openTabs}
              activeTab={activeTab}
              splitSlug={isSplitActive ? splitSlug : null}
              files={files}
              categories={categories}
              vaultName={vault}
              onSelectTab={handleSelectTab}
              onCloseTab={handleCloseTab}
              onCloseOtherTabs={handleCloseOtherTabs}
              onSplitTab={handleToggleSplitFromSidebar}
            />
          )}

          {/* Mobile Section Bar + Non-Layout-Shifting Overlay TOC (isolates useActiveHeading) */}
          {!zenMode && selectedFile && hasTocItems && (
            <MobileTocBar
              isOpen={mobileTocOpen}
              onToggle={handleToggleMobileToc}
              onClose={handleCloseMobileToc}
              content={activeTocContent}
              tocItems={tocItems}
              scrollElement={activeScrollElement}
              onSelectSlug={handleTocSelect}
            />
          )}

          {/* GPU-Composited Reading Progress Indicator */}
          {selectedFile && (
            <div
              aria-hidden="true"
              className="h-[2px] w-full bg-black/[0.03] dark:bg-white/[0.04] shrink-0 overflow-hidden"
            >
              <div
                ref={progressBarRef}
                className="h-full w-full bg-accent origin-left will-change-transform"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
          )}

          <main
            id="docs-main-content"
            tabIndex={-1}
            className="flex-1 min-h-0 relative focus:outline-none"
          >
            {mobileTocOpen && (
              <div
                aria-hidden="true"
                onClick={handleCloseMobileToc}
                className="absolute inset-0 z-10 bg-black/25 lg:hidden"
              />
            )}

            {manifestLoading && files.length === 0 ? (
              <div
                role="status"
                aria-live="polite"
                className="max-w-3xl mx-auto px-5 sm:px-8 lg:px-10 py-10 space-y-4 animate-pulse"
              >
                <div className="h-3 w-32 rounded bg-gray-200 dark:bg-white/10" />
                <div className="h-7 w-2/3 rounded-lg bg-gray-200 dark:bg-white/10" />
                <div className="space-y-2.5 pt-4">
                  <div className="h-3.5 w-full rounded bg-gray-200/80 dark:bg-white/8" />
                  <div className="h-3.5 w-11/12 rounded bg-gray-200/80 dark:bg-white/8" />
                  <div className="h-3.5 w-4/5 rounded bg-gray-200/80 dark:bg-white/8" />
                </div>
                <span className="sr-only">Loading vault index…</span>
              </div>
            ) : manifestError && files.length === 0 ? (
              <div className="max-w-2xl mx-auto px-6 py-12">
                <DocLoadError
                  message={manifestError}
                  onRetry={retryManifestLoad}
                />
              </div>
            ) : files.length === 0 ? (
              <div className="p-10 text-center text-sm text-[var(--docs-muted-fg)]">
                No files found in this vault.
              </div>
            ) : isSplitActive && splitFile && selectedFile ? (
              <DynamicSplitPaneViewer
                mainFile={selectedFile}
                mainContent={mainContent}
                mainLoading={mainLoading}
                mainError={mainError}
                onRetryMain={handleRetryLoad}
                mainCategoryLabel={activeCategoryLabel}
                mainPrevFile={prevFile}
                mainNextFile={nextFile}
                mainFolderGlossary={mainFolderGlossary}
                mainGlossaryMeta={mainGlossaryMeta}
                onOpenMainGlossary={handleOpenMainGlossary}
                splitFile={splitFile}
                splitContent={splitContent}
                splitLoading={splitLoading}
                splitError={splitError}
                onRetrySplit={handleRetryLoad}
                splitCategoryLabel={splitCategoryLabel}
                splitPrevFile={splitPrevFile}
                splitNextFile={splitNextFile}
                splitFolderGlossary={splitFolderGlossary}
                splitGlossaryMeta={splitGlossaryMeta}
                onOpenSplitGlossary={handleOpenSplitGlossary}
                activeHash={hash}
                hashTrigger={hashTrigger}
                files={files}
                activePane={activeSplitPane}
                onActivePaneChange={setActiveSplitPane}
                onActiveScrollElChange={setSplitScrollEl}
                scrollProgressStore={scrollProgressStore}
                isScrollProgressReady={scrollProgressReady}
                onScrollRestored={syncReadingProgress}
                onMainFileSelect={handleNavigateDoc}
                onSplitFileSelect={handleSplitPaneFileSelect}
                onNavigateHash={handleNavigateHash}
                onSwapPanes={handleSwapPanes}
                onCloseSplit={handleCloseSplit}
                codeTheme={codeTheme}
                codeWrap={codeWrap}
                appearance={appearance}
                audioOpen={audioOpen}
                categoryLabelMap={categoryLabelMap}
                vaultName={vault}
                vaultLabel={activeVaultLabel}
                knownVaults={knownVaultNames}
              />
            ) : selectedFile ? (
              <div
                ref={setSingleScrollEl}
                className="h-full overflow-y-auto scrollbar-thin"
              >
                <DocRenderer
                  file={selectedFile}
                  content={mainContent}
                  isLoading={mainLoading}
                  loadError={mainError}
                  onRetryLoad={handleRetryLoad}
                  activeHash={hash}
                  hashTrigger={hashTrigger}
                  files={files}
                  onFileSelect={handleNavigateDoc}
                  onNavigateHash={handleNavigateHash}
                  codeTheme={codeTheme}
                  codeWrap={codeWrap}
                  appearance={appearance}
                  audioOpen={audioOpen}
                  categoryLabelMap={categoryLabelMap}
                  vaultName={vault}
                  vaultLabel={activeVaultLabel}
                  categoryLabel={activeCategoryLabel}
                  knownVaults={knownVaultNames}
                  prevFile={prevFile}
                  nextFile={nextFile}
                  folderGlossary={mainFolderGlossary}
                  glossaryFileMeta={mainGlossaryMeta}
                  onOpenGlossary={handleOpenMainGlossary}
                />
              </div>
            ) : (
              <div className="p-12 text-center">
                <h2 className="text-base font-bold text-[var(--docs-heading-fg)] mb-1.5">
                  Document not found
                </h2>
                <p className="text-xs text-[var(--docs-muted-fg)] mb-4">
                  The requested document &ldquo;{activeTab}&rdquo; does not
                  exist in this vault.
                </p>
                <button
                  type="button"
                  onClick={() => handleNavigateDoc(files[0].slug)}
                  className="brutal-btn px-3.5 py-1.5 text-xs font-bold"
                >
                  Open first document
                </button>
              </div>
            )}

            {/* Floating Back to Top Button on Long Guides */}
            {showBackToTop && (
              <button
                type="button"
                onClick={handleScrollToTop}
                aria-label="Scroll back to top"
                title="Back to top"
                className={cn(
                  'fixed lg:absolute right-4 z-20 w-10 h-10 lg:w-9 lg:h-9 rounded-full bg-[var(--docs-elevated-bg)]/95 backdrop-blur-xs border border-[var(--docs-border)] text-[var(--docs-heading-fg)] hover:border-accent hover:text-accent-text shadow-lg flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[bottom,color,border-color]',
                  audioOpen
                    ? 'bottom-[max(7.5rem,calc(env(safe-area-inset-bottom)+7rem))]'
                    : 'bottom-[max(1rem,calc(env(safe-area-inset-bottom)+0.75rem))]'
                )}
              >
                <HiArrowUp aria-hidden="true" className="w-4 h-4" />
              </button>
            )}

            {/* Kokoro Web Worker / Hybrid Audio Reader (dynamically loaded on first open) */}
            {hasOpenedAudio && (
              <DynamicDocsAudioPlayer
                isOpen={audioOpen && Boolean(selectedFile)}
                onClose={handleCloseAudio}
                docKey={activeAudioDocKey}
                docTitle={activeDocTitle}
                vaultLabel={activeVaultLabel}
                markdown={activeAudioMarkdown}
                seekRequest={audioSeekRequest}
                onReadingSyncChange={setReadingSync}
                onJumpToSection={handleAudioJumpToSection}
              />
            )}

            {/* Contextual Text-Selection Floating Pill */}
            <SelectionActionToolbar
              scrollElement={activeScrollElement}
              docTitle={activeDocTitle}
              onListenFromHere={handleListenFromSelection}
              onSearchSelection={handleOpenGlobalSearch}
            />
          </main>
        </div>

        {!zenMode && rightPanelOpen && selectedFile && hasTocItems && (
          <aside
            aria-label="Table of contents"
            className={cn(
              'w-56 2xl:w-64 shrink-0 h-full border-l border-[var(--docs-border)] bg-[var(--docs-chrome-bg)]',
              prefsHydrated ? 'hidden lg:block' : 'hidden 2xl:block'
            )}
          >
            <TableOfContents
              items={tocItems}
              content={activeTocContent}
              scrollElement={activeScrollElement}
              onItemSelect={handleTocSelect}
              readingMinutes={activeReadingMinutes}
            />
          </aside>
        )}
      </div>

      {/* Obsidian / Wikipedia-style Internal Link Hover Preview */}
      <DocLinkPreviewPopover
        vaults={vaults}
        vaultMeta={vaultMetaMap}
        currentVault={vault}
        canShowSplit={canShowSplit}
        onNavigateDoc={handleNavigateDoc}
      />

      {/* Cambridge English-Chinese Inline Glossary Popover */}
      <CambridgeTermPopover
        enabled={appearance.glossaryHighlights}
        glossariesByCategory={glossariesByCategory}
        files={files}
        currentVault={vault}
        canShowSplit={canShowSplit}
        onNavigateDoc={handleNavigateDoc}
        onOpenGlossaryEntry={handleOpenGlossaryEntry}
      />

      {hasOpenedSearch && (
        <DynamicGlobalSearchModal
          isOpen={searchModalOpen}
          initialQuery={searchInitialQuery}
          onClose={handleCloseSearch}
          vaults={vaults}
          vaultMeta={vaultMetaMap}
          currentVault={vault}
          recentDocs={recentDocs}
          onSelectDoc={handleNavigateDoc}
          onSelectVault={handleVaultChange}
        />
      )}

      {shortcutsModalOpen && (
        <DynamicKeyboardShortcutsModal
          isOpen={shortcutsModalOpen}
          onClose={handleCloseShortcuts}
        />
      )}
    </div>
  );
}
