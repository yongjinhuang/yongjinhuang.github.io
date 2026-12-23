'use client';

import { useRef } from 'react';
import { HiXMark } from 'react-icons/hi2';
import { useFocusTrap } from '@/lib/docs/hooks/useFocusTrap';

interface KeyboardShortcutsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: 'Search & Navigation',
    items: [
      { keys: ['⌘', 'K'], altKeys: ['/'], label: 'Search across all vaults' },
      { keys: ['⌥', '←'], label: 'Previous document in vault' },
      { keys: ['⌥', '→'], label: 'Next document in vault' },
      { keys: ['⌘', '↵'], label: 'Open selected search result in Split View' },
    ],
  },
  {
    title: 'Sidebar & Explorer',
    items: [
      { keys: ['⌘', '⇧', 'E'], label: 'Focus sidebar file tree' },
      { keys: ['↑'], altKeys: ['↓'], label: 'Navigate folders & documents' },
      {
        keys: ['←'],
        altKeys: ['→'],
        label: 'Collapse / expand folder or parent',
      },
      {
        keys: ['⌘', '↵'],
        altKeys: ['⌥', 'Click'],
        label: 'Open document in Split View',
      },
      { keys: ['/'], label: 'Filter current vault (when in tree)' },
      { keys: ['S'], label: 'Pin / highlight focused folder' },
    ],
  },
  {
    title: 'Reading & Workspace',
    items: [
      { keys: ['\\'], altKeys: ['⌘', '\\'], label: 'Toggle Zen Focus Mode' },
      { keys: ['['], label: 'Toggle left navigation sidebar' },
      { keys: [']'], label: 'Toggle right Table of Contents' },
      { keys: ['⌥', 'L'], label: 'Open or close Audio Reader' },
      { keys: ['?'], label: 'Show keyboard shortcuts' },
      { keys: ['Esc'], label: 'Exit Zen mode or close active dialog' },
    ],
  },
] as const;

export function KeyboardShortcutsModal({
  isOpen,
  onClose,
}: KeyboardShortcutsModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useFocusTrap({
    isOpen,
    containerRef: dialogRef,
    initialFocusRef: closeBtnRef,
    onEscape: onClose,
  });

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      onClick={onClose}
      className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overscroll-contain"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] text-[var(--docs-heading-fg)] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--docs-border)]">
          <h2 className="text-sm font-bold tracking-tight">
            Keyboard Shortcuts
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="w-11 h-11 sm:w-8 sm:h-8 -mr-2 sm:mr-0 rounded-lg inline-flex items-center justify-center text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
          >
            <HiXMark aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75dvh] overflow-y-auto overscroll-contain scrollbar-thin">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--docs-muted-fg)]">
                {group.title}
              </h3>
              <div className="space-y-1.5">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 py-1 text-xs sm:text-[13px] text-[var(--docs-body-fg)]"
                  >
                    <span>{item.label}</span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="min-w-6 px-1.5 py-0.5 text-center text-xs font-mono font-semibold rounded-md bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--docs-border)] text-[var(--docs-heading-fg)]"
                        >
                          {k}
                        </kbd>
                      ))}
                      {'altKeys' in item && item.altKeys && (
                        <>
                          <span className="text-xs text-[var(--docs-muted-fg)] px-0.5">
                            or
                          </span>
                          {item.altKeys.map((k) => (
                            <kbd
                              key={`alt-${k}`}
                              className="min-w-6 px-1.5 py-0.5 text-center text-xs font-mono font-semibold rounded-md bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--docs-border)] text-[var(--docs-heading-fg)]"
                            >
                              {k}
                            </kbd>
                          ))}
                        </>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="px-5 py-3 border-t border-[var(--docs-border)] bg-[var(--docs-chrome-bg)] text-xs text-[var(--docs-muted-fg)]">
          On Windows and Linux, use{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--docs-border)] font-mono font-semibold text-[var(--docs-heading-fg)]">
            Ctrl
          </kbd>{' '}
          for ⌘ and{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--docs-border)] font-mono font-semibold text-[var(--docs-heading-fg)]">
            Alt
          </kbd>{' '}
          for ⌥.
        </div>
      </div>
    </div>
  );
}
