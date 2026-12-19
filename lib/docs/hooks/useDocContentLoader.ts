'use client';

import {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
  startTransition,
} from 'react';
import type { FolderGlossary, InterviewFileMeta } from '@/types';
import {
  seedDocContent,
  getCachedDocContent,
  fetchDocContent,
  prefetchDocContent,
} from '../content-loader';
import {
  getCachedFolderGlossary,
  loadFolderGlossary,
  prefetchFolderGlossary,
} from '../glossary-loader';
import { findFolderGlossaryMeta } from '../glossary-utils';

const MAX_STATE_DOCS = 20;
const MAX_STATE_GLOSSARIES = 16;

function putBoundedRecord<T>(
  prev: Record<string, T>,
  key: string,
  value: T,
  maxEntries: number,
  pinnedKeys: ReadonlySet<string>
): Record<string, T> {
  if (prev[key] === value) return prev;
  const next: Record<string, T> = {};
  for (const [k, v] of Object.entries(prev)) {
    if (k !== key) {
      next[k] = v;
    }
  }
  next[key] = value;

  const keys = Object.keys(next);
  if (keys.length > maxEntries) {
    let excess = keys.length - maxEntries;
    for (const k of keys) {
      if (excess <= 0) break;
      if (k === key || pinnedKeys.has(k)) continue;
      delete next[k];
      excess -= 1;
    }
  }
  return next;
}

interface InitialDocSeed {
  readonly vault: string;
  readonly slug: string;
  readonly content: string;
}

interface UseDocContentLoaderOptions {
  readonly vault: string;
  readonly files: readonly InterviewFileMeta[];
  readonly selectedFile: InterviewFileMeta | null;
  readonly splitFile: InterviewFileMeta | null;
  readonly prevFile: InterviewFileMeta | null;
  readonly nextFile: InterviewFileMeta | null;
  readonly isSplitActive: boolean;
  readonly initialDoc?: InitialDocSeed | null;
}

export function useDocContentLoader({
  vault,
  files,
  selectedFile,
  splitFile,
  prevFile,
  nextFile,
  isSplitActive,
  initialDoc,
}: UseDocContentLoaderOptions) {
  const [loadedContents, setLoadedContents] = useState<Record<string, string>>(
    () =>
      initialDoc
        ? { [`${initialDoc.vault}:${initialDoc.slug}`]: initialDoc.content }
        : {}
  );
  const loadedContentsRef = useRef(loadedContents);
  useEffect(() => {
    loadedContentsRef.current = loadedContents;
  }, [loadedContents]);

  const [loadingDocs, setLoadingDocs] = useState<Record<string, boolean>>({});
  const [errorDocs, setErrorDocs] = useState<Record<string, string>>({});
  const [retryCounter, setRetryCounter] = useState(0);

  const [loadedGlossaries, setLoadedGlossaries] = useState<
    Record<string, FolderGlossary>
  >({});
  const loadedGlossariesRef = useRef(loadedGlossaries);
  useEffect(() => {
    loadedGlossariesRef.current = loadedGlossaries;
  }, [loadedGlossaries]);

  // Seed initial SSR document content in an effect (never during render)
  useEffect(() => {
    if (initialDoc) {
      seedDocContent(initialDoc.vault, initialDoc.slug, initialDoc.content);
    }
  }, [initialDoc]);

  const mainDocKey = selectedFile ? `${vault}:${selectedFile.slug}` : '';
  const splitDocKey = splitFile ? `${vault}:${splitFile.slug}` : '';

  // On-demand fetch for selectedFile and splitFile (no loadedContents in deps)
  useEffect(() => {
    const targets = [
      selectedFile,
      ...(isSplitActive && splitFile ? [splitFile] : []),
    ].filter((f): f is InterviewFileMeta => f !== null);

    if (targets.length === 0) return;

    const pinned = new Set<string>(
      targets.map((target) => `${vault}:${target.slug}`)
    );
    let cancelled = false;

    for (const target of targets) {
      const key = `${vault}:${target.slug}`;
      if (loadedContentsRef.current[key] !== undefined) continue;

      const memCached = getCachedDocContent(vault, target.slug);
      if (memCached !== undefined) {
        setLoadedContents((prev) =>
          putBoundedRecord(prev, key, memCached, MAX_STATE_DOCS, pinned)
        );
        continue;
      }

      setLoadingDocs((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
      setErrorDocs((prev) => {
        if (!(key in prev)) return prev;
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });

      fetchDocContent(vault, target)
        .then((text) => {
          if (cancelled) return;
          startTransition(() => {
            setLoadedContents((prev) =>
              putBoundedRecord(prev, key, text, MAX_STATE_DOCS, pinned)
            );
          });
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
          setLoadingDocs((prev) => {
            if (!(key in prev)) return prev;
            const copy = { ...prev };
            delete copy[key];
            return copy;
          });
        });
    }

    return () => {
      cancelled = true;
    };
  }, [vault, selectedFile, splitFile, isSplitActive, retryCounter]);

  const mainContent = mainDocKey ? loadedContents[mainDocKey] : undefined;
  const mainLoading = mainDocKey ? Boolean(loadingDocs[mainDocKey]) : false;
  const mainError = mainDocKey ? (errorDocs[mainDocKey] ?? null) : null;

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

  // Zero-404 on-demand load of folder glossary for active main & split categories
  // (no loadedGlossaries in deps)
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

    const pinned = new Set<string>(
      categoriesToLoad.map((category) => `${vault}:${category}`)
    );
    let cancelled = false;

    for (const category of categoriesToLoad) {
      const meta = findFolderGlossaryMeta(files, category);
      if (!meta) continue;

      const key = `${vault}:${category}`;
      if (loadedGlossariesRef.current[key]) continue;

      const syncCached = getCachedFolderGlossary(vault, category, meta.slug);
      if (syncCached) {
        startTransition(() => {
          setLoadedGlossaries((prev) =>
            putBoundedRecord(
              prev,
              key,
              syncCached,
              MAX_STATE_GLOSSARIES,
              pinned
            )
          );
        });
        continue;
      }

      loadFolderGlossary(vault, category, files)
        .then((parsed) => {
          if (cancelled || !parsed) return;
          startTransition(() => {
            setLoadedGlossaries((prev) =>
              putBoundedRecord(prev, key, parsed, MAX_STATE_GLOSSARIES, pinned)
            );
          });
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

  // Prefetch adjacent documents and their folder glossaries once current article loads
  useEffect(() => {
    if (!mainContent) return;
    const timer = setTimeout(() => {
      prefetchDocContent(vault, prevFile);
      prefetchDocContent(vault, nextFile);
      if (prevFile && prevFile.category !== selectedFile?.category) {
        prefetchFolderGlossary(vault, prevFile.category, files);
      }
      if (nextFile && nextFile.category !== selectedFile?.category) {
        prefetchFolderGlossary(vault, nextFile.category, files);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [vault, mainContent, prevFile, nextFile, selectedFile?.category, files]);

  const handleRetryLoad = useCallback(() => {
    setRetryCounter((c) => c + 1);
  }, []);

  return {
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
  } as const;
}
