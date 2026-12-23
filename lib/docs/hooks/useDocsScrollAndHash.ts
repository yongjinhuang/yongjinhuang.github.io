'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  findHeadingBySlug,
  getPreferredScrollBehavior,
} from '../markdown-utils';

interface UseDocsScrollAndHashOptions {
  readonly vault: string;
  readonly activeTab: string;
  readonly hash: string;
  readonly setHash: (hash: string, options?: { replace?: boolean }) => void;
  readonly activeScrollElement: HTMLElement | null;
  readonly singleScrollEl: HTMLElement | null;
  readonly rawActiveContent: string;
  readonly mainContent: string | undefined;
  readonly splitContent: string | undefined;
  readonly isSplitActive: boolean;
  readonly activeSplitPane: 'left' | 'right';
  readonly onDocumentOrHashChange?: () => void;
}

export function useDocsScrollAndHash({
  vault,
  activeTab,
  hash,
  setHash,
  activeScrollElement,
  singleScrollEl,
  rawActiveContent,
  mainContent,
  splitContent,
  isSplitActive,
  activeSplitPane,
  onDocumentOrHashChange,
}: UseDocsScrollAndHashOptions) {
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const syncReadingProgress = useCallback(() => {
    const el = activeScrollElement;
    if (!el) {
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = 'scaleX(0)';
      }
      setShowBackToTop(false);
      return;
    }

    const maxScroll = el.scrollHeight - el.clientHeight;
    const ratio =
      maxScroll > 8 ? Math.min(1, Math.max(0, el.scrollTop / maxScroll)) : 0;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${ratio})`;
    }
    const nextBackToTop = el.scrollTop > 560;
    setShowBackToTop((prev) => (prev === nextBackToTop ? prev : nextBackToTop));
  }, [activeScrollElement]);

  // Track reading progress ratio via GPU-composited scaleX (0 React re-renders) + ResizeObserver
  useEffect(() => {
    const el = activeScrollElement;
    if (!el) {
      syncReadingProgress();
      return;
    }

    syncReadingProgress();
    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        syncReadingProgress();
      });
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    let ro: ResizeObserver | null = null;
    let mo: MutationObserver | null = null;
    let observedChild: Element | null = null;

    const syncObservedChild = () => {
      if (!ro) return;
      const nextChild = el.firstElementChild;
      if (nextChild === observedChild) return;
      if (observedChild) ro.unobserve(observedChild);
      observedChild = nextChild;
      if (observedChild) ro.observe(observedChild);
    };

    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => onScroll());
      ro.observe(el);
      syncObservedChild();
    }
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => {
        syncObservedChild();
        onScroll();
      });
      mo.observe(el, { childList: true });
    }
    return () => {
      el.removeEventListener('scroll', onScroll);
      ro?.disconnect();
      mo?.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [activeScrollElement, rawActiveContent, syncReadingProgress]);

  // Clear stale #hash once the user manually scrolls away so refresh restores reading progress
  useEffect(() => {
    const el = activeScrollElement;
    if (!el || !hash) return;

    let userScrolled = false;
    const armUserScroll = () => {
      userScrolled = true;
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'PageDown' ||
        event.key === 'PageUp' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        event.key === ' '
      ) {
        userScrolled = true;
      }
    };
    const handleScroll = () => {
      if (!userScrolled) return;
      userScrolled = false;
      setHash('', { replace: true });
    };

    el.addEventListener('wheel', armUserScroll, { passive: true });
    el.addEventListener('touchmove', armUserScroll, { passive: true });
    el.addEventListener('pointerdown', armUserScroll, { passive: true });
    el.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('keydown', handleKeyDown, { passive: true });

    return () => {
      el.removeEventListener('wheel', armUserScroll);
      el.removeEventListener('touchmove', armUserScroll);
      el.removeEventListener('pointerdown', armUserScroll);
      el.removeEventListener('scroll', handleScroll);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeScrollElement, hash, setHash]);

  // Handle #hash deep-link scrolling when document or hash changes
  useEffect(() => {
    onDocumentOrHashChange?.();
    if (!hash) return;
    const scrollRoot = activeScrollElement ?? singleScrollEl;
    if (!scrollRoot) return;

    const targetContent =
      isSplitActive && activeSplitPane === 'right' ? splitContent : mainContent;
    if (!targetContent) return;

    let mo: MutationObserver | null = null;
    let timeoutId: number | null = null;

    const teardownObserver = () => {
      mo?.disconnect();
      mo = null;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const scrollToTarget = (): boolean => {
      const target = findHeadingBySlug(scrollRoot, hash);
      if (!target) return false;
      target.scrollIntoView({
        behavior: getPreferredScrollBehavior(),
        block: 'start',
      });
      return true;
    };

    const raf = window.requestAnimationFrame(() => {
      if (scrollToTarget()) return;
      if (typeof MutationObserver === 'undefined') return;

      mo = new MutationObserver(() => {
        if (scrollToTarget()) {
          teardownObserver();
        }
      });
      mo.observe(scrollRoot, { childList: true, subtree: true });
      timeoutId = window.setTimeout(teardownObserver, 3000);
    });

    return () => {
      window.cancelAnimationFrame(raf);
      teardownObserver();
    };
  }, [
    vault,
    activeTab,
    hash,
    mainContent,
    splitContent,
    isSplitActive,
    activeSplitPane,
    activeScrollElement,
    singleScrollEl,
    onDocumentOrHashChange,
  ]);

  const handleScrollToTop = useCallback(() => {
    if (hash) {
      setHash('', { replace: true });
    }
    activeScrollElement?.scrollTo({
      top: 0,
      behavior: getPreferredScrollBehavior(),
    });
  }, [activeScrollElement, hash, setHash]);

  return {
    progressBarRef,
    showBackToTop,
    syncReadingProgress,
    handleScrollToTop,
  } as const;
}
