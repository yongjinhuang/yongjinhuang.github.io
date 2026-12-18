import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SCROLL_PROGRESS_ENTRIES,
  MIN_SCROLLABLE_DELTA_PX,
  createScrollProgressStore,
  parseScrollProgressMap,
  recordDocScrollProgress,
  resolveRestoredScrollTop,
  serializeScrollProgressMap,
} from '../scroll-progress.ts';
import { DOCS_STORAGE_KEYS } from '../vault-registry.ts';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  const writes: Array<{ key: string; value: string }> = [];
  return {
    data,
    writes,
    getItem(key: string): string | null {
      return data.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      writes.push({ key, value });
      data.set(key, value);
    },
  };
}

test('parseScrollProgressMap ignores invalid JSON/shapes, drops bad entries, and keeps newest bounded entries', () => {
  assert.deepEqual(parseScrollProgressMap(null), {});
  assert.deepEqual(parseScrollProgressMap(''), {});
  assert.deepEqual(parseScrollProgressMap('{bad json'), {});
  assert.deepEqual(parseScrollProgressMap('[]'), {});
  assert.deepEqual(parseScrollProgressMap('"hello"'), {});

  const mixed = JSON.stringify({
    'vault:good': { top: 420.6, ratio: 0.35 },
    'vault:zero': { top: 0, ratio: 0 },
    'vault:neg': { top: -10, ratio: 0.2 },
    'vault:bad-ratio': { top: 100, ratio: 1.5 },
    'vault:nan': { top: 'nope', ratio: 0.5 },
    '': { top: 50, ratio: 0.1 },
    'vault:ok-end': { top: 900, ratio: 1 },
  });

  assert.deepEqual(parseScrollProgressMap(mixed), {
    'vault:good': { top: 421, ratio: 0.35 },
    'vault:ok-end': { top: 900, ratio: 1 },
  });

  const oversized: Record<string, { top: number; ratio: number }> = {};
  for (let i = 0; i < MAX_SCROLL_PROGRESS_ENTRIES + 15; i += 1) {
    oversized[`v:doc-${i}`] = { top: 100 + i, ratio: 0.5 };
  }
  const parsedOversized = parseScrollProgressMap(JSON.stringify(oversized));
  const keys = Object.keys(parsedOversized);
  assert.equal(keys.length, MAX_SCROLL_PROGRESS_ENTRIES);
  assert.equal(keys[0], 'v:doc-15');
  assert.equal(
    keys[keys.length - 1],
    `v:doc-${MAX_SCROLL_PROGRESS_ENTRIES + 14}`
  );
});

test('recordDocScrollProgress stores ratio, protects unscrollable skeleton state, clears at top, and evicts LRU', () => {
  const empty = {};

  // Unscrollable container (skeleton or short doc) must not clobber existing saved progress
  const existing = recordDocScrollProgress(empty, 'v:a', 600, 1200);
  assert.deepEqual(existing, { 'v:a': { top: 600, ratio: 0.5 } });

  const afterSkeleton = recordDocScrollProgress(
    existing,
    'v:a',
    0,
    MIN_SCROLLABLE_DELTA_PX
  );
  assert.equal(afterSkeleton, existing);

  // Recording identical position at tail returns same reference
  const sameRef = recordDocScrollProgress(existing, 'v:a', 600, 1200);
  assert.equal(sameRef, existing);

  // Scrolling back to top (<= 2px) removes the entry
  const cleared = recordDocScrollProgress(existing, 'v:a', 1, 1200);
  assert.deepEqual(cleared, {});
  assert.equal(recordDocScrollProgress(cleared, 'v:a', 0, 1200), cleared);

  // Clamps scrollTop > maxScroll
  const clamped = recordDocScrollProgress(empty, 'v:b', 1500, 1000);
  assert.deepEqual(clamped, { 'v:b': { top: 1000, ratio: 1 } });

  // LRU promotion and bounded eviction
  let map: Record<string, { readonly top: number; readonly ratio: number }> =
    {};
  for (let i = 0; i < MAX_SCROLL_PROGRESS_ENTRIES; i += 1) {
    map = recordDocScrollProgress(map, `v:doc-${i}`, 200, 1000);
  }
  // Touch doc-0 so doc-1 becomes the oldest entry
  map = recordDocScrollProgress(map, 'v:doc-0', 400, 1000);
  map = recordDocScrollProgress(map, 'v:doc-new', 300, 1000);

  const keys = Object.keys(map);
  assert.equal(keys.length, MAX_SCROLL_PROGRESS_ENTRIES);
  assert.equal('v:doc-1' in map, false);
  assert.equal(map['v:doc-0']?.top, 400);
  assert.equal(keys[keys.length - 1], 'v:doc-new');
});

test('resolveRestoredScrollTop prefers exact pixel match when layout is unchanged and scales by ratio when layout changes', () => {
  assert.equal(resolveRestoredScrollTop(undefined, 2000), null);
  assert.equal(
    resolveRestoredScrollTop(
      { top: 500, ratio: 0.25 },
      MIN_SCROLLABLE_DELTA_PX
    ),
    null
  );

  // Same viewport height: exact pixel restoration
  assert.equal(resolveRestoredScrollTop({ top: 750, ratio: 0.25 }, 3000), 750);

  // Viewport resized or font size changed: proportional restoration
  assert.equal(resolveRestoredScrollTop({ top: 750, ratio: 0.25 }, 4000), 1000);

  // Bottom of document restores cleanly to new maxScroll
  assert.equal(resolveRestoredScrollTop({ top: 1200, ratio: 1 }, 1850), 1850);
});

