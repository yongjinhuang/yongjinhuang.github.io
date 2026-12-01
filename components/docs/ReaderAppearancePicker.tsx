'use client';

import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  HiBars3BottomLeft,
  HiHashtag,
  HiBookOpen,
  HiArrowPath,
  HiMinus,
  HiPlus,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import { CODE_THEMES, type CodeThemeId } from './CodeThemePicker';

export type ReaderFontFamily = 'sans' | 'serif' | 'mono';
export type ReaderFontSize = 'sm' | 'md' | 'lg' | 'xl';
export type ReaderLineWidth = 'narrow' | 'optimal' | 'wide' | 'full';
export type ReaderPaperTheme = 'auto' | 'sepia' | 'dusk' | 'oled';

export interface ReaderAppearancePrefs {
  readonly fontFamily: ReaderFontFamily;
  readonly fontSize: ReaderFontSize;
  readonly lineWidth: ReaderLineWidth;
  readonly paperTheme: ReaderPaperTheme;
  readonly codeLineNumbers: boolean;
  readonly glossaryHighlights: boolean;
}

export const DEFAULT_READER_APPEARANCE: ReaderAppearancePrefs = {
  fontFamily: 'sans',
  fontSize: 'md',
  lineWidth: 'optimal',
  paperTheme: 'auto',
  codeLineNumbers: false,
  glossaryHighlights: true,
};

export const FONT_SIZE_ORDER: readonly ReaderFontSize[] = [
  'sm',
  'md',
  'lg',
  'xl',
];

export const FONT_SIZE_META: Record<
  ReaderFontSize,
  { readonly label: string; readonly px: string; readonly leading: string }
> = {
  sm: { label: 'Small', px: '14.5px', leading: '1.68' },
  md: { label: 'Default', px: '16px', leading: '1.75' },
  lg: { label: 'Large', px: '17.5px', leading: '1.78' },
  xl: { label: 'Extra Large', px: '19px', leading: '1.82' },
};

export const LINE_WIDTH_META: Record<
  ReaderLineWidth,
  {
    readonly label: string;
    readonly proseMax: string;
    readonly blockMax: string;
  }
> = {
  narrow: { label: 'Focus', proseMax: '62ch', blockMax: '46rem' },
  optimal: { label: 'Optimal', proseMax: '72ch', blockMax: '54rem' },
  wide: { label: 'Wide', proseMax: '86ch', blockMax: '64rem' },
  full: { label: 'Full', proseMax: '100%', blockMax: '100%' },
};

const FONT_OPTIONS: ReadonlyArray<{
  readonly id: ReaderFontFamily;
  readonly label: string;
  readonly sampleClass: string;
  readonly hint: string;
}> = [
  {
    id: 'sans',
    label: 'Sans',
    sampleClass: 'font-sans',
    hint: 'Plus Jakarta',
  },
  {
    id: 'serif',
    label: 'Serif',
    sampleClass: 'font-serif',
    hint: 'Newsreader',
  },
  {
    id: 'mono',
    label: 'Mono',
    sampleClass: 'font-mono',
    hint: 'JetBrains',
  },
];

const PAPER_OPTIONS: ReadonlyArray<{
  readonly id: ReaderPaperTheme;
  readonly label: string;
  readonly swatchClass: string;
}> = [
  {
    id: 'auto',
    label: 'Studio',
    swatchClass:
      'bg-white dark:bg-[#11131a] border-gray-300 dark:border-white/25',
  },
  {
    id: 'sepia',
    label: 'Sepia',
    swatchClass:
      'bg-[#fbf6ec] dark:bg-[#1c1814] border-[#d6c7ae] dark:border-[#4a3e31]',
  },
  {
    id: 'dusk',
    label: 'Dusk',
    swatchClass:
      'bg-[#eff4f9] dark:bg-[#1d2430] border-[#b8c7d9] dark:border-[#3b4961]',
  },
  {
    id: 'oled',
    label: 'OLED',
    swatchClass:
      'bg-white dark:bg-[#050507] border-gray-400 dark:border-white/35',
  },
];

export function isValidReaderFontFamily(v: unknown): v is ReaderFontFamily {
  return v === 'sans' || v === 'serif' || v === 'mono';
}

export function isValidReaderFontSize(v: unknown): v is ReaderFontSize {
  return v === 'sm' || v === 'md' || v === 'lg' || v === 'xl';
}

export function isValidReaderLineWidth(v: unknown): v is ReaderLineWidth {
  return v === 'narrow' || v === 'optimal' || v === 'wide' || v === 'full';
}

