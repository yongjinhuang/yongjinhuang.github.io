import type { Translations } from '@/types';

export const i18n = {
  defaultLocale: 'en',
  locales: ['en', 'zh'],
} as const;

export type Locale = (typeof i18n)['locales'][number];

export const PORTFOLIO_LOCALE_STORAGE_KEY = 'portfolio-locale';

const TRANSLATION_LOADERS: Record<
  Locale,
  () => Promise<{ default: Translations }>
> = {
  en: () => import('./locales/en.json'),
  zh: () => import('./locales/zh.json'),
};

function isValidLocale(lang: string): lang is Locale {
  return (i18n.locales as readonly string[]).includes(lang);
}

export function resolveLocale(lang: string): Locale {
  return isValidLocale(lang) ? lang : i18n.defaultLocale;
}

export async function getTranslations(locale: Locale): Promise<Translations> {
  const safeLocale = resolveLocale(locale);
  try {
    const translations = await TRANSLATION_LOADERS[safeLocale]();
    return translations.default;
  } catch (error) {
    console.error(`Error loading translations for ${safeLocale}:`, error);
    const fallback = await TRANSLATION_LOADERS[i18n.defaultLocale]();
    return fallback.default;
  }
}
