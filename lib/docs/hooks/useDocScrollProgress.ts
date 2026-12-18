'use client';

import { useEffect, useRef, useState } from 'react';
import {
  createScrollProgressStore,
  resolveRestoredScrollTop,
  type ScrollProgressStore,
} from '../scroll-progress';
import { DOCS_STORAGE_KEYS } from '../vault-registry';

const RESTORE_SETTLE_MS = 1500;
const PROGRAMMATIC_SCROLL_TOLERANCE_PX = 3;
const MODIFIER_KEYS = new Set(['Meta', 'Control', 'Alt', 'Shift']);

export function useDocsScrollProgressStore(): ScrollProgressStore {
  const [store] = useState<ScrollProgressStore>(() =>
    createScrollProgressStore()
  );

  useEffect(() => {
    const flush = () => store.flush();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        store.flush();
      }
    };
    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === DOCS_STORAGE_KEYS.scrollPositions
      ) {
        store.syncFromStorage();
      }
    };

    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      store.flush();
    };
  }, [store]);

  return store;
}

export interface UsePaneScrollProgressOptions {
  readonly store: ScrollProgressStore;
  readonly scrollElement: HTMLElement | null;
  readonly docKey: string;
  readonly isReady: boolean;
  readonly isContentReady: boolean;
  readonly hasHash: boolean;
  readonly onRestored?: () => void;
  readonly onUserScroll?: () => void;
}

