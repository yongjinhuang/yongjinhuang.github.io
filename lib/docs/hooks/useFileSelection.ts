'use client';

import { useState, useEffect, useCallback } from 'react';
import { useIsomorphicLayoutEffect } from '@/lib/use-isomorphic-layout-effect';
import { decodeHashSlug } from '../markdown-utils';

interface UseFileSelectionOptions {
  readonly defaultSlug: string;
  readonly defaultVault: string;
}

export interface FileSelectionState {
  readonly activeTab: string;
  readonly splitSlug: string | null;
  readonly vault: string;
  readonly hash: string;
}

type HistoryMode = 'push' | 'replace';

interface InternalSelectionState extends FileSelectionState {
  readonly historyMode: HistoryMode;
}

export interface NavigateDocOptions {
  readonly vault?: string;
  readonly splitSlug?: string | null;
  readonly hash?: string;
  readonly replace?: boolean;
}

function isSameSelection(
  a: FileSelectionState,
  b: FileSelectionState
): boolean {
  return (
    a.activeTab === b.activeTab &&
    a.splitSlug === b.splitSlug &&
    a.vault === b.vault &&
    a.hash === b.hash
  );
}

function readFromUrl(
  defaultSlug: string,
  defaultVault: string
): { state: FileSelectionState; hasExplicitParams: boolean } {
  if (typeof window === 'undefined') {
    return {
      state: {
        activeTab: defaultSlug,
        splitSlug: null,
        vault: defaultVault,
        hash: '',
      },
      hasExplicitParams: false,
    };
  }
  const params = new URLSearchParams(window.location.search);
  const file = params.get('file');
  const split = params.get('split');
  const vault = params.get('vault');
  const hash = decodeHashSlug(window.location.hash);

  return {
    state: {
      activeTab: file || defaultSlug,
      splitSlug: split || null,
      vault: vault || defaultVault,
      hash,
    },
    hasExplicitParams: Boolean(file || split || vault),
  };
}

function writeToUrl(
  state: FileSelectionState,
  defaultVault: string,
  mode: 'push' | 'replace'
) {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);

  if (state.vault && state.vault !== defaultVault) {
    params.set('vault', state.vault);
  } else {
    params.delete('vault');
  }

  if (state.activeTab) {
    params.set('file', state.activeTab);
  } else {
    params.delete('file');
  }

  if (state.splitSlug) {
    params.set('split', state.splitSlug);
  } else {
    params.delete('split');
  }

  const query = params.toString();
  const hashSuffix = state.hash ? `#${encodeURIComponent(state.hash)}` : '';
  const newUrl = `${window.location.pathname}${query ? `?${query}` : ''}${hashSuffix}`;

  const currentDecodedHash = decodeHashSlug(window.location.hash);
  const currentNormalizedHash = currentDecodedHash
    ? `#${encodeURIComponent(currentDecodedHash)}`
    : '';
  const currentUrl = `${window.location.pathname}${window.location.search}${currentNormalizedHash}`;

  if (newUrl !== currentUrl) {
    if (mode === 'push') {
      window.history.pushState(null, '', newUrl);
    } else {
      window.history.replaceState(null, '', newUrl);
    }
  }
}

