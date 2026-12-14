'use client';

import type { FolderGlossary, InterviewFileMeta } from '@/types';
import { fetchDocContent, getCachedDocContent } from './content-loader';
import { findFolderGlossaryMeta, parseFolderGlossary } from './glossary-utils';
import { LruCache } from './lru-cache';

export { findFolderGlossaryMeta };

const MAX_GLOSSARY_CACHE_ENTRIES = 48;
const INVALID_GLOSSARY = Symbol('INVALID_GLOSSARY');

type CachedGlossaryEntry = FolderGlossary | typeof INVALID_GLOSSARY;

const glossaryCache = new LruCache<string, CachedGlossaryEntry>(
  MAX_GLOSSARY_CACHE_ENTRIES
);
const inflightGlossaries = new Map<string, Promise<FolderGlossary | null>>();

function makeGlossaryKey(vault: string, category: string): string {
  return `${vault}:${category}`;
}

export function getCachedFolderGlossary(
  vault: string,
  category: string,
  slug?: string
): FolderGlossary | null {
  if (!vault || !category) return null;
  const key = makeGlossaryKey(vault, category);
  const cached = glossaryCache.get(key);
  if (cached === INVALID_GLOSSARY) return null;
  if (cached) return cached;

  const rawCached = getCachedDocContent(vault, slug ?? `${category}/glossary`);
  if (rawCached !== undefined) {
    const parsed = parseFolderGlossary(rawCached, category);
    glossaryCache.set(key, parsed ?? INVALID_GLOSSARY);
    return parsed;
  }

  return null;
}

export async function loadFolderGlossary(
  vault: string,
  category: string,
  files: readonly InterviewFileMeta[]
): Promise<FolderGlossary | null> {
  if (!vault || !category) return null;

  const glossaryMeta = findFolderGlossaryMeta(files, category);
  if (!glossaryMeta) {
    return null;
  }

  const key = makeGlossaryKey(vault, category);
  const cachedEntry = glossaryCache.get(key);
  if (cachedEntry === INVALID_GLOSSARY) {
    return null;
  }
  if (cachedEntry) {
    return cachedEntry;
  }

  const fromDocCache = getCachedFolderGlossary(
    vault,
    category,
    glossaryMeta.slug
  );
  if (fromDocCache) {
    return fromDocCache;
  }
  if (glossaryCache.get(key) === INVALID_GLOSSARY) {
    return null;
  }

  const existing = inflightGlossaries.get(key);
  if (existing) {
    return existing;
  }

  const promise = fetchDocContent(vault, glossaryMeta)
    .then((rawJson) => {
      const parsed = parseFolderGlossary(rawJson, category);
      glossaryCache.set(key, parsed ?? INVALID_GLOSSARY);
      return parsed;
    })
    .catch(() => null)
    .finally(() => {
      inflightGlossaries.delete(key);
    });

  inflightGlossaries.set(key, promise);
  return promise;
}

export function prefetchFolderGlossary(
  vault: string,
  category: string,
  files: readonly InterviewFileMeta[]
): void {
  if (!vault || !category) return;
  const glossaryMeta = findFolderGlossaryMeta(files, category);
  if (!glossaryMeta) return;

  const key = makeGlossaryKey(vault, category);
  if (glossaryCache.has(key) || inflightGlossaries.has(key)) return;

  void loadFolderGlossary(vault, category, files).catch(() => {
    // Silent background prefetch failure
  });
}
