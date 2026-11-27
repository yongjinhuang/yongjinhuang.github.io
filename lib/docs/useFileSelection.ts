'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { decodeHashSlug } from './markdown-utils';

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

export interface NavigateDocOptions {
  readonly vault?: string;
  readonly splitSlug?: string | null;
  readonly hash?: string;
  readonly replace?: boolean;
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
  const [state, setState] = useState<FileSelectionState>({
    activeTab: defaultSlug,
    splitSlug: null,
    vault: defaultVault,
    hash: '',
  });
  const [isHydrated, setIsHydrated] = useState(false);
  const [hasExplicitUrlParams, setHasExplicitUrlParams] = useState(false);
  const historyModeRef = useRef<'push' | 'replace'>('replace');

  // Read URL on mount and listen to browser Back/Forward + hash navigation
  useEffect(() => {
    const initial = readFromUrl(defaultSlug, defaultVault);
    historyModeRef.current = 'replace';
    setState(initial.state);
    setHasExplicitUrlParams(initial.hasExplicitParams);
    setIsHydrated(true);

    const handlePopState = () => {
      const next = readFromUrl(defaultSlug, defaultVault);
      historyModeRef.current = 'replace';
      setState(next.state);
    };

    const handleHashChange = () => {
      const nextHash = decodeHashSlug(window.location.hash);
      historyModeRef.current = 'replace';
      setState((prev) =>
        prev.hash === nextHash ? prev : { ...prev, hash: nextHash }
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
    const mode = historyModeRef.current;
    historyModeRef.current = 'replace';
    writeToUrl(state, defaultVault, mode);
  }, [isHydrated, state, defaultVault]);

  const setActiveTab = useCallback(
    (slug: string, options?: { hash?: string; replace?: boolean }) => {
      historyModeRef.current = options?.replace ? 'replace' : 'push';
      setState((prev) => ({
        ...prev,
        activeTab: slug,
        hash: options?.hash ?? '',
      }));
    },
    []
  );

  const setSplitSlug = useCallback(
    (slug: string | null, options?: { replace?: boolean }) => {
      historyModeRef.current = options?.replace ? 'replace' : 'push';
      setState((prev) => ({ ...prev, splitSlug: slug }));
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
      historyModeRef.current = options?.replace ? 'replace' : 'push';
      setState({
        activeTab: initialSlug,
        splitSlug: options?.splitSlug ?? null,
        vault,
        hash: options?.hash ?? '',
      });
    },
    []
  );

  const setHash = useCallback(
    (hash: string, options?: { replace?: boolean }) => {
      historyModeRef.current = options?.replace ? 'replace' : 'push';
      setState((prev) => ({ ...prev, hash: decodeHashSlug(hash) }));
    },
    []
  );

  const navigateTo = useCallback(
    (slug: string, options?: NavigateDocOptions) => {
      historyModeRef.current = options?.replace ? 'replace' : 'push';
      setState((prev) => {
        const nextVault = options?.vault ?? prev.vault;
        const vaultChanged = nextVault !== prev.vault;
        return {
          vault: nextVault,
          activeTab: slug,
          splitSlug:
            options?.splitSlug !== undefined
              ? options.splitSlug
              : vaultChanged
                ? null
                : prev.splitSlug,
          hash: options?.hash ?? '',
        };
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