export function usePaneScrollProgress({
  store,
  scrollElement,
  docKey,
  isReady,
  isContentReady,
  hasHash,
  onRestored,
  onUserScroll,
}: UsePaneScrollProgressOptions): void {
  const restoringRef = useRef(false);
  const suppressResetRef = useRef(false);
  const expectedTopRef = useRef<number | null>(null);
  const expectedScrollHeightRef = useRef<number | null>(null);
  const resetRafRef = useRef<number | null>(null);
  const handledRef = useRef<{ el: HTMLElement; docKey: string } | null>(null);
  const cancelRestoreRef = useRef<(() => void) | null>(null);
  const onRestoredRef = useRef(onRestored);
  const onUserScrollRef = useRef(onUserScroll);

  useEffect(() => {
    onRestoredRef.current = onRestored;
  }, [onRestored]);

  useEffect(() => {
    onUserScrollRef.current = onUserScroll;
  }, [onUserScroll]);

  // Cancel any in-flight restore immediately if hash navigation takes over
  useEffect(() => {
    if (hasHash) {
      cancelRestoreRef.current?.();
    }
  }, [hasHash]);

  // Reset scroll container to top while switching to an unloaded document (without recording)
  useEffect(() => {
    if (!scrollElement || !docKey || !isReady || isContentReady) {
      return;
    }
    const alreadyHandled =
      handledRef.current?.el === scrollElement &&
      handledRef.current.docKey === docKey;
    if (alreadyHandled) return;
    handledRef.current = null;
    cancelRestoreRef.current?.();

    suppressResetRef.current = true;
    scrollElement.scrollTo({ top: 0, behavior: 'instant' });
    expectedTopRef.current = scrollElement.scrollTop;
    expectedScrollHeightRef.current = scrollElement.scrollHeight;
    onRestoredRef.current?.();

    if (resetRafRef.current !== null) {
      window.cancelAnimationFrame(resetRafRef.current);
    }
    resetRafRef.current = window.requestAnimationFrame(() => {
      resetRafRef.current = null;
      suppressResetRef.current = false;
      if (!restoringRef.current) {
        expectedTopRef.current = null;
        expectedScrollHeightRef.current = null;
      }
    });
  }, [scrollElement, docKey, isReady, isContentReady]);

  // Restore saved progress once per (scrollElement, docKey) after content is ready
  useEffect(() => {
    if (!scrollElement || !docKey || !isReady || !isContentReady) {
      return;
    }

    const alreadyHandled =
      handledRef.current?.el === scrollElement &&
      handledRef.current.docKey === docKey;
    if (alreadyHandled) return;

    handledRef.current = { el: scrollElement, docKey };
    cancelRestoreRef.current?.();

    const programmaticResetToTop = () => {
      restoringRef.current = false;
      suppressResetRef.current = true;
      scrollElement.scrollTo({ top: 0, behavior: 'instant' });
      expectedTopRef.current = scrollElement.scrollTop;
      expectedScrollHeightRef.current = scrollElement.scrollHeight;
      onRestoredRef.current?.();
      if (resetRafRef.current !== null) {
        window.cancelAnimationFrame(resetRafRef.current);
      }
      resetRafRef.current = window.requestAnimationFrame(() => {
        resetRafRef.current = null;
        suppressResetRef.current = false;
        if (!restoringRef.current) {
          expectedTopRef.current = null;
          expectedScrollHeightRef.current = null;
        }
      });
    };

    if (hasHash) {
      // Clear previous document's stale scroll offset so browser clamping cannot clobber target progress
      programmaticResetToTop();
      return;
    }

    const saved = store.get(docKey);
    if (!saved) {
      programmaticResetToTop();
      return;
    }

    let active = true;
    restoringRef.current = true;
    suppressResetRef.current = false;
    let rafId: number | null = null;
    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    let ro: ResizeObserver | null = null;
    let mo: MutationObserver | null = null;
    let observedChild: Element | null = null;

    const applyRestore = () => {
      if (!active) return;
      const maxScroll = scrollElement.scrollHeight - scrollElement.clientHeight;
      const target = resolveRestoredScrollTop(saved, maxScroll);
      if (target === null) return;
      scrollElement.scrollTo({ top: target, behavior: 'instant' });
      expectedTopRef.current = scrollElement.scrollTop;
      expectedScrollHeightRef.current = scrollElement.scrollHeight;
      onRestoredRef.current?.();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (MODIFIER_KEYS.has(event.key)) return;
      cancelRestore();
    };

    const cancelRestore = () => {
      if (!active) return;
      active = false;
      restoringRef.current = false;
      expectedTopRef.current = null;
      expectedScrollHeightRef.current = null;
      if (cancelRestoreRef.current === cancelRestore) {
        cancelRestoreRef.current = null;
      }
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (settleTimer !== null) {
        clearTimeout(settleTimer);
        settleTimer = null;
      }
      ro?.disconnect();
      ro = null;
      mo?.disconnect();
      mo = null;
      scrollElement.removeEventListener('wheel', cancelRestore);
      scrollElement.removeEventListener('touchstart', cancelRestore);
      scrollElement.removeEventListener('pointerdown', cancelRestore);
      document.removeEventListener('keydown', handleKeyDown, true);
    };

    cancelRestoreRef.current = cancelRestore;

    const syncObservedChild = () => {
      if (!ro) return;
      const nextChild = scrollElement.firstElementChild;
      if (nextChild === observedChild) return;
      if (observedChild) {
        ro.unobserve(observedChild);
      }
      observedChild = nextChild;
      if (observedChild) {
        ro.observe(observedChild);
      }
    };

    applyRestore();
    rafId = window.requestAnimationFrame(() => {
      rafId = null;
      applyRestore();
    });

    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => applyRestore());
      ro.observe(scrollElement);
      syncObservedChild();
    }

    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => {
        syncObservedChild();
        applyRestore();
      });
      mo.observe(scrollElement, { childList: true });
    }

    scrollElement.addEventListener('wheel', cancelRestore, { passive: true });
    scrollElement.addEventListener('touchstart', cancelRestore, {
      passive: true,
    });
    scrollElement.addEventListener('pointerdown', cancelRestore, {
      passive: true,
    });
    document.addEventListener('keydown', handleKeyDown, {
      passive: true,
      capture: true,
    });

    settleTimer = setTimeout(cancelRestore, RESTORE_SETTLE_MS);

    return () => {
      const wasActive = active;
      cancelRestore();
      // Preserve StrictMode / effect-replay resilience when an in-flight restore is torn down
      if (
        wasActive &&
        handledRef.current?.el === scrollElement &&
        handledRef.current.docKey === docKey
      ) {
        handledRef.current = null;
      }
    };
  }, [store, scrollElement, docKey, isReady, isContentReady, hasHash]);

  // Cancel pending reset rAF on unmount
  useEffect(() => {
    return () => {
      if (resetRafRef.current !== null) {
        window.cancelAnimationFrame(resetRafRef.current);
        resetRafRef.current = null;
      }
    };
  }, []);

  // Record user-driven scroll progress into the shared store
  useEffect(() => {
    if (!scrollElement || !docKey || !isReady || !isContentReady) {
      return;
    }

    const recordCurrent = () => {
      const expected = expectedTopRef.current;
      const expectedHeight = expectedScrollHeightRef.current;
      const heightChanged =
        expectedHeight !== null &&
        Math.abs(scrollElement.scrollHeight - expectedHeight) > 1;
      const movedAwayFromProgrammatic =
        !heightChanged &&
        expected !== null &&
        Math.abs(scrollElement.scrollTop - expected) >
          PROGRAMMATIC_SCROLL_TOLERANCE_PX;

      if (suppressResetRef.current) {
        if (!movedAwayFromProgrammatic) return;
        suppressResetRef.current = false;
        expectedTopRef.current = null;
        expectedScrollHeightRef.current = null;
      }

      if (restoringRef.current) {
        // Detects native scrollbar drags or Back-to-Top clicks without tripping on CSS scroll anchoring
        if (!movedAwayFromProgrammatic) return;
        cancelRestoreRef.current?.();
      }

      onUserScrollRef.current?.();
      const maxScroll = scrollElement.scrollHeight - scrollElement.clientHeight;
      store.record(docKey, scrollElement.scrollTop, maxScroll);
    };

    scrollElement.addEventListener('scroll', recordCurrent, { passive: true });
    return () => {
      scrollElement.removeEventListener('scroll', recordCurrent);
      store.flush();
    };
  }, [store, scrollElement, docKey, isReady, isContentReady]);
}
