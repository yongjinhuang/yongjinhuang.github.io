import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { LinksTranslations } from '@/types';

const CJK_REGEX = /[一-鿿]/;
const CURRENT_EXPERIENCE_REGEX = /present|至今/i;

/**
 * Utility for conditionally joining class names together
 * Uses clsx for conditional classes and tailwind-merge to handle Tailwind conflicts
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Returns true when the given text contains CJK Unified Ideographs.
 */
export function isCJK(text: string): boolean {
  return CJK_REGEX.test(text);
}

/**
 * Formats a person's full name according to CJK vs. Western ordering conventions.
 */
export function formatFullName(first: string, last: string): string {
  return isCJK(first) || isCJK(last) ? `${last}${first}` : `${first} ${last}`;
}

/**
 * Returns true when a tenure period string denotes an ongoing role.
 */
export function isCurrentExperience(period: string): boolean {
  return CURRENT_EXPERIENCE_REGEX.test(period);
}

/**
 * Splits a comma-separated tech stack string into trimmed non-empty tokens.
 */
export function splitTechStack(techStack: string): string[] {
  return techStack
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export interface SocialLinkItem {
  readonly key: keyof LinksTranslations;
  readonly label: string;
  readonly href: string;
}

/**
 * Builds ordered social profile link descriptors from localized link translations.
 */
export function buildSocialLinks(links: LinksTranslations): SocialLinkItem[] {
  return [
    { key: 'github', label: 'GitHub', href: links.github },
    { key: 'linkedin', label: 'LinkedIn', href: links.linkedin },
    { key: 'leetcode', label: 'LeetCode', href: links.leetcode },
  ];
}
