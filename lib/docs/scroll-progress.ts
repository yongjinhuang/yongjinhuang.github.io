import { DOCS_STORAGE_KEYS } from './vault-registry.ts';

export const MAX_SCROLL_PROGRESS_ENTRIES = 120;
export const MIN_SCROLLABLE_DELTA_PX = 8;
export const TOP_SNAP_THRESHOLD_PX = 2;
const EXACT_PIXEL_TOLERANCE_PX = 2;
const DEFAULT_DEBOUNCE_MS = 250;

export interface DocScrollProgress {
  readonly top: number;
  readonly ratio: number;
}

export type DocScrollProgressMap = Record<string, DocScrollProgress>;

export type ScrollProgressStorage = Pick<Storage, 'getItem' | 'setItem'>;

export interface ScrollProgressStore {
  get(docKey: string): DocScrollProgress | undefined;
  record(docKey: string, scrollTop: number, maxScroll: number): void;
  syncFromStorage(): void;
  flush(): void;
  dispose(): void;
}

export interface CreateScrollProgressStoreOptions {
  readonly storage?: ScrollProgressStorage | null;
  readonly storageKey?: string;
  readonly debounceMs?: number;
}

function roundRatio(ratio: number): number {
  const clamped = Math.min(1, Math.max(0, ratio));
  return Math.round(clamped * 100000) / 100000;
}

export function parseScrollProgressMap(
  raw: string | null
): DocScrollProgressMap {
  if (!raw) return {};

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }

  const validEntries: Array<[string, DocScrollProgress]> = [];
  for (const [key, value] of Object.entries(
    parsed as Record<string, unknown>
  )) {
    if (!key || !value || typeof value !== 'object' || Array.isArray(value)) {
      continue;
    }
    const candidate = value as Record<string, unknown>;
    const rawTop = candidate.top;
    const rawRatio = candidate.ratio;
    if (
      typeof rawTop !== 'number' ||
      !Number.isFinite(rawTop) ||
      rawTop <= 0 ||
      typeof rawRatio !== 'number' ||
      !Number.isFinite(rawRatio) ||
      rawRatio < 0 ||
      rawRatio > 1
    ) {
      continue;
    }
    const top = Math.round(rawTop);
    const ratio = roundRatio(rawRatio);
    if (top <= TOP_SNAP_THRESHOLD_PX && ratio <= 0) continue;
    validEntries.push([key, { top, ratio }]);
  }

  const bounded =
    validEntries.length > MAX_SCROLL_PROGRESS_ENTRIES
      ? validEntries.slice(validEntries.length - MAX_SCROLL_PROGRESS_ENTRIES)
      : validEntries;

  const result: DocScrollProgressMap = {};
  for (const [key, entry] of bounded) {
    result[key] = entry;
  }
  return result;
}

export function serializeScrollProgressMap(
  map: Readonly<DocScrollProgressMap>
): string {
  return JSON.stringify(map);
}

export function recordDocScrollProgress(
  map: Readonly<DocScrollProgressMap>,
  docKey: string,
  scrollTop: number,
  maxScroll: number
): DocScrollProgressMap {
  if (
    !docKey ||
    !Number.isFinite(scrollTop) ||
    !Number.isFinite(maxScroll) ||
    maxScroll <= MIN_SCROLLABLE_DELTA_PX
  ) {
    return map as DocScrollProgressMap;
  }

  const clampedTop = Math.min(maxScroll, Math.max(0, Math.round(scrollTop)));
  if (clampedTop <= TOP_SNAP_THRESHOLD_PX) {
    if (!(docKey in map)) {
      return map as DocScrollProgressMap;
    }
    const next: DocScrollProgressMap = {};
    for (const [k, v] of Object.entries(map)) {
      if (k !== docKey) next[k] = v;
    }
    return next;
  }

  const ratio = roundRatio(clampedTop / maxScroll);
  const existing = map[docKey];
  const keys = Object.keys(map);
  if (
    existing &&
    existing.top === clampedTop &&
    existing.ratio === ratio &&
    keys[keys.length - 1] === docKey
  ) {
    return map as DocScrollProgressMap;
  }

  const next: DocScrollProgressMap = {};
  for (const [k, v] of Object.entries(map)) {
    if (k !== docKey) next[k] = v;
  }
  next[docKey] = { top: clampedTop, ratio };

  const nextKeys = Object.keys(next);
  if (nextKeys.length > MAX_SCROLL_PROGRESS_ENTRIES) {
    const excess = nextKeys.length - MAX_SCROLL_PROGRESS_ENTRIES;
    for (let i = 0; i < excess; i += 1) {
      delete next[nextKeys[i]];
    }
  }

  return next;
}

