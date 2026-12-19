'use client';

import { useEffect, useRef } from 'react';
import type { InterviewFileMeta } from '@/types';

interface UseDocsKeyboardShortcutsOptions {
  readonly shortcutsModalOpen: boolean;
  readonly mobileTocOpen: boolean;
  readonly mobileSidebarOpen: boolean;
  readonly zenMode: boolean;
  readonly searchModalOpen: boolean;
  readonly prevFile: InterviewFileMeta | null;
  readonly nextFile: InterviewFileMeta | null;
  readonly onCloseShortcuts: () => void;
  readonly onToggleShortcuts: () => void;
  readonly onCloseMobileToc: () => void;
  readonly onCloseMobileSidebar: () => void;
  readonly onExitZenMode: () => void;
  readonly onToggleZenMode: () => void;
  readonly onToggleSearch: () => void;
  readonly onOpenSearch: () => void;
  readonly onFocusExplorer: () => void;
  readonly onToggleLeftPanel: () => void;
  readonly onOpenLeftPanelFromZen: () => void;
  readonly onToggleRightPanel: () => void;
  readonly onOpenRightPanelFromZen: () => void;
  readonly onToggleAudio: () => void;
  readonly onNavigateSlug: (slug: string) => void;
}

export function useDocsKeyboardShortcuts(
  options: UseDocsKeyboardShortcutsOptions
): void {
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;
      const opts = optionsRef.current;

      if (e.key === 'Escape') {
        if (opts.searchModalOpen) {
          return;
        }
        if (opts.shortcutsModalOpen) {
          opts.onCloseShortcuts();
          return;
        }
        if (opts.mobileTocOpen) {
          opts.onCloseMobileToc();
          return;
        }
        if (opts.mobileSidebarOpen) {
          opts.onCloseMobileSidebar();
          return;
        }
        if (opts.zenMode) {
          opts.onExitZenMode();
          return;
        }
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        opts.onToggleSearch();
        return;
      }

      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === 'e'
      ) {
        e.preventDefault();
        opts.onFocusExplorer();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        opts.onToggleZenMode();
        return;
      }

      const target = e.target instanceof HTMLElement ? e.target : null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if (isEditable || opts.searchModalOpen) return;

      if (e.altKey && !e.metaKey && !e.ctrlKey) {
        if (e.key === 'ArrowLeft' && opts.prevFile) {
          e.preventDefault();
          opts.onNavigateSlug(opts.prevFile.slug);
          return;
        }
        if (e.key === 'ArrowRight' && opts.nextFile) {
          e.preventDefault();
          opts.onNavigateSlug(opts.nextFile.slug);
          return;
        }
        if (e.key.toLowerCase() === 'l') {
          e.preventDefault();
          opts.onToggleAudio();
          return;
        }
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        opts.onOpenSearch();
      } else if (e.key === '?') {
        e.preventDefault();
        opts.onToggleShortcuts();
      } else if (e.key === '\\') {
        e.preventDefault();
        opts.onToggleZenMode();
      } else if (e.key === '[') {
        e.preventDefault();
        if (opts.zenMode) {
          opts.onOpenLeftPanelFromZen();
        } else {
          opts.onToggleLeftPanel();
        }
      } else if (e.key === ']') {
        e.preventDefault();
        if (opts.zenMode) {
          opts.onOpenRightPanelFromZen();
        } else {
          opts.onToggleRightPanel();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
