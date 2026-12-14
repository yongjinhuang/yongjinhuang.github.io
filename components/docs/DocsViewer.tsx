'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  HiChevronDown,
  HiListBullet,
  HiArrowUp,
  HiArrowsPointingIn,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import type {
  FolderGlossary,
  InterviewFileMeta,
  InterviewMetaCategory,
  VaultInfo,
  RecentDocEntry,
} from '@/types';
import {
  useFileSelection,
  printArticleHtml,
  seedDocContent,
  getCachedDocContent,
  fetchDocContent,
  prefetchDocContent,
  findHeadingBySlug,
  findFolderGlossaryMeta,
  getCachedFolderGlossary,
  loadFolderGlossary,
  parseFolderGlossary,
  DEFAULT_SIDEBAR_WIDTH,
  clampSidebarWidth,
  useSidebarResize,
} from '@/lib/docs';
import { useTheme } from '@/components/theme';
import { DocsHeader } from './DocsHeader';
import { Sidebar } from './Sidebar';
import { MarkdownContent } from './MarkdownContent';
import { HtmlVaultDocument } from './HtmlSandboxPreview';
import { GlossaryVaultDocument } from './GlossaryVaultDocument';
import {
  TableOfContents,
  getFilteredTocItems,
  useActiveHeading,
} from './TableOfContents';
import { TabBar } from './TabBar';
import { SplitPaneViewer } from './SplitPaneViewer';
import { GlobalSearchModal } from './GlobalSearchModal';
import {
  DocsAudioPlayer,
  type AudioSeekRequest,
  type AudioReadingSyncState,
} from './DocsAudioPlayer';
import { isValidCodeTheme, type CodeThemeId } from '@/lib/docs/code-themes';
import {
  DEFAULT_READER_APPEARANCE,
  isValidReaderFontFamily,
  isValidReaderFontSize,
  isValidReaderLineWidth,
  isValidReaderPaperTheme,
  type ReaderAppearancePrefs,
} from './ReaderAppearancePicker';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
import { SelectionActionToolbar } from './SelectionActionToolbar';
import { DocLinkPreviewPopover } from './DocLinkPreviewPopover';
import { CambridgeTermPopover } from './CambridgeTermPopover';

const MAX_TABS = 10;
const MAX_RECENT_DOCS = 8;
const DEFAULT_VAULT = 'mental-model';
const EMPTY_FILES: readonly InterviewFileMeta[] = [];
const EMPTY_CATEGORIES: readonly InterviewMetaCategory[] = [];

const STORAGE_KEYS = {
  workspaces: 'docs-workspaces-v1',
  prefs: 'docs-ui-prefs-v1',
  recent: 'docs-recent-docs-v1',
  highlightedFolders: 'docs-highlighted-folders-v1',
} as const;

interface StoredPrefs {
  readonly leftPanelOpen?: boolean;
  readonly leftPanelWidth?: number;
  readonly rightPanelOpen?: boolean;
  readonly codeTheme?: CodeThemeId;
  readonly userPickedCodeTheme?: boolean;
  readonly codeWrap?: boolean;
  readonly appearance?: Partial<ReaderAppearancePrefs>;
}

interface StoredWorkspaces {
  readonly tabsByVault?: Record<string, string[]>;
  readonly lastActiveByVault?: Record<string, string>;
}

