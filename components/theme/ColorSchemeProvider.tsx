'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import {
  AUTO_ROTATION_SCHEMES,
  COLOR_SCHEME_NAMES,
  STORAGE_KEY,
  type ColorSchemeName,
} from '@/lib/color-schemes';
import { useIsomorphicLayoutEffect } from '@/lib/use-isomorphic-layout-effect';

interface ColorSchemeContextValue {
  readonly scheme: ColorSchemeName;
  readonly isAuto: boolean;
  readonly setScheme: (scheme: ColorSchemeName) => void;
  readonly setAuto: () => void;
}

const ColorSchemeContext = createContext<ColorSchemeContextValue | null>(null);

function getSchemeForHour(): ColorSchemeName {
  const hour = new Date().getHours();
  return AUTO_ROTATION_SCHEMES[hour % AUTO_ROTATION_SCHEMES.length];
}

function getMillisUntilNextHour(): number {
  const now = new Date();
  const next = new Date(now);
  next.setHours(now.getHours() + 1, 0, 0, 0);
  return Math.max(1000, next.getTime() - now.getTime());
}

function applyScheme(scheme: ColorSchemeName, isAuto?: boolean): void {
  const root = document.documentElement;
  root.setAttribute('data-color-scheme', scheme);
  if (typeof isAuto === 'boolean') {
    root.setAttribute('data-color-mode', isAuto ? 'auto' : 'manual');
  }
}

export function ColorSchemeProvider({ children }: { children: ReactNode }) {
  const [scheme, setSchemeState] = useState<ColorSchemeName>('amber');
  const [isAuto, setIsAuto] = useState(true);

  // Initialize from localStorage or hour synchronously before paint
  useIsomorphicLayoutEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted contexts
    }

    if (stored && COLOR_SCHEME_NAMES.includes(stored as ColorSchemeName)) {
      const storedScheme = stored as ColorSchemeName;
      setSchemeState(storedScheme);
      setIsAuto(false);
      applyScheme(storedScheme, false);
    } else {
      const hourScheme = getSchemeForHour();
      setSchemeState(hourScheme);
      setIsAuto(true);
      applyScheme(hourScheme, true);
    }
  }, []);

  // Hourly rotation timer + visibilitychange sync (only when auto)
  useEffect(() => {
    if (!isAuto) return;

    let timerId: ReturnType<typeof setTimeout>;

    const scheduleNext = () => {
      const ms = getMillisUntilNextHour();
      timerId = setTimeout(() => {
        const nextScheme = getSchemeForHour();
        setSchemeState(nextScheme);
        applyScheme(nextScheme, true);
        scheduleNext();
      }, ms);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(timerId);
        const currentScheme = getSchemeForHour();
        setSchemeState(currentScheme);
        applyScheme(currentScheme, true);
        scheduleNext();
      }
    };

    scheduleNext();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      clearTimeout(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuto]);

  const setScheme = useCallback((newScheme: ColorSchemeName) => {
    setSchemeState(newScheme);
    setIsAuto(false);
    applyScheme(newScheme, false);
    try {
      localStorage.setItem(STORAGE_KEY, newScheme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const setAuto = useCallback(() => {
    const hourScheme = getSchemeForHour();
    setSchemeState(hourScheme);
    setIsAuto(true);
    applyScheme(hourScheme, true);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const value = useMemo(
    () => ({ scheme, isAuto, setScheme, setAuto }),
    [scheme, isAuto, setScheme, setAuto]
  );

  return (
    <ColorSchemeContext.Provider value={value}>
      {children}
    </ColorSchemeContext.Provider>
  );
}

export function useColorScheme(): ColorSchemeContextValue {
  const context = useContext(ColorSchemeContext);
  if (!context) {
    throw new Error('useColorScheme must be used within a ColorSchemeProvider');
  }
  return context;
}