export function resolveRestoredScrollTop(
  saved: DocScrollProgress | undefined,
  maxScroll: number
): number | null {
  if (
    !saved ||
    !Number.isFinite(maxScroll) ||
    maxScroll <= MIN_SCROLLABLE_DELTA_PX
  ) {
    return null;
  }

  const ratioTop = Math.round(saved.ratio * maxScroll);
  const target =
    Math.abs(ratioTop - saved.top) <= EXACT_PIXEL_TOLERANCE_PX
      ? saved.top
      : ratioTop;
  return Math.min(maxScroll, Math.max(0, Math.round(target)));
}

function getDefaultStorage(): ScrollProgressStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function mergeScrollProgressChanges(
  base: Readonly<DocScrollProgressMap>,
  changes: ReadonlyMap<string, DocScrollProgress | null>
): DocScrollProgressMap {
  if (changes.size === 0) return { ...base };
  const next: DocScrollProgressMap = {};
  for (const [key, value] of Object.entries(base)) {
    if (!changes.has(key)) {
      next[key] = value;
    }
  }
  for (const [key, value] of changes) {
    if (value !== null) {
      next[key] = value;
    }
  }
  const keys = Object.keys(next);
  if (keys.length > MAX_SCROLL_PROGRESS_ENTRIES) {
    const excess = keys.length - MAX_SCROLL_PROGRESS_ENTRIES;
    for (let i = 0; i < excess; i += 1) {
      delete next[keys[i]];
    }
  }
  return next;
}

export function createScrollProgressStore(
  options: CreateScrollProgressStoreOptions = {}
): ScrollProgressStore {
  const storageKey = options.storageKey ?? DOCS_STORAGE_KEYS.scrollPositions;
  const debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;
  const resolveStorage = () =>
    options.storage !== undefined ? options.storage : getDefaultStorage();

  let hydrated = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let entries: DocScrollProgressMap = {};
  const dirtyChanges = new Map<string, DocScrollProgress | null>();

  const readLatestFromStorage = (
    storage: ScrollProgressStorage
  ): DocScrollProgressMap | null => {
    try {
      return parseScrollProgressMap(storage.getItem(storageKey));
    } catch {
      return null;
    }
  };

  const ensureHydrated = () => {
    if (hydrated) return;
    hydrated = true;
    const storage = resolveStorage();
    if (!storage) return;
    entries = readLatestFromStorage(storage) ?? {};
  };

  const syncFromStorage = () => {
    hydrated = true;
    const storage = resolveStorage();
    if (!storage) return;
    const latest = readLatestFromStorage(storage);
    if (latest === null) return;
    entries = mergeScrollProgressChanges(latest, dirtyChanges);
  };

  const clearTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const flush = () => {
    clearTimer();
    if (dirtyChanges.size === 0) return;
    const pending = new Map(dirtyChanges);
    dirtyChanges.clear();

    const storage = resolveStorage();
    if (!storage) return;

    const latest = readLatestFromStorage(storage);
    const merged =
      latest !== null ? mergeScrollProgressChanges(latest, pending) : entries;
    entries = merged;

    let candidate: DocScrollProgressMap = merged;
    while (true) {
      try {
        storage.setItem(storageKey, serializeScrollProgressMap(candidate));
        entries = candidate;
        return;
      } catch {
        const keys = Object.keys(candidate);
        if (keys.length <= 1) {
          return;
        }
        const dropCount = Math.max(1, Math.floor(keys.length / 2));
        const trimmed: DocScrollProgressMap = {};
        for (let i = dropCount; i < keys.length; i += 1) {
          trimmed[keys[i]] = candidate[keys[i]];
        }
        candidate = trimmed;
      }
    }
  };

  return {
    get(docKey: string): DocScrollProgress | undefined {
      if (!docKey) return undefined;
      ensureHydrated();
      return entries[docKey];
    },
    record(docKey: string, scrollTop: number, maxScroll: number): void {
      if (!docKey) return;
      ensureHydrated();
      const next = recordDocScrollProgress(
        entries,
        docKey,
        scrollTop,
        maxScroll
      );
      if (next === entries) return;
      entries = next;
      const updated = next[docKey] ?? null;
      dirtyChanges.delete(docKey);
      dirtyChanges.set(docKey, updated);
      clearTimer();
      timer = setTimeout(() => {
        timer = null;
        flush();
      }, debounceMs);
    },
    syncFromStorage,
    flush,
    dispose(): void {
      flush();
      clearTimer();
    },
  };
}