export interface VaultMetaData {
  readonly categories: readonly InterviewMetaCategory[];
  readonly files: readonly InterviewFileMeta[];
}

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
  const vaultMeta = useMemo<Readonly<Record<string, VaultMetaData>>>(
    () =>
      Object.fromEntries(
        Object.entries(rawVaultMeta).map(([name, meta]) => [
          name,
          {
            categories: meta.categories,
            files:
              meta.files.length > 0
                ? meta.files
                : meta.categories.flatMap((c) => c.files),
          },
        ])
      ),
    [rawVaultMeta]
  );

  const firstVault =
    vaults.find((v) => v.name === DEFAULT_VAULT)?.name ??
    vaults[0]?.name ??
    DEFAULT_VAULT;
  const defaultSlug = vaultMeta[firstVault]?.files[0]?.slug ?? '';

  if (initialDoc) {
    seedDocContent(initialDoc.vault, initialDoc.slug, initialDoc.content);
  }

  const sel = useFileSelection({ defaultSlug, defaultVault: firstVault });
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
  } = sel;

  const knownVaultNames = useMemo(() => vaults.map((v) => v.name), [vaults]);
  const activeVaultInfo =
    vaults.find((v) => v.name === vault) ?? vaults[0] ?? null;
  const activeVaultLabel = activeVaultInfo?.label ?? vault;

  const files = vaultMeta[vault]?.files ?? EMPTY_FILES;
  const categories = vaultMeta[vault]?.categories ?? EMPTY_CATEGORIES;

  // Per-vault tabs & last-active slug
  const [tabsByVault, setTabsByVault] = useState<Record<string, string[]>>(
    () => (defaultSlug ? { [firstVault]: [defaultSlug] } : {})
  );
  const [lastActiveByVault, setLastActiveByVault] = useState<
    Record<string, string>
  >(() => (defaultSlug ? { [firstVault]: defaultSlug } : {}));
  const workspaceHydratedRef = useRef(false);

  // Loaded markdown contents cache mirrored into React state
  const [loadedContents, setLoadedContents] = useState<Record<string, string>>(
    () =>
      initialDoc
        ? { [`${initialDoc.vault}:${initialDoc.slug}`]: initialDoc.content }
        : {}
  );
  const [loadingDocs, setLoadingDocs] = useState<Record<string, boolean>>({});
  const [errorDocs, setErrorDocs] = useState<Record<string, string>>({});
  const [retryCounter, setRetryCounter] = useState(0);
  const [loadedGlossaries, setLoadedGlossaries] = useState<
    Record<string, FolderGlossary>
  >({});
  const [hashTrigger, setHashTrigger] = useState(0);

  // Layout & UI state
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [leftPanelWidth, setLeftPanelWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [prefsHydrated, setPrefsHydrated] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [focusTreeTrigger, setFocusTreeTrigger] = useState(0);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const docsRootRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const mobileDrawerRef = useRef<HTMLElement>(null);
  const prevMobileFocusRef = useRef<HTMLElement | null>(null);
  const [appearance, setAppearance] = useState<ReaderAppearancePrefs>(
    DEFAULT_READER_APPEARANCE
  );
  const [canShowSplit, setCanShowSplit] = useState(true);
  const [activeSplitPane, setActiveSplitPane] = useState<'left' | 'right'>(
    'left'
  );
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const [audioOpen, setAudioOpen] = useState(false);
  const [audioSeekRequest, setAudioSeekRequest] =
    useState<AudioSeekRequest | null>(null);
  const [readingSync, setReadingSync] = useState<AudioReadingSyncState>({
    activeLine: null,
    isPlaying: false,
    followAlong: true,
  });
  const seekSeqRef = useRef(0);
  const [highlightedFolders, setHighlightedFolders] = useState<
    Record<string, boolean>
  >({});
  const [recentDocs, setRecentDocs] = useState<RecentDocEntry[]>([]);

  // Scroll & progress tracking
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [singleScrollEl, setSingleScrollEl] = useState<HTMLDivElement | null>(
    null
  );
  const [splitScrollEl, setSplitScrollEl] = useState<HTMLElement | null>(null);
  const scrollPositionsRef = useRef<Record<string, number>>({});
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const drawerTouchStartRef = useRef<{ x: number; y: number } | null>(null);

  const setSingleContainerRef = useCallback((el: HTMLDivElement | null) => {
    contentRef.current = el;
    setSingleScrollEl(el);
  }, []);

  const { resolvedTheme } = useTheme();
  const [codeTheme, setCodeTheme] = useState<CodeThemeId>('github-dark');
  const [userPickedCodeTheme, setUserPickedCodeTheme] = useState(false);
  const [codeWrap, setCodeWrap] = useState(false);

  // Hydrate UI preferences, highlighted folders, recent docs, and responsive media queries
  useEffect(() => {
    const splitMq = window.matchMedia('(min-width: 768px)');
    const updateSplitMq = () => setCanShowSplit(splitMq.matches);
    updateSplitMq();
    splitMq.addEventListener('change', updateSplitMq);

    let hasStoredLeft = false;
    let hasStoredRight = false;

    try {
      const rawPrefs = window.localStorage.getItem(STORAGE_KEYS.prefs);
      if (rawPrefs) {
        const parsed = JSON.parse(rawPrefs) as StoredPrefs;
        if (typeof parsed.leftPanelOpen === 'boolean') {
          setLeftPanelOpen(parsed.leftPanelOpen);
          hasStoredLeft = true;
        }
        if (
          typeof parsed.leftPanelWidth === 'number' &&
          Number.isFinite(parsed.leftPanelWidth)
        ) {
          setLeftPanelWidth(clampSidebarWidth(parsed.leftPanelWidth));
        }
        if (typeof parsed.rightPanelOpen === 'boolean') {
          setRightPanelOpen(parsed.rightPanelOpen);
          hasStoredRight = true;
        }
        if (parsed.userPickedCodeTheme && isValidCodeTheme(parsed.codeTheme)) {
          setUserPickedCodeTheme(true);
          setCodeTheme(parsed.codeTheme);
        }
        if (typeof parsed.codeWrap === 'boolean') {
          setCodeWrap(parsed.codeWrap);
        }
        if (parsed.appearance && typeof parsed.appearance === 'object') {
          const ap = parsed.appearance;
          setAppearance({
            fontFamily: isValidReaderFontFamily(ap.fontFamily)
              ? ap.fontFamily
              : DEFAULT_READER_APPEARANCE.fontFamily,
            fontSize: isValidReaderFontSize(ap.fontSize)
              ? ap.fontSize
              : DEFAULT_READER_APPEARANCE.fontSize,
            lineWidth: isValidReaderLineWidth(ap.lineWidth)
              ? ap.lineWidth
              : DEFAULT_READER_APPEARANCE.lineWidth,
            paperTheme: isValidReaderPaperTheme(ap.paperTheme)
              ? ap.paperTheme
              : DEFAULT_READER_APPEARANCE.paperTheme,
            codeLineNumbers:
              typeof ap.codeLineNumbers === 'boolean'
                ? ap.codeLineNumbers
                : DEFAULT_READER_APPEARANCE.codeLineNumbers,
            glossaryHighlights:
              typeof ap.glossaryHighlights === 'boolean'
                ? ap.glossaryHighlights
                : DEFAULT_READER_APPEARANCE.glossaryHighlights,
          });
        }
      }

      const rawFolders = window.localStorage.getItem(
        STORAGE_KEYS.highlightedFolders
      );
      if (rawFolders) {
        const parsedFolders = JSON.parse(rawFolders) as unknown;
        if (
          parsedFolders &&
          typeof parsedFolders === 'object' &&
          !Array.isArray(parsedFolders)
        ) {
          setHighlightedFolders(parsedFolders as Record<string, boolean>);
        }
      }

      const rawRecent = window.localStorage.getItem(STORAGE_KEYS.recent);
      if (rawRecent) {
        const parsedRecent = JSON.parse(rawRecent) as unknown;
        if (Array.isArray(parsedRecent)) {
          setRecentDocs(parsedRecent.slice(0, MAX_RECENT_DOCS));
        }
      }
    } catch {
      // Ignore localStorage read errors
    }

    if (!hasStoredRight && window.innerWidth < 1440) {
      setRightPanelOpen(false);
    }
    if (!hasStoredLeft && window.innerWidth < 1024) {
      setLeftPanelOpen(false);
    }
    setPrefsHydrated(true);

    return () => splitMq.removeEventListener('change', updateSplitMq);
  }, []);

  // Persist UI preferences
  useEffect(() => {
    if (!isHydrated || !prefsHydrated) return;
    try {
      const payload: StoredPrefs = {
        leftPanelOpen,
        leftPanelWidth,
        rightPanelOpen,
        codeTheme,
        userPickedCodeTheme,
        codeWrap,
        appearance,
      };
      window.localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(payload));
    } catch {
      // Ignore storage write errors
    }
  }, [
    isHydrated,
    prefsHydrated,
    leftPanelOpen,
    leftPanelWidth,
    rightPanelOpen,
    codeTheme,
    userPickedCodeTheme,
    codeWrap,
    appearance,
  ]);

  useEffect(() => {
    if (!userPickedCodeTheme && resolvedTheme) {
      setCodeTheme(resolvedTheme === 'dark' ? 'github-dark' : 'github');
    }
  }, [resolvedTheme, userPickedCodeTheme]);

  // Hydrate per-vault workspaces cleanly AFTER URL parameters have been read (fixes phantom tab bug)
  useEffect(() => {
    if (!isHydrated || workspaceHydratedRef.current) return;
    workspaceHydratedRef.current = true;

    const savedTabs: Record<string, string[]> = {};
    let savedActive: Record<string, string> = {};

    try {
      const rawWs = window.localStorage.getItem(STORAGE_KEYS.workspaces);
      if (rawWs) {
        const parsed = JSON.parse(rawWs) as StoredWorkspaces;
        if (parsed.tabsByVault && typeof parsed.tabsByVault === 'object') {
          for (const [vName, slugs] of Object.entries(parsed.tabsByVault)) {
            if (!Array.isArray(slugs)) continue;
            const validFiles = new Set(
              (vaultMeta[vName]?.files ?? []).map((f) => f.slug)
            );
            const filtered = slugs.filter((s) => validFiles.has(s));
            if (filtered.length > 0) {
              savedTabs[vName] = filtered.slice(0, MAX_TABS);
            }
          }
        }
        if (
          parsed.lastActiveByVault &&
          typeof parsed.lastActiveByVault === 'object'
        ) {
          savedActive = { ...parsed.lastActiveByVault };
        }
      }
    } catch {
      // Ignore storage read errors
    }

    const currentValidSlugs = new Set(
      (vaultMeta[vault]?.files ?? []).map((f) => f.slug)
    );
    const resolvedActive = currentValidSlugs.has(activeTab)
      ? activeTab
      : (vaultMeta[vault]?.files[0]?.slug ?? '');

    const initialVaultTabs = hasExplicitUrlParams
      ? [
          resolvedActive,
          ...(splitSlug &&
          splitSlug !== resolvedActive &&
          currentValidSlugs.has(splitSlug)
            ? [splitSlug]
            : []),
        ].filter(Boolean)
      : Array.from(
          new Set([
            ...(savedTabs[vault] ?? []),
            ...(resolvedActive ? [resolvedActive] : []),
          ])
        ).slice(0, MAX_TABS);

    setTabsByVault({
      ...savedTabs,
      [vault]: initialVaultTabs,
    });
    setLastActiveByVault({
      ...savedActive,
      ...(resolvedActive ? { [vault]: resolvedActive } : {}),
    });

    if (resolvedActive && resolvedActive !== activeTab) {
      setActiveTab(resolvedActive, { replace: true });
    }
  }, [
    isHydrated,
    hasExplicitUrlParams,
    vault,
    activeTab,
    splitSlug,
    vaultMeta,
    setActiveTab,
  ]);

  // Persist workspaces when tabs or active doc change
  useEffect(() => {
    if (!workspaceHydratedRef.current) return;
    try {
      const payload: StoredWorkspaces = {
        tabsByVault,
        lastActiveByVault,
      };
      window.localStorage.setItem(
        STORAGE_KEYS.workspaces,
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [tabsByVault, lastActiveByVault]);

  // Keep activeTab and mobile splitSlug synced into current vault's openTabs
  useEffect(() => {
    if (!isHydrated) return;
    const validSlugs = new Set(files.map((f) => f.slug));
    if (files.length > 0 && !validSlugs.has(activeTab)) {
      const fallback = files[0].slug;
      setActiveTab(fallback, { replace: true });
      return;
    }

    if (!activeTab || !validSlugs.has(activeTab)) return;

    setLastActiveByVault((prev) =>
      prev[vault] === activeTab ? prev : { ...prev, [vault]: activeTab }
    );

    setTabsByVault((prev) => {
      const current = (prev[vault] ?? []).filter((s) => validSlugs.has(s));
      const toEnsure = [
        activeTab,
        ...(!canShowSplit && splitSlug && validSlugs.has(splitSlug)
          ? [splitSlug]
          : []),
      ];

      let next = [...current];
      let changed = next.length !== (prev[vault]?.length ?? 0);
      for (const slug of toEnsure) {
        if (!next.includes(slug)) {
          next.push(slug);
          changed = true;
        }
      }

      if (next.length > MAX_TABS) {
        const evictIdx = next.findIndex(
          (s) => s !== activeTab && s !== splitSlug
        );
        if (evictIdx >= 0) {
          next = [...next.slice(0, evictIdx), ...next.slice(evictIdx + 1)];
          changed = true;
        }
      }

      return changed ? { ...prev, [vault]: next } : prev;
    });
  }, [
    isHydrated,
    vault,
    files,
    activeTab,
    splitSlug,
    canShowSplit,
    setActiveTab,
  ]);

  const openTabs = useMemo(() => {
    const raw = tabsByVault[vault];
    if (raw && raw.length > 0) return raw;
    return activeTab ? [activeTab] : [];
  }, [tabsByVault, vault, activeTab]);

  const categoryLabelMap = useMemo(
    () => new Map(categories.map((c) => [c.name, c.label])),
    [categories]
  );

  const selectedIdx = files.findIndex((f) => f.slug === activeTab);
  const selectedFile = selectedIdx >= 0 ? files[selectedIdx] : null;
  const activeCategoryLabel = selectedFile
    ? (categoryLabelMap.get(selectedFile.category) ?? selectedFile.category)
    : '';
  const prevFile = selectedIdx > 0 ? files[selectedIdx - 1] : null;
  const nextFile =
    selectedIdx >= 0 && selectedIdx < files.length - 1
      ? files[selectedIdx + 1]
      : null;

  const splitIdx = splitSlug
    ? files.findIndex((f) => f.slug === splitSlug)
    : -1;
  const splitFile = splitIdx >= 0 ? files[splitIdx] : null;
  const splitPrevFile = splitIdx > 0 ? files[splitIdx - 1] : null;
  const splitNextFile =
    splitIdx >= 0 && splitIdx < files.length - 1 ? files[splitIdx + 1] : null;
  const splitCategoryLabel = splitFile
    ? (categoryLabelMap.get(splitFile.category) ?? splitFile.category)
    : '';

  const isSplitActive = Boolean(canShowSplit && splitFile && selectedFile);

  // On-demand fetch for selectedFile and splitFile
  useEffect(() => {
    const targets = [
      selectedFile,
      ...(isSplitActive && splitFile ? [splitFile] : []),
    ].filter((f): f is InterviewFileMeta => f !== null);

    let cancelled = false;

    for (const target of targets) {
      const key = `${vault}:${target.slug}`;
      if (loadedContents[key] !== undefined) continue;

      const memCached = getCachedDocContent(vault, target.slug);
      if (memCached !== undefined) {
        setLoadedContents((prev) => ({ ...prev, [key]: memCached }));
        continue;
      }

      setLoadingDocs((prev) => ({ ...prev, [key]: true }));
      setErrorDocs((prev) => {
        if (!(key in prev)) return prev;
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });

      fetchDocContent(vault, target)
        .then((text) => {
          if (cancelled) return;
          setLoadedContents((prev) => ({ ...prev, [key]: text }));
        })
        .catch((err) => {
          if (cancelled) return;
          setErrorDocs((prev) => ({
            ...prev,
            [key]:
              err instanceof Error ? err.message : 'Unable to load document',
          }));
        })
        .finally(() => {
          if (cancelled) return;
          setLoadingDocs((prev) => ({ ...prev, [key]: false }));
        });
    }

    return () => {
      cancelled = true;
    };
  }, [
    vault,
    selectedFile,
    splitFile,
    isSplitActive,
    loadedContents,
    retryCounter,
  ]);

  const mainDocKey = selectedFile ? `${vault}:${selectedFile.slug}` : '';
  const mainContent = mainDocKey ? loadedContents[mainDocKey] : undefined;
  const mainLoading = mainDocKey ? Boolean(loadingDocs[mainDocKey]) : false;
  const mainError = mainDocKey ? (errorDocs[mainDocKey] ?? null) : null;

  const splitDocKey = splitFile ? `${vault}:${splitFile.slug}` : '';
  const splitContent = splitDocKey ? loadedContents[splitDocKey] : undefined;
  const splitLoading = splitDocKey ? Boolean(loadingDocs[splitDocKey]) : false;
  const splitError = splitDocKey ? (errorDocs[splitDocKey] ?? null) : null;

  const mainGlossaryMeta = useMemo(
    () =>
      selectedFile
        ? findFolderGlossaryMeta(files, selectedFile.category)
        : null,
    [files, selectedFile]
  );
  const splitGlossaryMeta = useMemo(
    () =>
      splitFile ? findFolderGlossaryMeta(files, splitFile.category) : null,
    [files, splitFile]
  );

  // Zero-404 on-demand load of folder glossary for active main (and split) category
  useEffect(() => {
    const categoriesToLoad = Array.from(
      new Set(
        [
          selectedFile?.category,
          isSplitActive ? splitFile?.category : undefined,
        ].filter((c): c is string => Boolean(c))
      )
    );
    if (categoriesToLoad.length === 0) return;

    let cancelled = false;

    for (const category of categoriesToLoad) {
      const meta = findFolderGlossaryMeta(files, category);
      if (!meta) continue;

      const key = `${vault}:${category}`;
      if (loadedGlossaries[key]) continue;

      const syncCached = getCachedFolderGlossary(vault, category);
      if (syncCached) {
        setLoadedGlossaries((prev) =>
          prev[key] ? prev : { ...prev, [key]: syncCached }
        );
        continue;
      }

      loadFolderGlossary(vault, category, files)
        .then((parsed) => {
          if (cancelled || !parsed) return;
          setLoadedGlossaries((prev) =>
            prev[key] ? prev : { ...prev, [key]: parsed }
          );
        })
        .catch(() => {
          // Ignore glossary load failures
        });
    }

    return () => {
      cancelled = true;
    };
  }, [
    vault,
    files,
    selectedFile?.category,
    splitFile?.category,
    isSplitActive,
    loadedGlossaries,
    retryCounter,
  ]);

  const glossariesByCategory = useMemo(() => {
    const map: Record<string, FolderGlossary> = {};
    const prefix = `${vault}:`;
    for (const [k, v] of Object.entries(loadedGlossaries)) {
      if (k.startsWith(prefix)) {
        map[k.slice(prefix.length)] = v;
      }
    }
    return map;
  }, [loadedGlossaries, vault]);

  const mainFolderGlossary = selectedFile
    ? (glossariesByCategory[selectedFile.category] ?? null)
    : null;
  const splitFolderGlossary = splitFile
    ? (glossariesByCategory[splitFile.category] ?? null)
    : null;

  // Prefetch adjacent documents once current article loads
  useEffect(() => {
    if (!mainContent) return;
    const timer = setTimeout(() => {
      prefetchDocContent(vault, prevFile);
      prefetchDocContent(vault, nextFile);
    }, 150);
    return () => clearTimeout(timer);
  }, [vault, mainContent, prevFile, nextFile]);

  // Update browser document.title & recent documents history
  useEffect(() => {
    if (!selectedFile) return;
    document.title = `${selectedFile.title} — ${activeVaultLabel} | Docs`;

    if (!isHydrated) return;
    setRecentDocs((prev) => {
      const entry: RecentDocEntry = {
        vault,
        vaultLabel: activeVaultLabel,
        categoryLabel: activeCategoryLabel,
        slug: selectedFile.slug,
        title: selectedFile.title,
      };
      const filtered = prev.filter(
        (r) => !(r.vault === entry.vault && r.slug === entry.slug)
      );
      const next = [entry, ...filtered].slice(0, MAX_RECENT_DOCS);
      try {
        window.localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, [isHydrated, vault, activeVaultLabel, activeCategoryLabel, selectedFile]);

  // Active scroll container & active TOC content (supports both single and split pane!)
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
  }, [activeTocFile, rawActiveContent]);
  const tocItems = useMemo(
    () => getFilteredTocItems(activeTocContent),
    [activeTocContent]
  );
  const hasTocItems = tocItems.length > 0;
  const activeHeadingSlug = useActiveHeading(tocItems, activeScrollElement);
  const activeHeadingIdx = useMemo(
    () => tocItems.findIndex((item) => item.slug === activeHeadingSlug),
    [tocItems, activeHeadingSlug]
  );
  const activeHeadingItem =
    activeHeadingIdx >= 0 ? tocItems[activeHeadingIdx] : tocItems[0];

  // Track reading progress ratio via GPU-composited scaleX (0 React re-renders!) + ResizeObserver
  useEffect(() => {
    const el = activeScrollElement;
    if (!el) {
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = 'scaleX(0)';
      }
      setShowBackToTop(false);
      return;
    }

    const computeProgress = () => {
      const maxScroll = el.scrollHeight - el.clientHeight;
      const ratio =
        maxScroll > 8 ? Math.min(1, Math.max(0, el.scrollTop / maxScroll)) : 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
      const nextBackToTop = el.scrollTop > 560;
      setShowBackToTop((prev) =>
        prev === nextBackToTop ? prev : nextBackToTop
      );
    };

    computeProgress();
    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        computeProgress();
      });
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && el.firstElementChild) {
      ro = new ResizeObserver(() => onScroll());
      ro.observe(el.firstElementChild);
    }
    return () => {
      el.removeEventListener('scroll', onScroll);
      ro?.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [activeScrollElement, rawActiveContent]);

  // Scroll restoration or #hash deep-link scrolling when document or hash changes
  useEffect(() => {
    setMobileTocOpen(false);
    const scrollRoot = activeScrollElement ?? singleScrollEl;
    if (!scrollRoot) return;

    if (hash) {
      const targetContent =
        isSplitActive && activeSplitPane === 'right'
          ? splitContent
          : mainContent;
      if (!targetContent) return;
      const raf = window.requestAnimationFrame(() => {
        const target = findHeadingBySlug(scrollRoot, hash);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
      return () => window.cancelAnimationFrame(raf);
    }

    if (singleScrollEl) {
      singleScrollEl.scrollTo({
        top: scrollPositionsRef.current[`${vault}:${activeTab}`] ?? 0,
        behavior: 'instant',
      });
    }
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

  const saveCurrentScrollPosition = useCallback(() => {
    if (contentRef.current && activeTab) {
      scrollPositionsRef.current[`${vault}:${activeTab}`] =
        contentRef.current.scrollTop;
    }
  }, [vault, activeTab]);

  const handleNavigateDoc = useCallback(
    (
      slug: string,
      options?: { vault?: string; hash?: string; split?: boolean }
    ) => {
      const targetVault = options?.vault ?? vault;
      saveCurrentScrollPosition();

      if (options?.hash) {
        setHashTrigger((n) => n + 1);
      }

      if (options?.split && canShowSplit && targetVault === vault) {
        setSplitSlug(slug);
        if (options.hash !== undefined) {
          setHash(options.hash);
        }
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
    [
      vault,
      activeTab,
      activeScrollElement,
      canShowSplit,
      saveCurrentScrollPosition,
      setSplitSlug,
      setHash,
      navigateTo,
    ]
  );

  const handleAppearanceChange = useCallback(
    (patch: Partial<ReaderAppearancePrefs>) => {
      setAppearance((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  // Global keyboard shortcuts: Cmd/Ctrl+K, Cmd/Ctrl+Shift+E, '/', '\', '[', ']', '?', Alt+Left/Right, Alt+L, and Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;

      if (e.key === 'Escape') {
        if (shortcutsModalOpen) {
          setShortcutsModalOpen(false);
          return;
        }
        if (mobileTocOpen) {
          setMobileTocOpen(false);
          return;
        }
        if (mobileSidebarOpen) {
          setMobileSidebarOpen(false);
          return;
        }
        if (zenMode) {
          setZenMode(false);
          return;
        }
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchInitialQuery('');
        setSearchModalOpen((prev) => !prev);
        return;
      }

      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === 'e'
      ) {
        e.preventDefault();
        if (zenMode) setZenMode(false);
        if (window.innerWidth >= 1024) {
          setLeftPanelOpen(true);
        } else {
          setMobileSidebarOpen(true);
        }
        setFocusTreeTrigger((n) => n + 1);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        setZenMode((prev) => !prev);
        return;
      }

      const target = e.target instanceof HTMLElement ? e.target : null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if (isEditable || searchModalOpen) return;

      if (e.altKey && !e.metaKey && !e.ctrlKey) {
        if (e.key === 'ArrowLeft' && prevFile) {
          e.preventDefault();
          handleNavigateDoc(prevFile.slug);
          return;
        }
        if (e.key === 'ArrowRight' && nextFile) {
          e.preventDefault();
          handleNavigateDoc(nextFile.slug);
          return;
        }
        if (e.key.toLowerCase() === 'l') {
          e.preventDefault();
          setAudioOpen((prev) => !prev);
          return;
        }
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        setSearchInitialQuery('');
        setSearchModalOpen(true);
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsModalOpen((prev) => !prev);
      } else if (e.key === '\\') {
        e.preventDefault();
        setZenMode((prev) => !prev);
      } else if (e.key === '[') {
        e.preventDefault();
        if (zenMode) {
          setZenMode(false);
          setLeftPanelOpen(true);
        } else {
          setLeftPanelOpen((prev) => !prev);
        }
      } else if (e.key === ']') {
        e.preventDefault();
        if (zenMode) {
          setZenMode(false);
          setRightPanelOpen(true);
        } else {
          setRightPanelOpen((prev) => !prev);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    shortcutsModalOpen,
    mobileTocOpen,
    mobileSidebarOpen,
    zenMode,
    searchModalOpen,
    prevFile,
    nextFile,
    handleNavigateDoc,
  ]);

  const handleCloseTab = useCallback(
    (slug: string) => {
      setTabsByVault((prev) => {
        const current = prev[vault] ?? [];
        const next = current.filter((s) => s !== slug);
        if (next.length === 0) return prev;
        if (slug === activeTab) {
          const nextIdx = Math.min(current.indexOf(slug), next.length - 1);
          setActiveTab(next[nextIdx]);
        }
        return { ...prev, [vault]: next };
      });
      if (slug === splitSlug) setSplitSlug(null);
    },
    [vault, activeTab, splitSlug, setActiveTab, setSplitSlug]
  );

  const handleCloseOtherTabs = useCallback(
    (keepSlug: string) => {
      const kept = [
        keepSlug,
        ...(isSplitActive && splitSlug && splitSlug !== keepSlug
          ? [splitSlug]
          : []),
      ];
      setTabsByVault((prev) => ({ ...prev, [vault]: kept }));
    },
    [vault, isSplitActive, splitSlug]
  );

  const handleVaultChange = useCallback(
    (nextVault: string) => {
      if (nextVault === vault) {
        setMobileSidebarOpen(false);
        return;
      }
      saveCurrentScrollPosition();
      const targetFiles = vaultMeta[nextVault]?.files ?? [];
      const savedSlug = lastActiveByVault[nextVault];
      const targetSlug =
        savedSlug && targetFiles.some((f) => f.slug === savedSlug)
          ? savedSlug
          : (targetFiles[0]?.slug ?? '');
      setVault(nextVault, targetSlug);
      setMobileSidebarOpen(false);
    },
    [vault, vaultMeta, lastActiveByVault, saveCurrentScrollPosition, setVault]
  );

  const handleToggleHighlightFolder = useCallback(
    (categoryName: string) => {
      const key = `${vault}:${categoryName}`;
      setHighlightedFolders((prev) => {
        const currentlyOn = Boolean(prev[key] || prev[categoryName]);
        const next = { ...prev, [key]: !currentlyOn };
        if (categoryName in next) {
          delete next[categoryName];
        }
        try {
          window.localStorage.setItem(
            STORAGE_KEYS.highlightedFolders,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage write errors
        }
        return next;
      });
    },
    [vault]
  );

  const handleRetryLoad = useCallback(() => {
    setRetryCounter((c) => c + 1);
  }, []);

  const handleNavigateHash = useCallback(
    (nextHash: string) => {
      setHashTrigger((n) => n + 1);
      setHash(nextHash);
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
        setHash(opts.hash);
      }
      setSplitSlug(slug);
    },
    [vault, handleNavigateDoc, setSplitSlug, setHash]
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
        setSplitSlug(glossarySlug);
        setActiveSplitPane('right');
        if (nextHash !== undefined) {
          setHash(nextHash);
        }
        return;
      }

      handleNavigateDoc(glossarySlug, { hash: nextHash });
    },
    [
      files,
      selectedFile?.slug,
      splitFile?.slug,
      isSplitActive,
      canShowSplit,
      setSplitSlug,
      setHash,
      handleNavigateDoc,
    ]
  );

  const handleOpenGlobalSearch = useCallback((initialQuery = '') => {
    setMobileSidebarOpen(false);
    setSearchInitialQuery(initialQuery);
    setSearchModalOpen(true);
  }, []);

  const handleListenFromSelection = useCallback(
    (payload: { readonly startLine: number | null; readonly text: string }) => {
      seekSeqRef.current += 1;
      setAudioOpen(true);
      setAudioSeekRequest({
        id: seekSeqRef.current,
        startLine: payload.startLine,
        text: payload.text,
      });
    },
    []
  );

  // Synchronized Immersion Reading DOM highlight & smooth follow-along scroll
  useEffect(() => {
    const root = activeScrollElement;
    if (!root) return;

    const clearHighlights = () => {
      root
        .querySelectorAll<HTMLElement>('[data-tts-active="true"]')
        .forEach((el) => el.removeAttribute('data-tts-active'));
    };

    if (!audioOpen || readingSync.activeLine === null) {
      clearHighlights();
      return;
    }

    const targetLine = readingSync.activeLine;
    const candidates = Array.from(
      root.querySelectorAll<HTMLElement>('article [data-source-line]')
    );
    if (candidates.length === 0) return;

    let bestEl: HTMLElement | null = null;
    for (const el of candidates) {
      const start = Number(el.getAttribute('data-source-line'));
      const end = Number(el.getAttribute('data-source-end-line') ?? start);
      if (!Number.isFinite(start)) continue;
      if (start === targetLine) {
        // Prefer innermost matching node (e.g. inner <p> inside <blockquote> or <li>)
        bestEl = el;
      } else if (
        start <= targetLine &&
        targetLine <= end &&
        (!bestEl ||
          Number(bestEl.getAttribute('data-source-line')) !== targetLine)
      ) {
        bestEl = el;
      }
    }

    if (!bestEl) {
      for (const el of candidates) {
        const start = Number(el.getAttribute('data-source-line'));
        if (Number.isFinite(start) && start <= targetLine) {
          bestEl = el;
        } else if (Number.isFinite(start) && start > targetLine) {
          break;
        }
      }
    }

    clearHighlights();
    if (!bestEl) return;

    bestEl.setAttribute('data-tts-active', 'true');

    if (readingSync.isPlaying && readingSync.followAlong) {
      const rootRect = root.getBoundingClientRect();
      const elRect = bestEl.getBoundingClientRect();
      const comfortTop = rootRect.top + rootRect.height * 0.16;
      const comfortBottom = rootRect.bottom - rootRect.height * 0.28;
      if (elRect.top < comfortTop || elRect.bottom > comfortBottom) {
        const nextTop =
          root.scrollTop + (elRect.top - rootRect.top) - rootRect.height * 0.34;
        root.scrollTo({
          top: Math.max(0, nextTop),
          behavior: 'smooth',
        });
      }
    }

    return () => {
      bestEl?.removeAttribute('data-tts-active');
    };
  }, [
    audioOpen,
    readingSync.activeLine,
    readingSync.isPlaying,
    readingSync.followAlong,
    activeScrollElement,
    activeTocContent,
  ]);

  const handleExportPdf = useCallback(() => {
    const activeArticle = activeScrollElement?.querySelector('article');
    const targetFile =
      isSplitActive && activeSplitPane === 'right' ? splitFile : selectedFile;
    if (activeArticle && targetFile) {
      printArticleHtml(targetFile.title, activeArticle.innerHTML);
    }
  }, [
    activeScrollElement,
    isSplitActive,
    activeSplitPane,
    splitFile,
    selectedFile,
  ]);

  const vaultDocCounts = useMemo(
    () =>
      Object.fromEntries(
        vaults.map((v) => [v.name, vaultMeta[v.name]?.files.length ?? 0])
      ),
    [vaults, vaultMeta]
  );

  const openTabsSet = useMemo(() => new Set(openTabs), [openTabs]);

  const handleToggleSplitFromSidebar = useCallback(
    (slug: string) => {
      const nextSplit = splitSlug === slug ? null : slug;
      setSplitSlug(nextSplit);
      if (nextSplit) setActiveSplitPane('right');
    },
    [splitSlug, setSplitSlug]
  );

  const handleCollapseLeftPanel = useCallback(() => {
    setLeftPanelOpen(false);
  }, []);

  const sidebarResize = useSidebarResize({
    preferredWidth: leftPanelWidth,
    onCommitWidth: setLeftPanelWidth,
    onCollapse: handleCollapseLeftPanel,
    workspaceRef,
    docsRootRef,
    isRightPanelOpen: Boolean(
      !zenMode && rightPanelOpen && selectedFile && hasTocItems
    ),
    isSplitActive,
    isEnabled: Boolean(!zenMode && leftPanelOpen),
  });

  // Mobile drawer Tab focus trap and focus restoration on dismiss
  useEffect(() => {
    if (!mobileSidebarOpen) return;
    prevMobileFocusRef.current = document.activeElement as HTMLElement | null;
    const raf = window.requestAnimationFrame(() => {
      const firstFocusable =
        mobileDrawerRef.current?.querySelector<HTMLElement>(
          'input:not(:disabled), button:not(:disabled), [tabindex="0"]'
        );
      firstFocusable?.focus();
    });

    const handleTrapKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !mobileDrawerRef.current) return;
      const focusables = mobileDrawerRef.current.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleTrapKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', handleTrapKey);
      prevMobileFocusRef.current?.focus?.();
    };
  }, [mobileSidebarOpen]);

  const sidebarProps = {
    categories,
    selectedSlug: activeTab,
    onSelect: (slug: string, options?: { split?: boolean }) =>
      handleNavigateDoc(slug, options),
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
  };

  const activeReadingMinutes =
    (isSplitActive && activeSplitPane === 'right'
      ? splitFile?.readingMinutes
      : selectedFile?.readingMinutes) ?? 0;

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
          onToggleMobileSidebar={() => setMobileSidebarOpen((p) => !p)}
          leftPanelOpen={leftPanelOpen}
          onToggleLeftPanel={() => setLeftPanelOpen((p) => !p)}
          rightPanelOpen={rightPanelOpen}
          onToggleRightPanel={() => setRightPanelOpen((p) => !p)}
          zenMode={zenMode}
          onToggleZenMode={() => setZenMode((p) => !p)}
          activeVaultName={vault}
          activeVaultLabel={activeVaultLabel}
          activeCategoryLabel={activeCategoryLabel}
          activeFileTitle={selectedFile?.title}
          appearance={appearance}
          onAppearanceChange={handleAppearanceChange}
          codeTheme={codeTheme}
          onCodeThemeChange={(theme) => {
            setUserPickedCodeTheme(true);
            setCodeTheme(theme);
          }}
          codeWrap={codeWrap}
          onToggleCodeWrap={() => setCodeWrap((prev) => !prev)}
          audioOpen={audioOpen}
          onToggleAudio={() => setAudioOpen((prev) => !prev)}
          onOpenSearch={() => handleOpenGlobalSearch('')}
          onOpenShortcuts={() => setShortcutsModalOpen(true)}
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
            onClick={() => setZenMode(false)}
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
        {!zenMode && mobileSidebarOpen && (
          <div
            aria-hidden="true"
            className="fixed inset-0 top-12 z-30 bg-black/50 backdrop-blur-[1px] lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}
        {!zenMode && (
          <aside
            ref={mobileDrawerRef}
            aria-label="Mobile documentation navigation"
            aria-hidden={!mobileSidebarOpen || undefined}
            inert={!mobileSidebarOpen || undefined}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) {
                drawerTouchStartRef.current = { x: t.clientX, y: t.clientY };
              }
            }}
            onTouchEnd={(e) => {
              const start = drawerTouchStartRef.current;
              drawerTouchStartRef.current = null;
              const end = e.changedTouches[0];
              if (!start || !end) return;
              const dx = end.clientX - start.x;
              const dy = end.clientY - start.y;
              if (dx < -55 && Math.abs(dy) < 45) {
                setMobileSidebarOpen(false);
              }
            }}
            className={cn(
              'fixed top-12 left-0 bottom-0 z-40 w-[min(19rem,86vw)] lg:hidden border-r border-[var(--docs-border)] transition-[transform,visibility] duration-200 overscroll-contain pl-[env(safe-area-inset-left)] bg-[var(--docs-chrome-bg)]',
              mobileSidebarOpen
                ? 'translate-x-0 visible'
                : '-translate-x-full invisible pointer-events-none'
            )}
          >
            {mobileSidebarOpen && <Sidebar {...sidebarProps} />}
          </aside>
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
              onSelectTab={(slug) => handleNavigateDoc(slug)}
              onCloseTab={handleCloseTab}
              onCloseOtherTabs={handleCloseOtherTabs}
              onSplitTab={(slug) => {
                const nextSplit = splitSlug === slug ? null : slug;
                setSplitSlug(nextSplit);
                if (nextSplit) setActiveSplitPane('right');
              }}
            />
          )}

          {/* Mobile Section Bar + Non-Layout-Shifting Overlay TOC */}
          {!zenMode && selectedFile && hasTocItems && (
            <div className="lg:hidden relative border-b border-[var(--docs-border)] bg-[var(--docs-chrome-bg)]/95 shrink-0 z-20">
              <button
                type="button"
                onClick={() => setMobileTocOpen((p) => !p)}
                aria-expanded={mobileTocOpen}
                aria-controls="docs-mobile-toc"
                className="w-full px-3 py-2.5 min-h-10 flex items-center justify-between gap-2 text-xs font-sans text-[var(--docs-body-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <HiListBullet
                    aria-hidden="true"
                    className="w-3.5 h-3.5 text-accent-text shrink-0"
                  />
                  <span className="truncate font-semibold text-[var(--docs-heading-fg)]">
                    {activeHeadingItem?.text || 'On this page'}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0 text-[11px] font-mono text-[var(--docs-muted-fg)]">
                  {activeHeadingIdx >= 0 && (
                    <span className="tabular-nums">
                      {activeHeadingIdx + 1}/{tocItems.length}
                    </span>
                  )}
                  <HiChevronDown
                    aria-hidden="true"
                    className={cn(
                      'w-3.5 h-3.5 text-accent-text transition-transform duration-200',
                      mobileTocOpen && 'rotate-180'
                    )}
                  />
                </span>
              </button>

              {mobileTocOpen && (
                <div
                  id="docs-mobile-toc"
                  className="absolute inset-x-0 top-full z-30 max-h-[60dvh] overflow-y-auto overscroll-contain border-b border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] shadow-xl"
                >
                  <TableOfContents
                    content={activeTocContent}
                    scrollElement={activeScrollElement}
                    activeSlugOverride={activeHeadingSlug}
                    onItemSelect={(slug) => {
                      setMobileTocOpen(false);
                      setHash(slug);
                    }}
                    hideHeader
                  />
                </div>
              )}
            </div>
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
                onClick={() => setMobileTocOpen(false)}
                className="absolute inset-0 z-10 bg-black/25 lg:hidden"
              />
            )}

            {files.length === 0 ? (
              <div className="p-10 text-center text-sm text-[var(--docs-muted-fg)]">
                No files found in this vault.
              </div>
            ) : isSplitActive && splitFile && selectedFile ? (
              <SplitPaneViewer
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
                onOpenMainGlossary={
                  mainGlossaryMeta
                    ? () =>
                        handleOpenCategoryGlossary(selectedFile.category, {
                          preferSplit: true,
                        })
                    : undefined
                }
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
                onOpenSplitGlossary={
                  splitGlossaryMeta
                    ? () =>
                        handleOpenCategoryGlossary(splitFile.category, {
                          preferSplit: true,
                        })
                    : undefined
                }
                activeHash={hash}
                hashTrigger={hashTrigger}
                files={files}
                activePane={activeSplitPane}
                onActivePaneChange={setActiveSplitPane}
                onActiveScrollElChange={setSplitScrollEl}
                onMainFileSelect={handleNavigateDoc}
                onSplitFileSelect={handleSplitPaneFileSelect}
                onNavigateHash={handleNavigateHash}
                onSwapPanes={() => {
                  const prevMain = selectedFile.slug;
                  const prevSplit = splitFile.slug;
                  navigateTo(prevSplit, { splitSlug: prevMain });
                }}
                onCloseSplit={() => setSplitSlug(null)}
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
                ref={setSingleContainerRef}
                onScroll={() => {
                  if (contentRef.current && activeTab) {
                    scrollPositionsRef.current[`${vault}:${activeTab}`] =
                      contentRef.current.scrollTop;
                  }
                }}
                className="h-full overflow-y-auto scrollbar-thin"
              >
                {selectedFile.kind === 'html' ? (
                  <HtmlVaultDocument
                    file={selectedFile}
                    content={mainContent}
                    isLoading={mainLoading}
                    loadError={mainError}
                    onRetryLoad={handleRetryLoad}
                    onFileSelect={handleNavigateDoc}
                    audioOpen={audioOpen}
                    categoryLabelMap={categoryLabelMap}
                    vaultName={vault}
                    vaultLabel={activeVaultLabel}
                    categoryLabel={activeCategoryLabel}
                    knownVaults={knownVaultNames}
                    prevFile={prevFile}
                    nextFile={nextFile}
                  />
                ) : selectedFile.kind === 'glossary' ? (
                  <GlossaryVaultDocument
                    file={selectedFile}
                    content={mainContent}
                    isLoading={mainLoading}
                    loadError={mainError}
                    onRetryLoad={handleRetryLoad}
                    activeHash={hash}
                    hashTrigger={hashTrigger}
                    audioOpen={audioOpen}
                    categoryLabelMap={categoryLabelMap}
                    files={files}
                    vaultName={vault}
                    vaultLabel={activeVaultLabel}
                    categoryLabel={activeCategoryLabel}
                    prevFile={prevFile}
                    nextFile={nextFile}
                    onFileSelect={handleNavigateDoc}
                    onNavigateHash={handleNavigateHash}
                  />
                ) : (
                  <MarkdownContent
                    file={selectedFile}
                    content={mainContent}
                    isLoading={mainLoading}
                    loadError={mainError}
                    onRetryLoad={handleRetryLoad}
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
                    onOpenGlossary={
                      mainGlossaryMeta
                        ? () =>
                            handleOpenCategoryGlossary(selectedFile.category, {
                              preferSplit: true,
                            })
                        : undefined
                    }
                  />
                )}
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
                onClick={() =>
                  activeScrollElement?.scrollTo({
                    top: 0,
                    behavior: 'smooth',
                  })
                }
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

            {/* Kokoro Web Worker / Hybrid Audio Reader */}
            <DocsAudioPlayer
              isOpen={audioOpen && Boolean(selectedFile)}
              onClose={() => setAudioOpen(false)}
              docKey={
                isSplitActive && activeSplitPane === 'right' && splitFile
                  ? `${vault}:${splitFile.slug}`
                  : mainDocKey
              }
              docTitle={
                (isSplitActive && activeSplitPane === 'right'
                  ? splitFile?.title
                  : selectedFile?.title) ?? 'Document'
              }
              vaultLabel={activeVaultLabel}
              markdown={activeAudioMarkdown}
              seekRequest={audioSeekRequest}
              onReadingSyncChange={setReadingSync}
              onJumpToSection={(slug) => {
                const el = findHeadingBySlug(activeScrollElement, slug);
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
                setHash(slug);
              }}
            />

            {/* Contextual Text-Selection Floating Pill */}
            <SelectionActionToolbar
              scrollElement={activeScrollElement}
              docTitle={
                (isSplitActive && activeSplitPane === 'right'
                  ? splitFile?.title
                  : selectedFile?.title) ?? 'Document'
              }
              onListenFromHere={handleListenFromSelection}
              onSearchSelection={(q) => handleOpenGlobalSearch(q)}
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
              content={activeTocContent}
              scrollElement={activeScrollElement}
              activeSlugOverride={activeHeadingSlug}
              onItemSelect={(slug) => setHash(slug)}
              readingMinutes={activeReadingMinutes}
            />
          </aside>
        )}
      </div>

      {/* Obsidian / Wikipedia-style Internal Link Hover Preview */}
      <DocLinkPreviewPopover
        vaults={vaults}
        vaultMeta={vaultMeta}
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
        onOpenGlossaryEntry={(category, entryId, opts) =>
          handleOpenCategoryGlossary(category, {
            hash: `term-${entryId}`,
            preferSplit: Boolean(opts?.split),
          })
        }
      />

      <GlobalSearchModal
        isOpen={searchModalOpen}
        initialQuery={searchInitialQuery}
        onClose={() => setSearchModalOpen(false)}
        vaults={vaults}
        vaultMeta={vaultMeta}
        currentVault={vault}
        recentDocs={recentDocs}
        onSelectDoc={handleNavigateDoc}
        onSelectVault={handleVaultChange}
      />

      <KeyboardShortcutsModal
        isOpen={shortcutsModalOpen}
        onClose={() => setShortcutsModalOpen(false)}
      />
    </div>
  );
}
