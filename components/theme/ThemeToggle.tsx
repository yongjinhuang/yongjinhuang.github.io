'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { HiOutlineSun, HiOutlineMoon } from 'react-icons/hi2';
import { useTheme } from './ThemeProvider';

export type ThemeControlVariant = 'portfolio' | 'docs';

const TRIGGER_SHARED_CLASS =
  'rounded-lg inline-flex items-center justify-center border active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-[transform,border-color,color,background-color] duration-200';

const TRIGGER_VARIANT_CLASS: Record<ThemeControlVariant, string> = {
  portfolio:
    'w-11 h-11 sm:w-9 sm:h-9 bg-[var(--bg-card)] border-[var(--card-border)] text-gray-700 dark:text-gray-200 [@media(hover:hover)]:hover:border-accent/50 [@media(hover:hover)]:hover:text-accent-text',
  docs: 'w-11 h-11 sm:w-8 sm:h-8 bg-[var(--docs-canvas-bg)] border-[var(--docs-border)] text-[var(--docs-body-fg)] [@media(hover:hover)]:hover:border-accent [@media(hover:hover)]:hover:text-accent-text',
};

export function getThemeTriggerButtonClass(
  variant: ThemeControlVariant = 'portfolio'
): string {
  return `${TRIGGER_SHARED_CLASS} ${TRIGGER_VARIANT_CLASS[variant]}`;
}

export const THEME_TRIGGER_BUTTON_CLASS =
  getThemeTriggerButtonClass('portfolio');

export interface ThemeToggleProps {
  readonly variant?: ThemeControlVariant;
}

export function ThemeToggle({ variant = 'portfolio' }: ThemeToggleProps = {}) {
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
      className={getThemeTriggerButtonClass(variant)}
      aria-label={label}
      title={label}
    >
      <HiOutlineSun aria-hidden="true" className="hidden dark:block h-4 w-4" />
      <HiOutlineMoon aria-hidden="true" className="block dark:hidden h-4 w-4" />
    </button>
  );
}
