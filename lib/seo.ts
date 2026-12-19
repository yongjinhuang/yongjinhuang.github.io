import type { Metadata } from 'next';
import { i18n, type Locale } from '@/app/i18n/settings';

export const BASE_URL = 'https://yongjinhuang.github.io';
export const SITE_NAME = 'Yongjin Huang — Full-Stack & AI Platform Engineer';
const OG_IMAGE = `${BASE_URL}/og-image.png`;
export const SELFIE_IMAGE = `${BASE_URL}/selfie.png`;

export const OG_IMAGES = [
  {
    url: OG_IMAGE,
    width: 1200,
    height: 630,
    alt: SITE_NAME,
  },
];

export const META = {
  en: {
    homeTitle:
      'Yongjin Huang — Full-Stack & AI Platform Engineer | Cognizant, Shopee, Huawei',
    homeDescription:
      'Full-Stack & AI Platform Engineer with 9+ years of experience at Cognizant (supporting Apple), Shopee, Huawei & AI startups. Specializing in AI Agents, LLM gateways, Python, Go, TypeScript, React, Java, and cloud-native distributed systems.',
  },
  zh: {
    homeTitle: '黄勇进 — 全栈与 AI 平台开发工程师 | Cognizant · Shopee · 华为',
    homeDescription:
      '拥有 9 年以上研发经验的全栈与 AI 平台开发工程师，曾任职或服务于 Cognizant（派驻 Apple）、Shopee、华为及 AI 创业公司。专注于 AI Agent、大模型网关、Python、Go、TypeScript、React、Java 与云原生分布式架构。',
  },
} as const;

export function getLocaleAlternates(): Record<Locale, string> {
  return Object.fromEntries(
    i18n.locales.map((locale) => [locale, `${BASE_URL}/${locale}`])
  ) as Record<Locale, string>;
}

export function buildHomeMetadata(locale: Locale): Metadata {
  const meta = META[locale];
  const url = `${BASE_URL}/${locale}`;

  return {
    title: { absolute: meta.homeTitle },
    description: meta.homeDescription,
    alternates: {
      canonical: url,
      languages: getLocaleAlternates(),
    },
    openGraph: {
      type: 'profile',
      url,
      title: meta.homeTitle,
      description: meta.homeDescription,
      siteName: SITE_NAME,
      images: OG_IMAGES,
      locale: locale === 'zh' ? 'zh_CN' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.homeTitle,
      description: meta.homeDescription,
      images: [{ url: OG_IMAGE, alt: SITE_NAME }],
    },
  };
}
