'use client';

import { useState, useRef, useEffect, type MouseEvent } from 'react';
import { usePathname } from 'next/navigation';
import { useColorScheme } from './ColorSchemeProvider';
import { useTheme } from './ThemeProvider';
import {
  getThemeTriggerButtonClass,
  type ThemeControlVariant,
} from './ThemeToggle';
import {
  COLOR_SCHEME_NAMES,
  SCHEME_DARK_COLORS,
  SCHEME_DISPLAY_COLORS,
  SCHEME_ZH_LABELS,
  type ColorSchemeName,
} from '@/lib/color-schemes';

function SchemeOption({
  name,
  color,
  isActive,
  isZh,
  onClick,
}: {
  readonly name: ColorSchemeName;
  readonly color: string;
  readonly isActive: boolean;
  readonly isZh: boolean;
  readonly onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const displayLabel = isZh ? SCHEME_ZH_LABELS[name] : name;

  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={isActive}
      onClick={onClick}
      className={`flex items-center gap-2 w-full px-2.5 py-2 text-xs font-medium rounded-md transition-colors duration-200 hover:bg-gray-100 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        isActive ? 'text-accent-text font-semibold bg-accent/10' : ''
      }`}
      aria-label={
        isZh ? `切换配色方案为 ${displayLabel}` : `Set color scheme to ${name}`
      }
    >
      <span
        aria-hidden="true"
        suppressHydrationWarning
        className="w-3.5 h-3.5 rounded-full border-2 shrink-0"
        style={{
          backgroundColor: color,
          borderColor: isActive ? 'currentColor' : 'transparent',
          boxShadow: isActive ? `0 0 0 1.5px ${color}` : 'none',
        }}
      />
      <span className={isZh ? 'truncate' : 'capitalize truncate'}>
        {displayLabel}
      </span>
      {isActive && (
        <span
          aria-hidden="true"
          className="ml-auto text-[11px] text-accent-text"
        >
          &#10003;
        </span>
      )}
    </button>
  );
}

export interface ColorSchemePickerProps {
  readonly variant?: ThemeControlVariant;
}

export function ColorSchemePicker({
  variant = 'portfolio',
}: ColorSchemePickerProps = {}) {
  const { scheme, isAuto, setScheme, setAuto } = useColorScheme();
  const { resolvedTheme } = useTheme();
  const pathname = usePathname();
  const isZh = pathname?.startsWith('/zh') ?? false;
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const swatchColors =
    resolvedTheme === 'dark' ? SCHEME_DARK_COLORS : SCHEME_DISPLAY_COLORS;

  // Close popover on outside click and support Escape + ArrowUp/Down/Home/End keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: PointerEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        buttonRef.current?.focus();
        return;
      }

      if (
        event.key !== 'ArrowDown' &&
        event.key !== 'ArrowUp' &&
        event.key !== 'Home' &&
        event.key !== 'End'
      ) {
        return;
      }

      const items = popoverRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitemradio"]'
      );
      if (!items || items.length === 0) return;

      event.preventDefault();
      const activeElement = document.activeElement;
      const currentIndex = Array.from(items).findIndex(
        (item) => item === activeElement
      );

      let nextIndex = 0;
      if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = items.length - 1;
      } else if (event.key === 'ArrowDown') {
        nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
      } else if (event.key === 'ArrowUp') {
        nextIndex =
          currentIndex < 0
            ? items.length - 1
            : (currentIndex - 1 + items.length) % items.length;
      }

      items[nextIndex]?.focus();
    }

    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const popoverSurfaceClass =
    variant === 'docs'
      ? 'border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] shadow-xl'
      : 'border border-[var(--card-border)] bg-[var(--bg-card)] shadow-[0_4px_12px_rgba(15,23,42,0.08),0_16px_32px_-16px_rgba(15,23,42,0.14)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.45),0_16px_32px_-12px_rgba(0,0,0,0.65)]';

  const swatchRingOffsetClass =
    variant === 'docs'
      ? 'ring-offset-[var(--docs-canvas-bg)]'
      : 'ring-offset-[var(--bg-card)]';

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`relative ${getThemeTriggerButtonClass(variant)}`}
        aria-label={isZh ? '切换配色方案' : 'Change color scheme'}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <span
          data-color-swatch=""
          className={`w-4 h-4 rounded-full transition-transform duration-200 ${
            isAuto
              ? `ring-2 ring-offset-2 ring-accent/45 ${swatchRingOffsetClass}`
              : ''
          }`}
          style={{ backgroundColor: 'var(--accent)' }}
          suppressHydrationWarning
        />
      </button>

      <div
        ref={popoverRef}
        role="menu"
        aria-label={isZh ? '配色方案' : 'Color schemes'}
        aria-hidden={!isOpen || undefined}
        inert={!isOpen || undefined}
        className={`absolute right-0 top-full mt-2 w-60 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain rounded-xl ${popoverSurfaceClass} p-2 z-50 origin-top-right transition-[opacity,transform] duration-150 ease-out ${
          isOpen
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 -translate-y-1.5 scale-95 pointer-events-none'
        }`}
      >
        {/* Auto option */}
        <button
          type="button"
          role="menuitemradio"
          aria-checked={isAuto}
          onClick={(event) => {
            setAuto();
            setIsOpen(false);
            if (event.detail === 0) {
              buttonRef.current?.focus();
            }
          }}
          className={`flex items-center gap-2 w-full px-2.5 py-2 text-xs font-medium rounded-md transition-colors duration-200 hover:bg-gray-100 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            isAuto ? 'text-accent-text font-semibold bg-accent/10' : ''
          }`}
        >
          <span
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded-full shrink-0 border-2 border-gray-400/70 dark:border-white/40"
          />
          <span>{isZh ? '自动（每小时）' : 'Auto (Hourly)'}</span>
          {isAuto && (
            <span
              aria-hidden="true"
              className="ml-auto text-xs text-accent-text"
            >
              &#10003;
            </span>
          )}
        </button>

        <div className="h-px bg-gray-200 dark:bg-white/10 my-1.5" />

        {/* Scheme options in 2-column grid */}
        <div className="grid grid-cols-2 gap-1">
          {COLOR_SCHEME_NAMES.map((name: ColorSchemeName) => (
            <SchemeOption
              key={name}
              name={name}
              color={swatchColors[name]}
              isActive={!isAuto && scheme === name}
              isZh={isZh}
              onClick={(event) => {
                setScheme(name);
                setIsOpen(false);
                if (event.detail === 0) {
                  buttonRef.current?.focus();
                }
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
