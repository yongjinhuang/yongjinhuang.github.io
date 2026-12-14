'use client';

import type {
  DocFileKind,
  InterviewFileMeta,
  PreprocessedHeadingRecord,
  PreprocessedSearchRecord,
  SearchIndexEntry,
  VaultManifestPayload,
  VaultMetaData,
  VaultSearchShardPayload,
} from '@/types';
import { LruCache } from './lru-cache';
import { hydrateVaultManifest } from './markdown-utils';
import { VAULT_META } from './vault-registry';

const MAX_DOC_CACHE_ENTRIES = 60;
const docContentCache = new LruCache<string, string>(MAX_DOC_CACHE_ENTRIES);
const inflightDocs = new Map<string, Promise<string>>();

const vaultManifestCache = new Map<string, VaultMetaData>();
const inflightManifests = new Map<string, Promise<VaultMetaData>>();

const searchShardCache = new Map<string, readonly PreprocessedSearchRecord[]>();
const inflightShards = new Map<
  string,
  Promise<readonly PreprocessedSearchRecord[]>
>();

let searchIndexCache: readonly SearchIndexEntry[] | null = null;
let searchIndexPromise: Promise<readonly SearchIndexEntry[]> | null = null;

function makeDocKey(vault: string, slug: string): string {
  return `${vault}:${slug}`;
}

function encodePublicPath(publicPath: string): string {
  return publicPath.split('/').map(encodeURIComponent).join('/');
}

export function seedDocContent(
  vault: string,
  slug: string,
  content: string
): void {
  if (vault && slug && typeof content === 'string') {
    docContentCache.set(makeDocKey(vault, slug), content);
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

  const promise = fetch(encodePublicPath(file.publicPath))
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to load ${file.publicPath} (${res.status})`);
      }
      const text = await res.text();
      docContentCache.set(key, text);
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

export function seedVaultManifest(vault: string, data: VaultMetaData): void {
  if (vault && data) {
    vaultManifestCache.set(vault, data);
  }
}

export function getCachedVaultManifest(
  vault: string
): VaultMetaData | undefined {
  return vault ? vaultManifestCache.get(vault) : undefined;
}

export async function loadVaultManifest(vault: string): Promise<VaultMetaData> {
  const cached = vaultManifestCache.get(vault);
  if (cached) return cached;

  const existing = inflightManifests.get(vault);
  if (existing) return existing;

  const promise = fetch(`/docs/manifests/${encodeURIComponent(vault)}.json`)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to load manifest for ${vault} (${res.status})`);
      }
      const payload = (await res.json()) as VaultManifestPayload;
      const hydrated = hydrateVaultManifest(payload);
      vaultManifestCache.set(vault, hydrated);
      return hydrated;
    })
    .finally(() => {
      inflightManifests.delete(vault);
    });

  inflightManifests.set(vault, promise);
  return promise;
}

function preprocessSearchShard(
  payload: VaultSearchShardPayload
): readonly PreprocessedSearchRecord[] {
  const { vault, vaultLabel, categoryLabels, entries } = payload;
  const lowerVault = vaultLabel.toLowerCase();
  const lowerCategoryCache = new Map<string, string>();

  return entries.map((entry): PreprocessedSearchRecord => {
    const categoryLabel = categoryLabels[entry.c] ?? entry.c;
    let lowerCategory = lowerCategoryCache.get(categoryLabel);
    if (lowerCategory === undefined) {
      lowerCategory = categoryLabel.toLowerCase();
      lowerCategoryCache.set(categoryLabel, lowerCategory);
    }

    const kind: DocFileKind =
      entry.k === 'h' ? 'html' : entry.k === 'g' ? 'glossary' : 'markdown';

    return {
      key: `${vault}:${entry.s}`,
      vault,
      vaultLabel,
      lowerVault,
      category: entry.c,
      categoryLabel,
      lowerCategory,
      slug: entry.s,
      title: entry.t,
      lowerTitle: entry.t.toLowerCase(),
      kind,
      headings: entry.h.map(([text, slug]): PreprocessedHeadingRecord => ({
        text,
        lowerText: text.toLowerCase(),
        slug,
      })),
      text: entry.x,
      lowerText: entry.x.toLowerCase(),
    };
  });
}

export function getCachedVaultSearchShard(
  vault: string
): readonly PreprocessedSearchRecord[] | undefined {
  return vault ? searchShardCache.get(vault) : undefined;
}

