'use client';

import {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
  startTransition,
} from 'react';
import type {
  InterviewFileMeta,
  InterviewMetaCategory,
  VaultInfo,
  VaultMetaData,
} from '@/types';
import {
  seedVaultManifest,
  getCachedVaultManifest,
  loadVaultManifest,
  prefetchDocContent,
} from '../content-loader';
import { DOCS_STORAGE_KEYS } from '../vault-registry';
import { useIsomorphicLayoutEffect } from '@/lib/use-isomorphic-layout-effect';
import type { NavigateDocOptions } from './useFileSelection';

const MAX_TABS = 10;
const EMPTY_FILES: readonly InterviewFileMeta[] = [];
const EMPTY_CATEGORIES: readonly InterviewMetaCategory[] = [];

interface StoredWorkspaces {
  readonly tabsByVault?: Record<string, string[]>;
  readonly lastActiveByVault?: Record<string, string>;
}

function normalizeVaultMetaMap(
  raw: Readonly<Record<string, VaultMetaData>>
): Record<string, VaultMetaData> {
  const result: Record<string, VaultMetaData> = {};
  for (const [name, meta] of Object.entries(raw)) {
    result[name] = {
      categories: meta.categories,
      files:
        meta.files.length > 0
          ? meta.files
          : meta.categories.flatMap((c) => c.files),
    };
  }
  return result;
}

interface UseDocsWorkspacesOptions {
  readonly vaults: readonly VaultInfo[];
  readonly initialVaultMeta: Readonly<Record<string, VaultMetaData>>;
  readonly firstVault: string;
  readonly defaultSlug: string;
  readonly vault: string;
  readonly activeTab: string;
  readonly splitSlug: string | null;
  readonly isHydrated: boolean;
  readonly hasExplicitUrlParams: boolean;
  readonly canShowSplit: boolean;
  readonly setActiveTab: (
    slug: string,
    options?: { hash?: string; replace?: boolean }
  ) => void;
  readonly setSplitSlug: (
    slug: string | null,
    options?: { replace?: boolean }
  ) => void;
  readonly setVault: (
    vault: string,
    initialSlug?: string,
    options?: {
      splitSlug?: string | null;
      hash?: string;
      replace?: boolean;
    }
  ) => void;
  readonly navigateTo: (slug: string, options?: NavigateDocOptions) => void;
}

