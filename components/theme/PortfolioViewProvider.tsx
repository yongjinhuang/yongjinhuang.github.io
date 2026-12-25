'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_PORTFOLIO_VIEW,
  PORTFOLIO_VIEW_QUERY_PARAM,
  PORTFOLIO_VIEW_STORAGE_KEY,
  detectWebGLSupport,
  resolveInitialPortfolioView,
  type PortfolioViewMode,
} from '@/lib/portfolio-view';
import type { StudioStationId } from '@/lib/three/studio-camera-presets';
import { useIsomorphicLayoutEffect } from '@/lib/use-isomorphic-layout-effect';

interface PortfolioViewContextValue {
  readonly viewMode: PortfolioViewMode;
  readonly webglAvailable: boolean;
  readonly setViewMode: (mode: PortfolioViewMode) => void;
  readonly activeStation: StudioStationId;
  readonly setActiveStation: (station: StudioStationId) => void;
}

const PortfolioViewContext = createContext<PortfolioViewContextValue | null>(
  null
);

function applyViewAttribute(mode: PortfolioViewMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-portfolio-view', mode);
}

export function PortfolioViewProvider({ children }: { children: ReactNode }) {
  const [viewMode, setViewModeState] = useState<PortfolioViewMode>(
    DEFAULT_PORTFOLIO_VIEW
  );
  const [webglAvailable, setWebglAvailable] = useState<boolean>(true);
  const [activeStation, setActiveStationState] =
    useState<StudioStationId>('overview');

  useIsomorphicLayoutEffect(() => {
    const supported = detectWebGLSupport();
    setWebglAvailable(supported);

    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(PORTFOLIO_VIEW_STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted contexts
    }

    const resolved = resolveInitialPortfolioView({
      search: window.location.search,
      storedValue: stored,
      webglSupported: supported,
    });

    setViewModeState(resolved);
    applyViewAttribute(resolved);
  }, []);

  const setViewMode = useCallback(
    (requested: PortfolioViewMode) => {
      const next: PortfolioViewMode =
        requested === 'immersive' && !webglAvailable ? 'classic' : requested;

      setViewModeState(next);
      setActiveStationState('overview');
      applyViewAttribute(next);

      try {
        window.localStorage.setItem(PORTFOLIO_VIEW_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }

      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has(PORTFOLIO_VIEW_QUERY_PARAM)) {
          url.searchParams.delete(PORTFOLIO_VIEW_QUERY_PARAM);
          window.history.replaceState(window.history.state, '', url.toString());
        }
      } catch {
        // Ignore history errors
      }
    },
    [webglAvailable]
  );

  const setActiveStation = useCallback((station: StudioStationId) => {
    setActiveStationState(station);
  }, []);

  const value = useMemo<PortfolioViewContextValue>(
    () => ({
      viewMode,
      webglAvailable,
      setViewMode,
      activeStation,
      setActiveStation,
    }),
    [viewMode, webglAvailable, setViewMode, activeStation, setActiveStation]
  );

  return (
    <PortfolioViewContext.Provider value={value}>
      {children}
    </PortfolioViewContext.Provider>
  );
}

export function usePortfolioView(): PortfolioViewContextValue {
  const ctx = useContext(PortfolioViewContext);
  if (!ctx) {
    throw new Error(
      'usePortfolioView must be used within a PortfolioViewProvider'
    );
  }
  return ctx;
}
