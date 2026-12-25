'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  i18n,
  PORTFOLIO_LOCALE_STORAGE_KEY,
  type Locale,
} from '@/app/i18n/settings';

const LOCALE_LABELS: Record<Locale, string> = {
  en: 'EN',
  zh: '中',
};

export function LanguageSelector() {
  const router = useRouter();
  const pathname = usePathname() || '/en';

  const segments = pathname.split('/').filter(Boolean);
  const activeLocale: Locale = segments[0] === 'zh' ? 'zh' : 'en';

  const handleLanguageChange = (lang: Locale) => {
    if (lang === activeLocale) return;

    const rawSegments = pathname.split('/');
    if (rawSegments.length > 1) {
      rawSegments[1] = lang;
    } else {
      rawSegments.push(lang);
    }
    const newPath = rawSegments.join('/') || `/${lang}`;
    const search = typeof window !== 'undefined' ? window.location.search : '';
    router.push(`${newPath}${search}`, { scroll: false });
  };

  useEffect(() => {
    document.documentElement.lang = activeLocale;
    try {
      window.localStorage.setItem(PORTFOLIO_LOCALE_STORAGE_KEY, activeLocale);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [activeLocale]);

  const isZh = activeLocale === 'zh';

  return (
    <div
      role="group"
      aria-label={isZh ? '语言选择' : 'Language selector'}
      className="shrink-0 inline-flex items-center h-9 p-0.5 rounded-lg bg-gray-100/90 dark:bg-white/5 border border-[var(--card-border)]"
    >
      {i18n.locales.map((locale) => {
        const isActive = activeLocale === locale;
        return (
          <button
            key={locale}
            type="button"
            onClick={() => handleLanguageChange(locale)}
            aria-pressed={isActive}
            aria-label={
              locale === 'zh'
                ? isZh
                  ? '切换到中文'
                  : 'Switch to Chinese'
                : isZh
                  ? '切换到英文'
                  : 'Switch to English'
            }
            className={`h-full min-w-[34px] sm:min-w-0 px-2 sm:px-2.5 rounded-md text-xs font-mono leading-none inline-flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isActive
                ? 'bg-accent text-accent-foreground font-bold'
                : 'font-medium text-gray-600 dark:text-gray-300 [@media(hover:hover)]:hover:text-accent-text'
            }`}
          >
            {LOCALE_LABELS[locale]}
          </button>
        );
      })}
    </div>
  );
}