export function useFileSelection({
  defaultSlug,
  defaultVault,
}: UseFileSelectionOptions) {
  const [state, setState] = useState<InternalSelectionState>({
    activeTab: defaultSlug,
    splitSlug: null,
    vault: defaultVault,
    hash: '',
    historyMode: 'replace',
  });
  const [isHydrated, setIsHydrated] = useState(false);
  const [hasExplicitUrlParams, setHasExplicitUrlParams] = useState(false);

  // Read URL on mount synchronously before paint and listen to browser Back/Forward + hash navigation
  useIsomorphicLayoutEffect(() => {
    const initial = readFromUrl(defaultSlug, defaultVault);
    setState((prev) => {
      const next: InternalSelectionState = {
        ...initial.state,
        historyMode: 'replace',
      };
      return isSameSelection(prev, next) && prev.historyMode === 'replace'
        ? prev
        : next;
    });
    setHasExplicitUrlParams(initial.hasExplicitParams);
    setIsHydrated(true);

    const handlePopState = () => {
      const next = readFromUrl(defaultSlug, defaultVault);
      setState((prev) =>
        isSameSelection(prev, next.state)
          ? prev
          : { ...next.state, historyMode: 'replace' }
      );
    };

    const handleHashChange = () => {
      const nextHash = decodeHashSlug(window.location.hash);
      setState((prev) =>
        prev.hash === nextHash
          ? prev
          : { ...prev, hash: nextHash, historyMode: 'replace' }
      );
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [defaultSlug, defaultVault]);

  // Sync state to URL only AFTER initial URL hydration state has committed
  useEffect(() => {
    if (!isHydrated) return;
    writeToUrl(state, defaultVault, state.historyMode);
  }, [isHydrated, state, defaultVault]);

  const setActiveTab = useCallback(
    (slug: string, options?: { hash?: string; replace?: boolean }) => {
      setState((prev) => {
        const nextHash =
          options?.hash !== undefined ? decodeHashSlug(options.hash) : '';
        if (prev.activeTab === slug && prev.hash === nextHash) {
          return prev;
        }
        return {
          ...prev,
          activeTab: slug,
          hash: nextHash,
          historyMode: options?.replace ? 'replace' : 'push',
        };
      });
    },
    []
  );

  const setSplitSlug = useCallback(
    (slug: string | null, options?: { replace?: boolean }) => {
      setState((prev) => {
        if (prev.splitSlug === slug) return prev;
        return {
          ...prev,
          splitSlug: slug,
          historyMode: options?.replace ? 'replace' : 'push',
        };
      });
    },
    []
  );

  const setVault = useCallback(
    (
      vault: string,
      initialSlug = '',
      options?: {
        splitSlug?: string | null;
        hash?: string;
        replace?: boolean;
      }
    ) => {
      setState((prev) => {
        const next: InternalSelectionState = {
          activeTab: initialSlug,
          splitSlug: options?.splitSlug ?? null,
          vault,
          hash: options?.hash !== undefined ? decodeHashSlug(options.hash) : '',
          historyMode: options?.replace ? 'replace' : 'push',
        };
        return isSameSelection(prev, next) ? prev : next;
      });
    },
    []
  );

  const setHash = useCallback(
    (hash: string, options?: { replace?: boolean }) => {
      const decoded = decodeHashSlug(hash);
      setState((prev) => {
        if (prev.hash === decoded) return prev;
        return {
          ...prev,
          hash: decoded,
          historyMode: options?.replace ? 'replace' : 'push',
        };
      });
    },
    []
  );

  const navigateTo = useCallback(
    (slug: string, options?: NavigateDocOptions) => {
      setState((prev) => {
        const nextVault = options?.vault ?? prev.vault;
        const vaultChanged = nextVault !== prev.vault;
        const nextSplitSlug =
          options?.splitSlug !== undefined
            ? options.splitSlug
            : vaultChanged
              ? null
              : prev.splitSlug;
        const nextHash =
          options?.hash !== undefined ? decodeHashSlug(options.hash) : '';
        const next: InternalSelectionState = {
          vault: nextVault,
          activeTab: slug,
          splitSlug: nextSplitSlug,
          hash: nextHash,
          historyMode: options?.replace ? 'replace' : 'push',
        };
        return isSameSelection(prev, next) ? prev : next;
      });
    },
    []
  );

  return {
    activeTab: state.activeTab,
    splitSlug: state.splitSlug,
    vault: state.vault,
    hash: state.hash,
    isHydrated,
    hasExplicitUrlParams,
    setActiveTab,
    setSplitSlug,
    setVault,
    setHash,
    navigateTo,
  } as const;
}
