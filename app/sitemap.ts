import type { MetadataRoute } from 'next';
import { i18n } from './i18n/settings';
import { BASE_URL, getLocaleAlternates } from '@/lib/seo';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = getLocaleAlternates();

  return i18n.locales.map((locale) => ({
    url: `${BASE_URL}/${locale}`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 1.0,
    alternates: { languages },
  }));
}