export async function loadVaultSearchShard(
  vault: string
): Promise<readonly PreprocessedSearchRecord[]> {
  const cached = searchShardCache.get(vault);
  if (cached) return cached;

  const existing = inflightShards.get(vault);
  if (existing) return existing;

  const promise = fetch(`/docs/search-index/${encodeURIComponent(vault)}.json`)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(
          `Failed to load search shard for ${vault} (${res.status})`
        );
      }
      const payload = (await res.json()) as VaultSearchShardPayload;
      const records = preprocessSearchShard(payload);
      searchShardCache.set(vault, records);
      return records;
    })
    .finally(() => {
      inflightShards.delete(vault);
    });

  inflightShards.set(vault, promise);
  return promise;
}

export async function loadAllVaultSearchShards(
  vaultNames: readonly string[],
  prioritizeVault?: string,
  onProgress?: (records: readonly PreprocessedSearchRecord[]) => void
): Promise<readonly PreprocessedSearchRecord[]> {
  const ordered: string[] = [];
  const seen = new Set<string>();
  if (prioritizeVault && vaultNames.includes(prioritizeVault)) {
    ordered.push(prioritizeVault);
    seen.add(prioritizeVault);
  }
  for (const name of vaultNames) {
    if (name && !seen.has(name)) {
      ordered.push(name);
      seen.add(name);
    }
  }
  if (ordered.length === 0) return [];

  const loadedByVault = new Map<string, readonly PreprocessedSearchRecord[]>();
  const pending: string[] = [];
  for (const name of ordered) {
    const cached = searchShardCache.get(name);
    if (cached) {
      loadedByVault.set(name, cached);
    } else {
      pending.push(name);
    }
  }

  const buildSnapshot = (): readonly PreprocessedSearchRecord[] => {
    const all: PreprocessedSearchRecord[] = [];
    for (const name of ordered) {
      const recs = loadedByVault.get(name);
      if (recs) {
        for (let i = 0; i < recs.length; i++) {
          all.push(recs[i]);
        }
      }
    }
    return all;
  };

  if (loadedByVault.size > 0 && pending.length > 0) {
    onProgress?.(buildSnapshot());
  }

  if (pending.length === 0) {
    return buildSnapshot();
  }

  if (prioritizeVault && pending[0] === prioritizeVault) {
    pending.shift();
    try {
      const recs = await loadVaultSearchShard(prioritizeVault);
      loadedByVault.set(prioritizeVault, recs);
      onProgress?.(buildSnapshot());
    } catch {
      // Continue loading remaining shards
    }
  }

  if (pending.length > 0) {
    const concurrency = Math.min(4, pending.length);
    let cursor = 0;
    const worker = async () => {
      while (cursor < pending.length) {
        const vaultName = pending[cursor++];
        try {
          const recs = await loadVaultSearchShard(vaultName);
          loadedByVault.set(vaultName, recs);
          onProgress?.(buildSnapshot());
        } catch {
          // Skip failed shard so remaining vaults stay searchable
        }
      }
    };
    await Promise.all(Array.from({ length: concurrency }, worker));
  }

  return buildSnapshot();
}

/** @deprecated Use `getCachedVaultSearchShard` / `loadAllVaultSearchShards` instead. */
export function getCachedSearchIndex(): readonly SearchIndexEntry[] | null {
  return searchIndexCache;
}

/** @deprecated Use `loadVaultSearchShard` / `loadAllVaultSearchShards` instead. */
export function loadSearchIndex(): Promise<readonly SearchIndexEntry[]> {
  if (searchIndexCache) {
    return Promise.resolve(searchIndexCache);
  }
  if (searchIndexPromise) {
    return searchIndexPromise;
  }

  searchIndexPromise = loadAllVaultSearchShards(Object.keys(VAULT_META))
    .then((records) => {
      const entries: SearchIndexEntry[] = records.map((r) => ({
        vault: r.vault,
        vaultLabel: r.vaultLabel,
        category: r.category,
        categoryLabel: r.categoryLabel,
        slug: r.slug,
        title: r.title,
        publicPath: '',
        kind: r.kind,
        headings: r.headings.map((h) => ({
          level: 2,
          text: h.text,
          slug: h.slug,
        })),
        text: r.text,
      }));
      searchIndexCache = entries;
      return entries;
    })
    .catch((err) => {
      searchIndexPromise = null;
      throw err;
    });

  return searchIndexPromise;
}

/** @deprecated No-op kept for compatibility while search uses on-demand sharded loading. */
export function warmSearchIndexOnIdle(): void {
  // Sharded search indices load on demand when the search modal opens.
}
