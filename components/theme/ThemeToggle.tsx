'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { HiOutlineSun, HiOutlineMoon } from 'react-icons/hi2';
import { useTheme } from './ThemeProvider';

const TRIGGER_BASE_CLASS =
  'w-9 h-9 rounded-lg flex items-center justify-center bg-white dark:bg-surface-dark border-2 border-gray-200 dark:border-white/15 text-gray-700 dark:text-gray-200';

export const THEME_TRIGGER_BUTTON_CLASS = `${TRIGGER_BASE_CLASS} hover:border-accent [@media(hover:hover)]:hover:-translate-x-0.5 [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:shadow-[2px_2px_0_var(--accent)] hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-[transform,box-shadow,border-color,color] duration-200`;

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const isZh = pathname?.startsWith('/zh') ?? false;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = resolvedTheme === 'dark';
  const label = mounted
    ? isDark
      ? isZh
        ? '切换到浅色主题'
        : 'Switch to light theme'
      : isZh
        ? '切换到深色主题'
        : 'Switch to dark theme'
    : isZh
      ? '切换主题'
      : 'Toggle theme';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className={THEME_TRIGGER_BUTTON_CLASS}
      aria-label={label}
      title={label}
    >
      <HiOutlineSun aria-hidden="true" className="hidden dark:block h-4 w-4" />
      <HiOutlineMoon aria-hidden="true" className="block dark:hidden h-4 w-4" />
    </button>
  );
}
