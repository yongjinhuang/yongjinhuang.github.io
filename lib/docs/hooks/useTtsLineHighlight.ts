'use client';

import { useEffect } from 'react';
import { getPreferredScrollBehavior } from '../markdown-utils';

interface TtsReadingSyncSnapshot {
  readonly activeLine: number | null;
  readonly isPlaying: boolean;
  readonly followAlong: boolean;
}

interface UseTtsLineHighlightOptions {
  readonly scrollElement: HTMLElement | null;
  readonly audioOpen: boolean;
  readonly readingSync: TtsReadingSyncSnapshot;
  readonly contentVersion: string;
}

export function useTtsLineHighlight({
  scrollElement,
  audioOpen,
  readingSync,
  contentVersion,
}: UseTtsLineHighlightOptions): void {
  useEffect(() => {
    const root = scrollElement;
    if (!root) return;

    const clearHighlights = () => {
      root
        .querySelectorAll<HTMLElement>('[data-tts-active="true"]')
        .forEach((el) => el.removeAttribute('data-tts-active'));
    };

    if (!audioOpen || readingSync.activeLine === null) {
      clearHighlights();
      return;
    }

    const targetLine = readingSync.activeLine;
    const candidates = Array.from(
      root.querySelectorAll<HTMLElement>('article [data-source-line]')
    );
    if (candidates.length === 0) return;

    let bestEl: HTMLElement | null = null;
    for (const el of candidates) {
      const start = Number(el.getAttribute('data-source-line'));
      const end = Number(el.getAttribute('data-source-end-line') ?? start);
      if (!Number.isFinite(start)) continue;
      if (start === targetLine) {
        // Prefer innermost matching node (e.g. inner <p> inside <blockquote> or <li>)
        bestEl = el;
      } else if (
        start <= targetLine &&
        targetLine <= end &&
        (!bestEl ||
          Number(bestEl.getAttribute('data-source-line')) !== targetLine)
      ) {
        bestEl = el;
      }
    }

    if (!bestEl) {
      for (const el of candidates) {
        const start = Number(el.getAttribute('data-source-line'));
        if (Number.isFinite(start) && start <= targetLine) {
          bestEl = el;
        } else if (Number.isFinite(start) && start > targetLine) {
          break;
        }
      }
    }

    clearHighlights();
    if (!bestEl) return;

    bestEl.setAttribute('data-tts-active', 'true');

    if (readingSync.isPlaying && readingSync.followAlong) {
      const rootRect = root.getBoundingClientRect();
      const elRect = bestEl.getBoundingClientRect();
      const comfortTop = rootRect.top + rootRect.height * 0.16;
      const comfortBottom = rootRect.bottom - rootRect.height * 0.28;
      if (elRect.top < comfortTop || elRect.bottom > comfortBottom) {
        const nextTop =
          root.scrollTop + (elRect.top - rootRect.top) - rootRect.height * 0.34;
        root.scrollTo({
          top: Math.max(0, nextTop),
          behavior: getPreferredScrollBehavior(),
        });
      }
    }

    return () => {
      bestEl?.removeAttribute('data-tts-active');
    };
  }, [
    audioOpen,
    readingSync.activeLine,
    readingSync.isPlaying,
    readingSync.followAlong,
    scrollElement,
    contentVersion,
  ]);
}