test('createScrollProgressStore lazily hydrates, debounces writes, flushes synchronously, and survives storage errors', async () => {
  const initialRaw = serializeScrollProgressMap({
    'mental-model:doc-1': { top: 800, ratio: 0.4 },
  });
  const storage = createMemoryStorage({
    [DOCS_STORAGE_KEYS.scrollPositions]: initialRaw,
  });

  const store = createScrollProgressStore({ storage, debounceMs: 40 });

  // Lazily reads persisted value on first get()
  assert.deepEqual(store.get('mental-model:doc-1'), { top: 800, ratio: 0.4 });
  assert.equal(storage.writes.length, 0);

  // In-memory state updates immediately while storage write is debounced
  store.record('mental-model:doc-2', 300, 1000);
  store.record('mental-model:doc-2', 450, 1000);
  assert.deepEqual(store.get('mental-model:doc-2'), { top: 450, ratio: 0.45 });
  assert.equal(storage.writes.length, 0);

  // Explicit flush persists immediately and cancels redundant timer write
  store.flush();
  assert.equal(storage.writes.length, 1);
  assert.equal(storage.writes[0].key, DOCS_STORAGE_KEYS.scrollPositions);

  // Flushing when clean is a no-op
  store.flush();
  assert.equal(storage.writes.length, 1);

  // Wait past debounce window to ensure no duplicate write occurred
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(storage.writes.length, 1);

  // Debounced write fires automatically when not manually flushed
  store.record('mental-model:doc-1', 0, 2000);
  assert.equal(store.get('mental-model:doc-1'), undefined);
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(storage.writes.length, 2);

  // Fresh store instance sees persisted changes (simulated page refresh)
  const reloaded = createScrollProgressStore({ storage, debounceMs: 40 });
  assert.equal(reloaded.get('mental-model:doc-1'), undefined);
  assert.deepEqual(reloaded.get('mental-model:doc-2'), {
    top: 450,
    ratio: 0.45,
  });

  // Throwing storage (private browsing / quota exceeded) never throws
  const brokenStorage = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };
  const resilient = createScrollProgressStore({
    storage: brokenStorage,
    debounceMs: 10,
  });
  assert.equal(resilient.get('v:x'), undefined);
  resilient.record('v:x', 200, 1000);
  assert.deepEqual(resilient.get('v:x'), { top: 200, ratio: 0.2 });
  assert.doesNotThrow(() => resilient.flush());
  resilient.dispose();
  store.dispose();
  reloaded.dispose();
});

test('createScrollProgressStore merges concurrent multi-tab updates on flush and supports syncFromStorage', () => {
  const storage = createMemoryStorage();
  const tab1 = createScrollProgressStore({ storage, debounceMs: 50 });
  const tab2 = createScrollProgressStore({ storage, debounceMs: 50 });

  // Tab 1 records and flushes docA
  tab1.record('v:docA', 400, 1000);
  tab1.flush();

  // Tab 2 records and flushes docB
  tab2.record('v:docB', 700, 1000);
  tab2.flush();

  // Tab 1 records docA again and flushes — must NOT wipe Tab 2's docB
  tab1.record('v:docA', 600, 1000);
  tab1.flush();

  const merged = parseScrollProgressMap(
    storage.getItem(DOCS_STORAGE_KEYS.scrollPositions)
  );
  assert.deepEqual(merged, {
    'v:docB': { top: 700, ratio: 0.7 },
    'v:docA': { top: 600, ratio: 0.6 },
  });

  // Explicit scroll-back-to-top in Tab 1 removes docA without wiping docB
  tab1.record('v:docA', 0, 1000);
  tab1.flush();
  const afterClear = parseScrollProgressMap(
    storage.getItem(DOCS_STORAGE_KEYS.scrollPositions)
  );
  assert.deepEqual(afterClear, {
    'v:docB': { top: 700, ratio: 0.7 },
  });

  // syncFromStorage brings Tab 2 up to date while preserving Tab 2's unsaved edits
  tab2.record('v:docC', 250, 1000);
  tab2.syncFromStorage();
  assert.equal(tab2.get('v:docA'), undefined);
  assert.deepEqual(tab2.get('v:docC'), { top: 250, ratio: 0.25 });

  tab1.dispose();
  tab2.dispose();
});

test('createScrollProgressStore trims oldest entries and retries when setItem hits QuotaExceededError', () => {
  const data = new Map<string, string>();
  const maxBytes = 140;
  const quotaStorage = {
    getItem(key: string): string | null {
      return data.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      if (value.length > maxBytes) {
        throw new Error('QuotaExceededError');
      }
      data.set(key, value);
    },
  };

  const store = createScrollProgressStore({
    storage: quotaStorage,
    debounceMs: 50,
  });
  for (let i = 0; i < 8; i += 1) {
    store.record(`v:doc-${i}`, 100 + i * 50, 1000);
  }
  store.flush();

  const saved = parseScrollProgressMap(
    quotaStorage.getItem(DOCS_STORAGE_KEYS.scrollPositions)
  );
  assert.ok(Object.keys(saved).length >= 1);
  assert.deepEqual(saved['v:doc-7'], { top: 450, ratio: 0.45 });
  store.dispose();
});
