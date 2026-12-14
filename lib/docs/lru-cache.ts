export class LruCache<K, V> {
  private readonly map = new Map<K, V>();
  private readonly maxEntries: number;
  private readonly onEvict?: (key: K, value: V) => void;

  constructor(maxEntries: number, onEvict?: (key: K, value: V) => void) {
    this.maxEntries = Math.max(1, maxEntries);
    this.onEvict = onEvict;
  }

  get size(): number {
    return this.map.size;
  }

  has(key: K): boolean {
    return this.map.has(key);
  }

  get(key: K): V | undefined {
    const value = this.map.get(key);
    if (value !== undefined || this.map.has(key)) {
      this.map.delete(key);
      this.map.set(key, value as V);
    }
    return value;
  }

  set(key: K, value: V): void {
    if (this.map.has(key)) {
      const existing = this.map.get(key) as V;
      this.map.delete(key);
      if (existing !== value) {
        this.onEvict?.(key, existing);
      }
    } else {
      while (this.map.size >= this.maxEntries) {
        const oldestIter = this.map.keys().next();
        if (oldestIter.done) break;
        const oldestKey = oldestIter.value;
        const oldestVal = this.map.get(oldestKey) as V;
        this.map.delete(oldestKey);
        this.onEvict?.(oldestKey, oldestVal);
      }
    }
    this.map.set(key, value);
  }

  delete(key: K): boolean {
    if (!this.map.has(key)) return false;
    const val = this.map.get(key) as V;
    this.map.delete(key);
    this.onEvict?.(key, val);
    return true;
  }

  clear(): void {
    if (this.onEvict) {
      for (const [k, v] of this.map.entries()) {
        this.onEvict(k, v);
      }
    }
    this.map.clear();
  }
}
