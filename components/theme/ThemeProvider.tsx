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
  DEFAULT_THEME,
  THEME_MEDIA_QUERY,
  THEME_STORAGE_KEY,
} from '@/lib/color-schemes';
import { useIsomorphicLayoutEffect } from '@/lib/use-isomorphic-layout-effect';

type Theme = 'light' | 'dark' | 'system';
type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  readonly theme: Theme;
  readonly resolvedTheme: ResolvedTheme;
  readonly setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME,
  resolvedTheme: DEFAULT_THEME,
  setTheme: () => {},
});

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  return window.matchMedia(THEME_MEDIA_QUERY).matches ? 'dark' : 'light';
}

function applyThemeToDOM(
  resolved: ResolvedTheme,
  disableTransitionOnChange: boolean
) {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const opposite = resolved === 'dark' ? 'light' : 'dark';
  const alreadyApplied = root.classList.contains(resolved);

  if (alreadyApplied) {
    root.classList.remove(opposite);
    root.style.colorScheme = resolved;
    return;
  }

  let cleanupTransition: (() => void) | null = null;
  if (disableTransitionOnChange) {
    const style = document.createElement('style');
    style.appendChild(
      document.createTextNode(
        '*,*::before,*::after{-webkit-transition:none!important;-moz-transition:none!important;-o-transition:none!important;-ms-transition:none!important;transition:none!important}'
      )
    );
    document.head.appendChild(style);
    cleanupTransition = () => {
      void window.getComputedStyle(document.body).opacity;
      setTimeout(() => {
        if (style.parentNode) style.parentNode.removeChild(style);
      }, 1);
    };
  }

  root.classList.remove(opposite);
  root.classList.add(resolved);
  root.style.colorScheme = resolved;

  cleanupTransition?.();
}

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
  disableTransitionOnChange?: boolean;
}

export function ThemeProvider({
  children,
  defaultTheme = DEFAULT_THEME,
  disableTransitionOnChange = false,
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(defaultTheme);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(DEFAULT_THEME);

  // Read saved theme and system preference synchronously before paint
  useIsomorphicLayoutEffect(() => {
    const sys = getSystemTheme();
    setSystemTheme(sys);

    let initial = defaultTheme;
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY) as Theme | null;
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        initial = stored;
      }
    } catch {
      // Ignore storage errors
    }

    setThemeState(initial);
    const resolved = initial === 'system' ? sys : initial;
    applyThemeToDOM(resolved, disableTransitionOnChange);
  }, [defaultTheme, disableTransitionOnChange]);

  // Enable CSS transitions & smooth scroll only after the first stable painted frame
  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        document.documentElement.setAttribute('data-ready', 'true');
      });
    });
    return () => {
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, []);

  // Listen to OS dark/light mode changes
  useEffect(() => {
    const mql = window.matchMedia(THEME_MEDIA_QUERY);
    const handleChange = (e: MediaQueryListEvent) => {
      const nextSys: ResolvedTheme = e.matches ? 'dark' : 'light';
      setSystemTheme(nextSys);
      if (theme === 'system') {
        applyThemeToDOM(nextSys, disableTransitionOnChange);
      }
    };

    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, [theme, disableTransitionOnChange]);

  const setTheme = useCallback(
    (nextTheme: Theme) => {
      setThemeState(nextTheme);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } catch {
        // Ignore storage errors
      }
      const resolved = nextTheme === 'system' ? getSystemTheme() : nextTheme;
      applyThemeToDOM(resolved, disableTransitionOnChange);
    },
    [disableTransitionOnChange]
  );

  const resolvedTheme: ResolvedTheme = theme === 'system' ? systemTheme : theme;

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
