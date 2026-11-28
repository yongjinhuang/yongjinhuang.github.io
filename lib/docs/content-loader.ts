'use client';

import type { InterviewFileMeta, SearchIndexEntry } from '@/types';

const MAX_DOC_CACHE_ENTRIES = 60;
const docContentCache = new Map<string, string>();
const inflightDocs = new Map<string, Promise<string>>();

function setBoundedCache(key: string, value: string): void {
  if (docContentCache.has(key)) {
    docContentCache.delete(key);
  } else if (docContentCache.size >= MAX_DOC_CACHE_ENTRIES) {
    const oldest = docContentCache.keys().next().value;
    if (oldest) docContentCache.delete(oldest);
  }
  docContentCache.set(key, value);
}

let searchIndexCache: readonly SearchIndexEntry[] | null = null;
let searchIndexPromise: Promise<readonly SearchIndexEntry[]> | null = null;

function makeDocKey(vault: string, slug: string): string {
  return `${vault}:${slug}`;
}

export function seedDocContent(
  vault: string,
  slug: string,
  content: string
): void {
  if (vault && slug && typeof content === 'string') {
    setBoundedCache(makeDocKey(vault, slug), content);
  }
}

export function getCachedDocContent(
  vault: string,
  slug: string
): string | undefined {
  return docContentCache.get(makeDocKey(vault, slug));
}

export async function fetchDocContent(
  vault: string,
  file: InterviewFileMeta
): Promise<string> {
  const key = makeDocKey(vault, file.slug);
  const cached = docContentCache.get(key);
  if (cached !== undefined) return cached;

  const existing = inflightDocs.get(key);
  if (existing) return existing;

  const promise = fetch(encodeURI(file.publicPath))
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to load ${file.publicPath} (${res.status})`);
      }
      const text = await res.text();
      setBoundedCache(key, text);
      return text;
    })
    .finally(() => {
      inflightDocs.delete(key);
    });

  inflightDocs.set(key, promise);
  return promise;
}

export function prefetchDocContent(
  vault: string,
  file: InterviewFileMeta | null | undefined
): void {
  if (!vault || !file) return;
  const key = makeDocKey(vault, file.slug);
  if (docContentCache.has(key) || inflightDocs.has(key)) return;
  void fetchDocContent(vault, file).catch(() => {
    // Silent background prefetch failure
  });
}

export function getCachedSearchIndex(): readonly SearchIndexEntry[] | null {
  return searchIndexCache;
}

export function loadSearchIndex(): Promise<readonly SearchIndexEntry[]> {
  if (searchIndexCache) {
    return Promise.resolve(searchIndexCache);
  }
  if (searchIndexPromise) {
    return searchIndexPromise;
  }

  searchIndexPromise = fetch('/docs/search-index.json')
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to load search index (${res.status})`);
      }
      const data = (await res.json()) as readonly SearchIndexEntry[];
      searchIndexCache = data;
      return data;
    })
    .catch((err) => {
      searchIndexPromise = null;
      throw err;
    });

  return searchIndexPromise;
}

export function warmSearchIndexOnIdle(): void {
  if (typeof window === 'undefined' || searchIndexCache || searchIndexPromise) {
    return;
  }
  const conn = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  if (conn?.saveData) return;

  const schedule =
    typeof window.requestIdleCallback === 'function'
      ? (cb: () => void) => window.requestIdleCallback(cb, { timeout: 3500 })
      : (cb: () => void) => window.setTimeout(cb, 1400);

  schedule(() => {
    void loadSearchIndex().catch(() => {
      // Silent idle warm failure
    });
  });
}
