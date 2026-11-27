'use client';

import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { HiCodeBracket } from 'react-icons/hi2';

export const CODE_THEMES = [
  { id: 'github', label: 'GitHub', type: 'light' },
  { id: 'github-dark', label: 'GitHub Dark', type: 'dark' },
  { id: 'monokai', label: 'Monokai', type: 'dark' },
  { id: 'dracula', label: 'Dracula', type: 'dark' },
  { id: 'one-dark', label: 'One Dark', type: 'dark' },
  { id: 'nord', label: 'Nord', type: 'dark' },
  { id: 'solarized-light', label: 'Solarized Light', type: 'light' },
] as const;

export type CodeThemeId = (typeof CODE_THEMES)[number]['id'];

interface CodeThemePickerProps {
  readonly value: CodeThemeId;
  readonly onChange: (theme: CodeThemeId) => void;
}

export function CodeThemePicker({ value, onChange }: CodeThemePickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionsRef = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const current = CODE_THEMES.find((t) => t.id === value);

  const focusOptionAt = (idx: number) => {
    const wrapped = (idx + CODE_THEMES.length) % CODE_THEMES.length;
    optionsRef.current[wrapped]?.focus();
  };

  return (
    <div ref={ref} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            const activeIdx = Math.max(
              0,
              CODE_THEMES.findIndex((t) => t.id === value)
            );
            setTimeout(() => focusOptionAt(activeIdx), 0);
          }
        }}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Code syntax theme: ${current?.label ?? 'Theme'}`}
        className="flex items-center gap-1.5 px-2.5 py-1.5 min-h-9 rounded-lg text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-accent hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        title="Code syntax theme"
      >
        <HiCodeBracket aria-hidden="true" className="w-4 h-4" />
        <span className="hidden xl:inline">{current?.label ?? 'Theme'}</span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Code syntax themes"
          className="absolute right-0 top-full mt-1 z-50 w-48 max-w-[calc(100vw-1.5rem)] py-1 rounded-xl border-2 border-gray-200 dark:border-white/15 bg-white dark:bg-surface-dark shadow-lg"
        >
          {CODE_THEMES.map((theme, idx) => (
            <button
              key={theme.id}
              ref={(el) => {
                optionsRef.current[idx] = el;
              }}
              type="button"
              role="option"
              aria-selected={theme.id === value}
              onClick={() => {
                onChange(theme.id);
                setOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  focusOptionAt(idx + 1);
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  focusOptionAt(idx - 1);
                } else if (e.key === 'Home') {
                  e.preventDefault();
                  focusOptionAt(0);
                } else if (e.key === 'End') {
                  e.preventDefault();
                  focusOptionAt(CODE_THEMES.length - 1);
                }
              }}
              className={cn(
                'w-full text-left px-3 py-2 sm:py-1.5 text-xs transition-colors flex items-center justify-between focus-visible:outline-none focus-visible:bg-accent/15',
                theme.id === value
                  ? 'bg-accent/10 text-accent font-medium'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5'
              )}
            >
              <span>{theme.label}</span>
              <span className="text-[10px] opacity-50">{theme.type}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
