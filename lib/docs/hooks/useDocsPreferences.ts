'use client';

import { useState, useEffect, useCallback } from 'react';
import type { RecentDocEntry } from '@/types';
import { useTheme } from '@/components/theme';
import {
  DEFAULT_READER_APPEARANCE,
  isValidReaderFontFamily,
  isValidReaderFontSize,
  isValidReaderLineWidth,
  isValidReaderPaperTheme,
  type ReaderAppearancePrefs,
} from '@/components/docs/ReaderAppearancePicker';
import { DOCS_STORAGE_KEYS } from '../vault-registry';
import { isValidCodeTheme, type CodeThemeId } from '../code-themes';
import { DEFAULT_SIDEBAR_WIDTH, clampSidebarWidth } from '../useSidebarResize';

const MAX_RECENT_DOCS = 8;

interface StoredPrefs {
  readonly leftPanelOpen?: boolean;
  readonly leftPanelWidth?: number;
  readonly rightPanelOpen?: boolean;
  readonly codeTheme?: CodeThemeId;
  readonly userPickedCodeTheme?: boolean;
  readonly codeWrap?: boolean;
  readonly appearance?: Partial<ReaderAppearancePrefs>;
}

export function useDocsPreferences(isUrlHydrated: boolean) {
  const { resolvedTheme } = useTheme();

  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [leftPanelWidth, setLeftPanelWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [prefsHydrated, setPrefsHydrated] = useState(false);
  const [canShowSplit, setCanShowSplit] = useState(true);
  const [appearance, setAppearance] = useState<ReaderAppearancePrefs>(
    DEFAULT_READER_APPEARANCE
  );
  const [codeTheme, setCodeTheme] = useState<CodeThemeId>('github-dark');
  const [userPickedCodeTheme, setUserPickedCodeTheme] = useState(false);
  const [codeWrap, setCodeWrap] = useState(false);
  const [highlightedFolders, setHighlightedFolders] = useState<
    Record<string, boolean>
  >({});
  const [recentDocs, setRecentDocs] = useState<RecentDocEntry[]>([]);

  // Hydrate UI preferences, highlighted folders, recent docs, and responsive media queries
  useEffect(() => {
    const splitMq = window.matchMedia('(min-width: 768px)');
    const updateSplitMq = () => setCanShowSplit(splitMq.matches);
    updateSplitMq();
    splitMq.addEventListener('change', updateSplitMq);

    let hasStoredLeft = false;
    let hasStoredRight = false;

    try {
      const rawPrefs = window.localStorage.getItem(DOCS_STORAGE_KEYS.prefs);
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
        DOCS_STORAGE_KEYS.highlightedFolders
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

      const rawRecent = window.localStorage.getItem(DOCS_STORAGE_KEYS.recent);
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
    if (!isUrlHydrated || !prefsHydrated) return;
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
      window.localStorage.setItem(
        DOCS_STORAGE_KEYS.prefs,
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [
    isUrlHydrated,
    prefsHydrated,
    leftPanelOpen,
    leftPanelWidth,
    rightPanelOpen,
    codeTheme,
    userPickedCodeTheme,
    codeWrap,
    appearance,
  ]);

  // Follow light/dark site theme until user explicitly picks a code theme
  useEffect(() => {
    if (!userPickedCodeTheme && resolvedTheme) {
      setCodeTheme(resolvedTheme === 'dark' ? 'github-dark' : 'github');
    }
  }, [resolvedTheme, userPickedCodeTheme]);

  const toggleLeftPanel = useCallback(() => {
    setLeftPanelOpen((prev) => !prev);
  }, []);

  const collapseLeftPanel = useCallback(() => {
    setLeftPanelOpen(false);
  }, []);

  const toggleRightPanel = useCallback(() => {
    setRightPanelOpen((prev) => !prev);
  }, []);

  const handleAppearanceChange = useCallback(
    (patch: Partial<ReaderAppearancePrefs>) => {
      setAppearance((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const handleCodeThemeChange = useCallback((theme: CodeThemeId) => {
    setUserPickedCodeTheme(true);
    setCodeTheme(theme);
  }, []);

  const toggleCodeWrap = useCallback(() => {
    setCodeWrap((prev) => !prev);
  }, []);

  const toggleHighlightFolder = useCallback(
    (vault: string, categoryName: string) => {
      const key = `${vault}:${categoryName}`;
      setHighlightedFolders((prev) => {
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
    []
  );

  const recordRecentDoc = useCallback((entry: RecentDocEntry) => {
    setRecentDocs((prev) => {
      const filtered = prev.filter(
        (r) => !(r.vault === entry.vault && r.slug === entry.slug)
      );
      const next = [entry, ...filtered].slice(0, MAX_RECENT_DOCS);
      try {
        window.localStorage.setItem(
          DOCS_STORAGE_KEYS.recent,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  return {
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
  } as const;
}