export function isValidReaderPaperTheme(v: unknown): v is ReaderPaperTheme {
  return v === 'auto' || v === 'sepia' || v === 'dusk' || v === 'oled';
}

interface ReaderAppearancePickerProps {
  readonly appearance: ReaderAppearancePrefs;
  readonly onChange: (patch: Partial<ReaderAppearancePrefs>) => void;
  readonly codeTheme: CodeThemeId;
  readonly onCodeThemeChange: (theme: CodeThemeId) => void;
  readonly codeWrap: boolean;
  readonly onToggleCodeWrap: () => void;
}

export function ReaderAppearancePicker({
  appearance,
  onChange,
  codeTheme,
  onCodeThemeChange,
  codeWrap,
  onToggleCodeWrap,
}: ReaderAppearancePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const sizeIdx = FONT_SIZE_ORDER.indexOf(appearance.fontSize);
  const isModified =
    appearance.fontFamily !== DEFAULT_READER_APPEARANCE.fontFamily ||
    appearance.fontSize !== DEFAULT_READER_APPEARANCE.fontSize ||
    appearance.lineWidth !== DEFAULT_READER_APPEARANCE.lineWidth ||
    appearance.paperTheme !== DEFAULT_READER_APPEARANCE.paperTheme ||
    appearance.codeLineNumbers !== DEFAULT_READER_APPEARANCE.codeLineNumbers ||
    appearance.glossaryHighlights !==
      DEFAULT_READER_APPEARANCE.glossaryHighlights;

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Reader typography and appearance settings"
        title="Typography & reading comfort"
        className={cn(
          'inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
          open || isModified
            ? 'border-accent/40 bg-accent/10 text-accent-text'
            : 'border-transparent text-gray-600 dark:text-gray-300 hover:text-accent-text hover:bg-black/5 dark:hover:bg-white/5'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'text-[13px] leading-none tracking-tight',
            appearance.fontFamily === 'serif'
              ? 'font-serif font-semibold'
              : appearance.fontFamily === 'mono'
                ? 'font-mono font-semibold text-xs'
                : 'font-sans font-bold'
          )}
        >
          Aa
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Reader typography and appearance"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className="absolute right-0 top-full mt-2 z-50 w-76 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] shadow-2xl p-3.5 space-y-3.5 origin-top-right text-[var(--docs-heading-fg)]"
          >
            {/* Header + Reset */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-tight">
                Reading Appearance
              </span>
              {isModified && (
                <button
                  type="button"
                  onClick={() => onChange(DEFAULT_READER_APPEARANCE)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-1"
                >
                  <HiArrowPath aria-hidden="true" className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>

            {/* Typeface Selector */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--docs-muted-fg)]">
                Typeface
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {FONT_OPTIONS.map((opt) => {
                  const active = appearance.fontFamily === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChange({ fontFamily: opt.id })}
                      className={cn(
                        'py-2 px-2 rounded-xl border text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                        active
                          ? 'border-accent bg-accent/10 text-accent-text'
                          : 'border-[var(--docs-border)] hover:border-accent/40 text-[var(--docs-body-fg)]'
                      )}
                    >
                      <span
                        className={cn(
                          'block text-base font-semibold leading-tight',
                          opt.sampleClass
                        )}
                      >
                        Ag
                      </span>
                      <span className="block text-[11px] font-semibold mt-0.5">
                        {opt.label}
                      </span>
                      <span className="block text-[9.5px] text-[var(--docs-muted-fg)] truncate">
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Font Size Stepper */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[var(--docs-muted-fg)]">
                  Text Size
                </span>
                <span className="font-mono tabular-nums text-[var(--docs-muted-fg)]">
                  {FONT_SIZE_META[appearance.fontSize].label} ·{' '}
                  {FONT_SIZE_META[appearance.fontSize].px}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={sizeIdx <= 0}
                  onClick={() => {
                    if (sizeIdx > 0) {
                      onChange({ fontSize: FONT_SIZE_ORDER[sizeIdx - 1] });
                    }
                  }}
                  aria-label="Decrease font size"
                  className="h-8 w-10 rounded-lg border border-[var(--docs-border)] inline-flex items-center justify-center hover:border-accent hover:text-accent-text disabled:opacity-35 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <HiMinus aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
                <div className="flex-1 grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.05]">
                  {FONT_SIZE_ORDER.map((sz, i) => (
                    <button
                      key={sz}
                      type="button"
                      aria-label={`Set font size to ${FONT_SIZE_META[sz].label}`}
                      aria-pressed={appearance.fontSize === sz}
                      onClick={() => onChange({ fontSize: sz })}
                      className={cn(
                        'h-7 rounded-md font-mono text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                        appearance.fontSize === sz
                          ? 'bg-accent text-[var(--accent-foreground,#000)] shadow-xs'
                          : 'text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)]'
                      )}
                    >
                      {i === 0 ? 'S' : i === 1 ? 'M' : i === 2 ? 'L' : 'XL'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={sizeIdx >= FONT_SIZE_ORDER.length - 1}
                  onClick={() => {
                    if (sizeIdx < FONT_SIZE_ORDER.length - 1) {
                      onChange({ fontSize: FONT_SIZE_ORDER[sizeIdx + 1] });
                    }
                  }}
                  aria-label="Increase font size"
                  className="h-8 w-10 rounded-lg border border-[var(--docs-border)] inline-flex items-center justify-center hover:border-accent hover:text-accent-text disabled:opacity-35 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <HiPlus aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Measure / Column Width */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[var(--docs-muted-fg)]">
                  Column Width
                </span>
                <span className="font-mono tabular-nums text-[var(--docs-muted-fg)]">
                  {LINE_WIDTH_META[appearance.lineWidth].proseMax}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.05]">
                {(
                  Object.keys(LINE_WIDTH_META) as Array<
                    keyof typeof LINE_WIDTH_META
                  >
                ).map((w) => {
                  const active = appearance.lineWidth === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChange({ lineWidth: w })}
                      className={cn(
                        'py-1.5 rounded-md text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                        active
                          ? 'bg-[var(--docs-canvas-bg)] text-accent-text shadow-xs border border-[var(--docs-border)]'
                          : 'text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)]'
                      )}
                    >
                      {LINE_WIDTH_META[w].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ambient Paper Surface */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--docs-muted-fg)]">
                Paper Surface
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {PAPER_OPTIONS.map((p) => {
                  const active = appearance.paperTheme === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChange({ paperTheme: p.id })}
                      className={cn(
                        'py-1.5 px-1.5 rounded-lg border flex flex-col items-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                        active
                          ? 'border-accent bg-accent/10 text-accent-text font-semibold'
                          : 'border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent/40'
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'w-4 h-4 rounded-full border',
                          p.swatchClass
                        )}
                      />
                      <span className="text-[10.5px] leading-none">
                        {p.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-[var(--docs-border)]" />

            {/* Code Blocks Preferences */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="docs-code-theme-select"
                  className="text-[11px] font-medium text-[var(--docs-muted-fg)]"
                >
                  Code Theme
                </label>
                <select
                  id="docs-code-theme-select"
                  value={codeTheme}
                  onChange={(e) =>
                    onCodeThemeChange(e.target.value as CodeThemeId)
                  }
                  className="h-7 px-2 rounded-lg text-xs font-medium bg-black/[0.04] dark:bg-white/[0.06] border border-[var(--docs-border)] text-[var(--docs-heading-fg)] focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  {CODE_THEMES.map((t) => (
                    <option
                      key={t.id}
                      value={t.id}
                      className="bg-white dark:bg-[#171923] text-gray-900 dark:text-gray-100"
                    >
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  aria-pressed={codeWrap}
                  onClick={onToggleCodeWrap}
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg border text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    codeWrap
                      ? 'border-accent bg-accent/10 text-accent-text font-semibold'
                      : 'border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent/40'
                  )}
                >
                  <HiBars3BottomLeft
                    aria-hidden="true"
                    className="w-3.5 h-3.5"
                  />
                  Wrap Code
                </button>
                <button
                  type="button"
                  aria-pressed={appearance.codeLineNumbers}
                  onClick={() =>
                    onChange({ codeLineNumbers: !appearance.codeLineNumbers })
                  }
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg border text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    appearance.codeLineNumbers
                      ? 'border-accent bg-accent/10 text-accent-text font-semibold'
                      : 'border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent/40'
                  )}
                >
                  <HiHashtag aria-hidden="true" className="w-3.5 h-3.5" />
                  Line Nos
                </button>
                <button
                  type="button"
                  aria-pressed={appearance.glossaryHighlights}
                  onClick={() =>
                    onChange({
                      glossaryHighlights: !appearance.glossaryHighlights,
                    })
                  }
                  title="Toggle inline Cambridge vocabulary & idiom underlines"
                  className={cn(
                    'col-span-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    appearance.glossaryHighlights
                      ? 'border-accent bg-accent/10 text-accent-text font-semibold'
                      : 'border-[var(--docs-border)] text-[var(--docs-body-fg)] hover:border-accent/40'
                  )}
                >
                  <HiBookOpen aria-hidden="true" className="w-3.5 h-3.5" />
                  Inline Glossary
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