export function useDocsWorkspaces({
  vaults,
  initialVaultMeta,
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
}: UseDocsWorkspacesOptions) {
  const [vaultMetaMap, setVaultMetaMap] = useState<
    Record<string, VaultMetaData>
  >(() => normalizeVaultMetaMap(initialVaultMeta));
  const vaultMetaMapRef = useRef(vaultMetaMap);
  useIsomorphicLayoutEffect(() => {
    vaultMetaMapRef.current = vaultMetaMap;
  }, [vaultMetaMap]);

  const [manifestErrors, setManifestErrors] = useState<Record<string, string>>(
    {}
  );
  const [manifestRetryCounter, setManifestRetryCounter] = useState(0);

  // Per-vault tabs & last-active slug
  const [tabsByVault, setTabsByVault] = useState<Record<string, string[]>>(
    () => (defaultSlug ? { [firstVault]: [defaultSlug] } : {})
  );
  const tabsByVaultRef = useRef(tabsByVault);
  useIsomorphicLayoutEffect(() => {
    tabsByVaultRef.current = tabsByVault;
  }, [tabsByVault]);

  const [lastActiveByVault, setLastActiveByVault] = useState<
    Record<string, string>
  >(() => (defaultSlug ? { [firstVault]: defaultSlug } : {}));
  const lastActiveByVaultRef = useRef(lastActiveByVault);
  useIsomorphicLayoutEffect(() => {
    lastActiveByVaultRef.current = lastActiveByVault;
  }, [lastActiveByVault]);

  const workspaceHydratedRef = useRef(false);
  const [workspacesHydrated, setWorkspacesHydrated] = useState(false);

  const knownVaultSet = useMemo(
    () => new Set(vaults.map((v) => v.name)),
    [vaults]
  );

  // Seed SSR-provided manifests into the shared client manifest cache
  useEffect(() => {
    const normalized = normalizeVaultMetaMap(initialVaultMeta);
    for (const [name, meta] of Object.entries(normalized)) {
      seedVaultManifest(name, meta);
    }
  }, [initialVaultMeta]);

  const loadManifestIntoState = useCallback(
    (
      vaultName: string,
      isCancelled?: () => boolean
    ): Promise<VaultMetaData | null> => {
      if (!vaultName || !knownVaultSet.has(vaultName)) {
        return Promise.resolve(null);
      }
      const existing = vaultMetaMapRef.current[vaultName];
      if (existing) return Promise.resolve(existing);

      const cached = getCachedVaultManifest(vaultName);
      if (cached) {
        setVaultMetaMap((prev) =>
          prev[vaultName] ? prev : { ...prev, [vaultName]: cached }
        );
        return Promise.resolve(cached);
      }

      setManifestErrors((prev) => {
        if (!(vaultName in prev)) return prev;
        const copy = { ...prev };
        delete copy[vaultName];
        return copy;
      });

      return loadVaultManifest(vaultName)
        .then((loaded) => {
          if (isCancelled?.()) return null;
          startTransition(() => {
            setVaultMetaMap((prev) =>
              prev[vaultName] ? prev : { ...prev, [vaultName]: loaded }
            );
            setManifestErrors((prev) => {
              if (!(vaultName in prev)) return prev;
              const copy = { ...prev };
              delete copy[vaultName];
              return copy;
            });
          });
          return loaded;
        })
        .catch((err) => {
          if (isCancelled?.()) return null;
          const message =
            err instanceof Error
              ? err.message
              : `Unable to load manifest for ${vaultName}`;
          setManifestErrors((prev) => ({ ...prev, [vaultName]: message }));
          return null;
        });
    },
    [knownVaultSet]
  );

  // Load manifest on demand whenever the active vault is not yet in state
  useEffect(() => {
    let cancelled = false;
    void loadManifestIntoState(vault, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [vault, loadManifestIntoState, manifestRetryCounter]);

  const activeVaultMeta = vaultMetaMap[vault];
  const isVaultLoaded = Boolean(activeVaultMeta);
  const manifestError = manifestErrors[vault] ?? null;
  const manifestLoading =
    !isVaultLoaded && knownVaultSet.has(vault) && manifestError === null;

  const files = activeVaultMeta?.files ?? EMPTY_FILES;
  const categories = activeVaultMeta?.categories ?? EMPTY_CATEGORIES;

  // Hydrate per-vault workspaces synchronously before paint AFTER URL parameters have been read,
  // preserving savedTabs for vaults whose manifests are not yet loaded.
  useIsomorphicLayoutEffect(() => {
    if (!isHydrated || workspaceHydratedRef.current) return;
    workspaceHydratedRef.current = true;

    const savedTabs: Record<string, string[]> = {};
    let savedActive: Record<string, string> = {};
    const currentMetaMap = vaultMetaMapRef.current;

    try {
      const rawWs = window.localStorage.getItem(DOCS_STORAGE_KEYS.workspaces);
      if (rawWs) {
        const parsed = JSON.parse(rawWs) as StoredWorkspaces;
        if (
          parsed.tabsByVault &&
          typeof parsed.tabsByVault === 'object' &&
          !Array.isArray(parsed.tabsByVault)
        ) {
          for (const [vName, slugs] of Object.entries(parsed.tabsByVault)) {
            if (!Array.isArray(slugs)) continue;
            const stringSlugs = slugs.filter(
              (s): s is string => typeof s === 'string' && s.length > 0
            );
            const loadedMeta = currentMetaMap[vName];
            if (loadedMeta) {
              const validFiles = new Set(loadedMeta.files.map((f) => f.slug));
              const filtered = stringSlugs.filter((s) => validFiles.has(s));
              if (filtered.length > 0) {
                savedTabs[vName] = filtered.slice(0, MAX_TABS);
              }
            } else if (stringSlugs.length > 0) {
              // Keep unloaded vault tabs intact until that vault's manifest loads
              savedTabs[vName] = stringSlugs.slice(0, MAX_TABS);
            }
          }
        }
        if (
          parsed.lastActiveByVault &&
          typeof parsed.lastActiveByVault === 'object' &&
          !Array.isArray(parsed.lastActiveByVault)
        ) {
          const validActive: Record<string, string> = {};
          for (const [vName, slug] of Object.entries(
            parsed.lastActiveByVault
          )) {
            if (typeof slug === 'string' && slug.length > 0) {
              validActive[vName] = slug;
            }
          }
          savedActive = validActive;
        }
      }
    } catch {
      // Ignore storage read errors
    }

    const loadedCurrentMeta = currentMetaMap[vault];
    if (loadedCurrentMeta) {
      const currentValidSlugs = new Set(
        loadedCurrentMeta.files.map((f) => f.slug)
      );
      const resolvedActive = currentValidSlugs.has(activeTab)
        ? activeTab
        : (loadedCurrentMeta.files[0]?.slug ?? '');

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
    } else {
      // Current vault manifest is still loading (e.g. deep-link to non-default vault).
      // Preserve saved tabs and wait for manifest arrival to validate slugs.
      const fallbackActive = activeTab || savedActive[vault] || '';
      const initialVaultTabs = hasExplicitUrlParams
        ? [
            fallbackActive,
            ...(splitSlug && splitSlug !== fallbackActive ? [splitSlug] : []),
          ].filter(Boolean)
        : Array.from(
            new Set([
              ...(savedTabs[vault] ?? []),
              ...(fallbackActive ? [fallbackActive] : []),
            ])
          ).slice(0, MAX_TABS);

      setTabsByVault({
        ...savedTabs,
        ...(initialVaultTabs.length > 0 ? { [vault]: initialVaultTabs } : {}),
      });
      setLastActiveByVault({
        ...savedActive,
        ...(fallbackActive ? { [vault]: fallbackActive } : {}),
      });
    }

    setWorkspacesHydrated(true);
  }, [
    isHydrated,
    hasExplicitUrlParams,
    vault,
    activeTab,
    splitSlug,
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
        DOCS_STORAGE_KEYS.workspaces,
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [tabsByVault, lastActiveByVault]);

  // Keep activeTab and mobile splitSlug synced into current vault's openTabs once manifest is loaded
  useEffect(() => {
    if (!isHydrated || !isVaultLoaded) return;
    const validSlugs = new Set(files.map((f) => f.slug));

    if (files.length > 0 && !validSlugs.has(activeTab)) {
      const savedForVault = lastActiveByVaultRef.current[vault];
      const fallback =
        savedForVault && validSlugs.has(savedForVault)
          ? savedForVault
          : files[0].slug;
      setActiveTab(fallback, { replace: true });
      return;
    }

    if (splitSlug && !validSlugs.has(splitSlug)) {
      setSplitSlug(null, { replace: true });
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
    isVaultLoaded,
    vault,
    files,
    activeTab,
    splitSlug,
    canShowSplit,
    setActiveTab,
    setSplitSlug,
  ]);

  const openTabs = useMemo(() => {
    const raw = tabsByVault[vault];
    if (raw && raw.length > 0) return raw;
    return activeTab ? [activeTab] : [];
  }, [tabsByVault, vault, activeTab]);

  // Pure tab close: computes next active/split outside the state updater
  const handleCloseTab = useCallback(
    (slug: string) => {
      const current = tabsByVaultRef.current[vault] ?? [];
      const idx = current.indexOf(slug);
      if (idx === -1) return;
      const next = current.filter((s) => s !== slug);
      if (next.length === 0) return;

      setTabsByVault((prev) => {
        const prevCurrent = prev[vault] ?? [];
        const prevNext = prevCurrent.filter((s) => s !== slug);
        if (prevNext.length === 0 || prevNext.length === prevCurrent.length) {
          return prev;
        }
        return { ...prev, [vault]: prevNext };
      });

      const closingActive = slug === activeTab;
      const closingSplit = slug === splitSlug;
      if (closingActive) {
        const nextIdx = Math.min(idx, next.length - 1);
        const nextSlug = next[nextIdx];
        if (closingSplit) {
          navigateTo(nextSlug, { splitSlug: null });
        } else {
          setActiveTab(nextSlug);
        }
      } else if (closingSplit) {
        setSplitSlug(null);
      }
    },
    [vault, activeTab, splitSlug, navigateTo, setActiveTab, setSplitSlug]
  );

  const handleCloseOtherTabs = useCallback(
    (keepSlug: string, isSplitActive: boolean) => {
      const kept = [
        keepSlug,
        ...(isSplitActive && splitSlug && splitSlug !== keepSlug
          ? [splitSlug]
          : []),
      ];
      setTabsByVault((prev) => ({ ...prev, [vault]: kept }));
    },
    [vault, splitSlug]
  );

  const selectVault = useCallback(
    (nextVault: string) => {
      const targetMeta =
        vaultMetaMapRef.current[nextVault] ?? getCachedVaultManifest(nextVault);
      const savedSlug = lastActiveByVaultRef.current[nextVault];
      if (targetMeta) {
        const targetFile =
          (savedSlug
            ? targetMeta.files.find((f) => f.slug === savedSlug)
            : undefined) ?? targetMeta.files[0];
        prefetchDocContent(nextVault, targetFile);
        setVault(nextVault, targetFile?.slug ?? '');
      } else {
        void loadManifestIntoState(nextVault).then((loaded) => {
          if (!loaded) return;
          const targetFile =
            (savedSlug
              ? loaded.files.find((f) => f.slug === savedSlug)
              : undefined) ?? loaded.files[0];
          prefetchDocContent(nextVault, targetFile);
        });
        setVault(nextVault, savedSlug ?? '');
      }
    },
    [loadManifestIntoState, setVault]
  );

  const retryManifestLoad = useCallback(() => {
    setManifestRetryCounter((c) => c + 1);
  }, []);

  const vaultDocCounts = useMemo(
    () =>
      Object.fromEntries(
        vaults.map((v) => [
          v.name,
          vaultMetaMap[v.name]?.files.length ?? v.docCount,
        ])
      ),
    [vaults, vaultMetaMap]
  );

  return {
    vaultMetaMap,
    files,
    categories,
    manifestLoading,
    manifestError,
    retryManifestLoad,
    openTabs,
    workspacesHydrated,
    vaultDocCounts,
    handleCloseTab,
    handleCloseOtherTabs,
    selectVault,
  } as const;
}
