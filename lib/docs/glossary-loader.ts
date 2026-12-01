'use client';

import type { FolderGlossary, InterviewFileMeta } from '@/types';
import { fetchDocContent, getCachedDocContent } from './content-loader';
import { findFolderGlossaryMeta, parseFolderGlossary } from './glossary-utils';

export { findFolderGlossaryMeta };

const MAX_GLOSSARY_CACHE_ENTRIES = 40;
const glossaryCache = new Map<string, FolderGlossary>();
const inflightGlossaries = new Map<string, Promise<FolderGlossary | null>>();

function makeGlossaryKey(vault: string, category: string): string {
  return `${vault}:${category}`;
}

function setBoundedGlossaryCache(key: string, value: FolderGlossary): void {
  if (glossaryCache.has(key)) {
    glossaryCache.delete(key);
  } else if (glossaryCache.size >= MAX_GLOSSARY_CACHE_ENTRIES) {
    const oldest = glossaryCache.keys().next().value;
    if (oldest) glossaryCache.delete(oldest);
  }
  glossaryCache.set(key, value);
}

export function getCachedFolderGlossary(
  vault: string,
  category: string
): FolderGlossary | null {
  if (!vault || !category) return null;
  const key = makeGlossaryKey(vault, category);
  const cached = glossaryCache.get(key);
  if (cached) return cached;

  const rawCached = getCachedDocContent(vault, `${category}/glossary`);
  if (rawCached) {
    const parsed = parseFolderGlossary(rawCached, category);
    if (parsed) {
      setBoundedGlossaryCache(key, parsed);
      return parsed;
    }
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

  const cached = getCachedFolderGlossary(vault, category);
  if (cached) {
    return cached;
  }

  const key = makeGlossaryKey(vault, category);
  const existing = inflightGlossaries.get(key);
  if (existing) {
    return existing;
  }

  const promise = fetchDocContent(vault, glossaryMeta)
    .then((rawJson) => {
      const parsed = parseFolderGlossary(rawJson, category);
      if (parsed) {
        setBoundedGlossaryCache(key, parsed);
      }
      return parsed;
    })
    .catch(() => null)
    .finally(() => {
      inflightGlossaries.delete(key);
    });

  inflightGlossaries.set(key, promise);
  return promise;
}
