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
  COLOR_SCHEME_NAMES,
  STORAGE_KEY,
  type ColorSchemeName,
} from '@/lib/color-schemes';

interface ColorSchemeContextValue {
  readonly scheme: ColorSchemeName;
  readonly isAuto: boolean;
  readonly setScheme: (scheme: ColorSchemeName) => void;
  readonly setAuto: () => void;
}

const ColorSchemeContext = createContext<ColorSchemeContextValue | null>(null);

function getSchemeForHour(): ColorSchemeName {
  const hour = new Date().getHours();
  return COLOR_SCHEME_NAMES[hour % COLOR_SCHEME_NAMES.length];
}

function getMillisUntilNextHour(): number {
  const now = new Date();
  const next = new Date(now);
  next.setHours(now.getHours() + 1, 0, 0, 0);
  return Math.max(1000, next.getTime() - now.getTime());
}

function applyScheme(scheme: ColorSchemeName): void {
  document.documentElement.setAttribute('data-color-scheme', scheme);
}

export function ColorSchemeProvider({ children }: { children: ReactNode }) {
  const [scheme, setSchemeState] = useState<ColorSchemeName>('amber');
  const [isAuto, setIsAuto] = useState(true);

  // Initialize from localStorage or hour
  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted contexts
    }

    if (
      stored &&
      stored !== 'auto' &&
      COLOR_SCHEME_NAMES.includes(stored as ColorSchemeName)
    ) {
      const storedScheme = stored as ColorSchemeName;
      setSchemeState(storedScheme);
      setIsAuto(false);
      applyScheme(storedScheme);
    } else {
      const hourScheme = getSchemeForHour();
      setSchemeState(hourScheme);
      setIsAuto(true);
      applyScheme(hourScheme);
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
        applyScheme(nextScheme);
        scheduleNext();
      }, ms);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(timerId);
        const currentScheme = getSchemeForHour();
        setSchemeState(currentScheme);
        applyScheme(currentScheme);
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
    applyScheme(newScheme);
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
    applyScheme(hourScheme);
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
