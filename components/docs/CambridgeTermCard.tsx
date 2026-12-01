'use client';

import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  type ReactNode,
} from 'react';
import {
  HiSpeakerWave,
  HiPlay,
  HiStop,
  HiArrowUpRight,
  HiArrowRight,
  HiArrowsPointingOut,
  HiLink,
  HiCheck,
  HiXMark,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import type { GlossaryEntry } from '@/types';
import {
  cleanSpeakableTerm,
  normalizeGlossarySurface,
  pronounceGlossaryText,
  stopGlossaryPronunciation,
} from '@/lib/docs';

type SpeakingTarget = 'uk' | 'us' | 'sentence' | null;

export interface CambridgeTermCardProps {
  readonly entry: GlossaryEntry;
  readonly category: string;
  readonly currentModuleStem?: string;
  readonly moduleTitle?: string;
  readonly canShowSplit?: boolean;
  readonly isHighlighted?: boolean;
  readonly showGlossaryFooter?: boolean;
  readonly idAttribute?: string;
  readonly onNavigateModule?: (
    moduleSlug: string,
    options?: { split?: boolean }
  ) => void;
  readonly onViewInGlossary?: (options?: { split?: boolean }) => void;
  readonly onCopyTermLink?: (termHash: string) => void;
  readonly onClose?: () => void;
  readonly compact?: boolean;
  readonly className?: string;
}

function escapeSurfacePattern(surface: string): string {
  return surface
    .split(' ')
    .filter(Boolean)
    .map((token) =>
      token
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/['’]/g, '[\\x27\\u2019]')
    )
    .join('\\s+');
}

function buildEntryHighlightRegex(entry: GlossaryEntry): RegExp | null {
  const seen = new Set<string>();
  const surfaces: string[] = [];

  for (const form of entry.forms) {
    const normalized = normalizeGlossarySurface(form);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      surfaces.push(normalized);
    }
  }

  const cleanedHead = normalizeGlossarySurface(cleanSpeakableTerm(entry.term));
  if (cleanedHead && !seen.has(cleanedHead)) {
    seen.add(cleanedHead);
    surfaces.push(cleanedHead);
  }

  if (surfaces.length === 0) return null;

  surfaces.sort((a, b) => b.length - a.length || a.localeCompare(b));
  const patterns = surfaces.map(escapeSurfacePattern).filter(Boolean);
  if (patterns.length === 0) return null;

  try {
    return new RegExp(
      `(?<![A-Za-z0-9\\x27\\u2019-])(${patterns.join('|')})(?![A-Za-z0-9\\x27\\u2019-])`,
      'gi'
    );
  } catch {
    return null;
  }
}

export function formatGlossaryModuleChip(
  sourceModule: string,
  moduleTitle?: string
): string {
  const trimmed = sourceModule.trim();
  if (trimmed === '00-README') {
    return moduleTitle ? `00 · ${moduleTitle}` : '00 · Overview';
  }
  const match = /^(\d{2})-(.+)$/.exec(trimmed);
  if (match) {
    if (moduleTitle) {
      return `${match[1]} · ${moduleTitle}`;
    }
    const readable = match[2]
      .toLowerCase()
      .split('-')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return `${match[1]} · ${readable}`;
  }
  return moduleTitle || trimmed;
}

export function CambridgeTermCard({
  entry,
  category,
  currentModuleStem,
  moduleTitle,
  canShowSplit = false,
  isHighlighted = false,
  showGlossaryFooter = false,
  idAttribute,
  onNavigateModule,
  onViewInGlossary,
  onCopyTermLink,
  onClose,
  compact = false,
  className,
}: CambridgeTermCardProps) {
  const [speakingTarget, setSpeakingTarget] = useState<SpeakingTarget>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const mountedRef = useRef(true);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setSpeakingTarget(null);
  }, [entry.id]);

  const highlightRegex = useMemo(
    () => buildEntryHighlightRegex(entry),
    [entry]
  );

  const renderHighlightedSentence = useCallback(
    (sentence: string): ReactNode => {
      if (!highlightRegex || !sentence) return sentence;
      const parts = sentence.split(highlightRegex);
      if (parts.length <= 1) return sentence;
      return parts.map((part, idx) =>
        idx % 2 === 1 ? (
          <strong
            key={idx}
            className="font-bold text-[var(--docs-heading-fg)] underline decoration-[#fec400]/85 decoration-[1.5px] underline-offset-2"
          >
            {part}
          </strong>
        ) : (
          part
        )
      );
    },
    [highlightRegex]
  );

  const handleSpeak = useCallback(
    (target: Exclude<SpeakingTarget, null>) => {
      if (speakingTarget === target) {
        stopGlossaryPronunciation();
        setSpeakingTarget(null);
        return;
      }

      setSpeakingTarget(target);
      const handleEnded = () => {
        if (!mountedRef.current) return;
        setSpeakingTarget((curr) => (curr === target ? null : curr));
      };

      if (target === 'sentence') {
        void pronounceGlossaryText(entry.example, 'us', {
          isHeadword: false,
          onEnd: handleEnded,
        });
      } else {
        void pronounceGlossaryText(entry.term, target, {
          isHeadword: true,
          onEnd: handleEnded,
        });
      }
    },
    [entry.example, entry.term, speakingTarget]
  );

  const handleCopyAnchor = useCallback(async () => {
    const hash = `term-${entry.id}`;
    onCopyTermLink?.(hash);
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${window.location.pathname}${window.location.search}#${encodeURIComponent(hash)}`;
      try {
        await navigator.clipboard.writeText(url);
        setCopiedLink(true);
        if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => {
          if (mountedRef.current) setCopiedLink(false);
          copyTimerRef.current = null;
        }, 1600);
      } catch {
        // Ignore clipboard errors
      }
    }
  }, [entry.id, onCopyTermLink]);

  const moduleSlug = category
    ? `${category}/${entry.sourceModule}`
    : entry.sourceModule;
  const isSameModule =
    Boolean(currentModuleStem) && currentModuleStem === entry.sourceModule;
  const moduleLabel = formatGlossaryModuleChip(entry.sourceModule, moduleTitle);

  return (
    <div
      id={idAttribute}
      className={cn(
        'group/card rounded-2xl border bg-[var(--docs-elevated-bg)] text-[var(--docs-heading-fg)] overflow-hidden font-sans transition-[border-color,box-shadow] duration-200 scroll-mt-24 flex flex-col',
        isHighlighted
          ? 'border-[#fec400] ring-2 ring-[#fec400]/80 shadow-lg'
          : 'border-[var(--docs-border)] shadow-2xs',
        className
      )}
    >
      {/* Authentic Cambridge Navy + Gold Top Strip */}
      <div className="bg-[#1d2a57] text-white border-b-2 border-[#fec400] px-3.5 py-2 flex items-center justify-between gap-2">
        <span
          className="px-2 py-0.5 rounded-sm bg-[#fec400] text-[#1d2a57] text-[10px] font-extrabold uppercase tracking-wider truncate"
          title={entry.domain}
        >
          {entry.domain}
        </span>

        <div className="flex items-center gap-1 min-w-0 shrink-0">
          {onNavigateModule && !isSameModule ? (
            <button
              type="button"
              onClick={() => onNavigateModule(moduleSlug)}
              title={`Open source chapter: ${entry.sourceModule}`}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/12 hover:bg-[#fec400] text-white/95 hover:text-[#1d2a57] text-[10.5px] font-mono font-semibold max-w-[165px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fec400]"
            >
              <span className="truncate">{moduleLabel}</span>
              <HiArrowUpRight aria-hidden="true" className="w-3 h-3 shrink-0" />
            </button>
          ) : (
            <span
              title={entry.sourceModule}
              className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/10 text-white/85 text-[10.5px] font-mono max-w-[165px] truncate"
            >
              {isSameModule ? `This file · ${entry.sourceModule}` : moduleLabel}
            </span>
          )}

          {idAttribute && (
            <button
              type="button"
              onClick={handleCopyAnchor}
              aria-label={copiedLink ? 'Copied term link' : 'Copy link to term'}
              title="Copy direct link to this expression"
              className="p-1 rounded-md text-white/75 hover:text-[#fec400] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fec400] transition-colors"
            >
              {copiedLink ? (
                <HiCheck
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-[#fec400]"
                />
              ) : (
                <HiLink aria-hidden="true" className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dictionary card"
              title="Close (Esc)"
              className="p-1 rounded-md text-white/80 hover:text-[#fec400] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fec400] transition-colors"
            >
              <HiXMark aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Dictionary Entry Body */}
      <div
        className={cn(
          'flex-1 flex flex-col',
          compact ? 'p-3.5 space-y-2.5' : 'p-4 space-y-3'
        )}
      >
        {/* Headword + POS + CEFR / Register */}
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h3
            className={cn(
              'font-extrabold tracking-tight text-[#1d2a57] dark:text-[#f8fafc] leading-snug',
              compact ? 'text-[1.08rem]' : 'text-lg sm:text-[1.2rem]'
            )}
          >
            {entry.term}
          </h3>
          <span className="italic text-xs sm:text-[13px] font-serif text-[var(--docs-muted-fg)]">
            {entry.pos}
          </span>
          {entry.cefr && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-extrabold uppercase tracking-wider bg-[#1d2a57] text-[#fec400] dark:bg-[#fec400]/20 dark:text-[#fec400] border border-[#1d2a57]/20 dark:border-[#fec400]/35">
              {entry.cefr}
            </span>
          )}
          {entry.register && (
            <span className="px-1.5 py-0.5 rounded text-[10.5px] font-medium italic bg-black/[0.045] dark:bg-white/[0.07] text-[var(--docs-muted-fg)] border border-[var(--docs-border)]">
              {entry.register}
            </span>
          )}
        </div>

        {/* Dual-Accent Pronunciation Strip + Sentence Audio */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleSpeak('uk')}
            aria-pressed={speakingTarget === 'uk'}
            aria-label={`Pronounce ${entry.term} in British English`}
            title="Listen to British English (UK) pronunciation"
            className={cn(
              'inline-flex items-center gap-1.5 min-h-7 px-2 py-1 rounded-lg border text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              speakingTarget === 'uk'
                ? 'border-[#1d2a57] dark:border-[#fec400] bg-[#1d2a57]/10 dark:bg-[#fec400]/15 ring-1 ring-[#1d2a57]/40 dark:ring-[#fec400]/50'
                : 'border-[var(--docs-border)] bg-black/[0.025] dark:bg-white/[0.04] hover:border-[#1d2a57]/60 dark:hover:border-[#fec400]/60'
            )}
          >
            <span className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#1d2a57] dark:text-[#93c5fd]">
              UK
            </span>
            <HiSpeakerWave
              aria-hidden="true"
              className={cn(
                'w-3.5 h-3.5 shrink-0 text-[#1d2a57] dark:text-[#93c5fd]',
                speakingTarget === 'uk' && 'animate-pulse scale-110'
              )}
            />
            <span className="font-mono text-[11px] text-[var(--docs-muted-fg)]">
              {entry.ukIpa}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSpeak('us')}
            aria-pressed={speakingTarget === 'us'}
            aria-label={`Pronounce ${entry.term} in American English`}
            title="Listen to American English (US) pronunciation"
            className={cn(
              'inline-flex items-center gap-1.5 min-h-7 px-2 py-1 rounded-lg border text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              speakingTarget === 'us'
                ? 'border-[#b91c1c] dark:border-[#fca5a5] bg-[#b91c1c]/10 dark:bg-[#fca5a5]/15 ring-1 ring-[#b91c1c]/40 dark:ring-[#fca5a5]/50'
                : 'border-[var(--docs-border)] bg-black/[0.025] dark:bg-white/[0.04] hover:border-[#b91c1c]/60 dark:hover:border-[#fca5a5]/60'
            )}
          >
            <span className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#b91c1c] dark:text-[#fca5a5]">
              US
            </span>
            <HiSpeakerWave
              aria-hidden="true"
              className={cn(
                'w-3.5 h-3.5 shrink-0 text-[#b91c1c] dark:text-[#fca5a5]',
                speakingTarget === 'us' && 'animate-pulse scale-110'
              )}
            />
            <span className="font-mono text-[11px] text-[var(--docs-muted-fg)]">
              {entry.usIpa}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSpeak('sentence')}
            aria-pressed={speakingTarget === 'sentence'}
            aria-label={
              speakingTarget === 'sentence'
                ? 'Stop example sentence playback'
                : 'Play dictionary example sentence'
            }
            title="Listen to dictionary example sentence"
            className={cn(
              'inline-flex items-center gap-1 min-h-7 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              speakingTarget === 'sentence'
                ? 'border-[#fec400] bg-[#fec400]/20 text-[var(--docs-heading-fg)] ring-1 ring-[#fec400]/60'
                : 'border-[var(--docs-border)] bg-black/[0.025] dark:bg-white/[0.04] text-[var(--docs-body-fg)] hover:border-accent/60 hover:text-accent-text'
            )}
          >
            {speakingTarget === 'sentence' ? (
              <HiStop
                aria-hidden="true"
                className="w-3 h-3 text-amber-600 dark:text-[#fec400] animate-pulse"
              />
            ) : (
              <HiPlay aria-hidden="true" className="w-3 h-3 shrink-0" />
            )}
            <span>Sentence</span>
          </button>
        </div>

        {/* Bilingual Cambridge Definitions */}
        <div className="space-y-1">
          <p className="text-[13.5px] sm:text-sm font-medium leading-relaxed text-[var(--docs-heading-fg)]">
            {entry.enDef}
          </p>
          <p className="text-[13.5px] sm:text-sm font-semibold leading-relaxed text-[#0369a1] dark:text-[#38bdf8]">
            {entry.zhDef}
          </p>
        </div>

        {/* Gold-Bordered Dictionary Example & In-Folder Quote */}
        <div className="border-l-[3px] border-[#fec400] bg-[#fec400]/[0.07] dark:bg-[#fec400]/[0.05] rounded-r-xl px-3 py-2.5 space-y-2 mt-auto">
          <div className="space-y-0.5">
            <span className="block text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--docs-muted-fg)]">
              Dictionary Example
            </span>
            <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--docs-body-fg)]">
              {renderHighlightedSentence(entry.example)}
            </p>
          </div>

          <div className="pt-1.5 border-t border-[var(--docs-border)] space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--docs-muted-fg)]">
                In This Folder
              </span>
              {onNavigateModule ? (
                <button
                  type="button"
                  onClick={() => onNavigateModule(moduleSlug)}
                  title={`Open ${entry.sourceModule}`}
                  className="inline-flex items-center gap-1 text-[10.5px] font-mono font-semibold text-accent-text hover:underline truncate max-w-[180px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                >
                  <span className="truncate">{entry.sourceModule}</span>
                  <HiArrowUpRight
                    aria-hidden="true"
                    className="w-2.5 h-2.5 shrink-0"
                  />
                </button>
              ) : (
                <span className="text-[10.5px] font-mono text-[var(--docs-muted-fg)] truncate max-w-[180px]">
                  {entry.sourceModule}
                </span>
              )}
            </div>
            <p className="text-xs leading-relaxed text-[var(--docs-muted-fg)] italic">
              &ldquo;{renderHighlightedSentence(entry.docQuote)}&rdquo;
            </p>
          </div>
        </div>
      </div>

      {/* Optional Popover Footer */}
      {showGlossaryFooter && onViewInGlossary && (
        <div className="px-3.5 py-2 border-t border-[var(--docs-border)] bg-[var(--docs-chrome-bg)]/80 flex items-center justify-between gap-2">
          {canShowSplit ? (
            <button
              type="button"
              onClick={() => onViewInGlossary({ split: true })}
              title="Open Folder Glossary side-by-side in Split View"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] text-[var(--docs-body-fg)] hover:border-accent hover:text-accent-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <HiArrowsPointingOut aria-hidden="true" className="w-3 h-3" />
              <span>Split View</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={() => onViewInGlossary({ split: false })}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#1d2a57] text-white hover:bg-[#25366e] border border-[#fec400]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ml-auto"
          >
            <span>View in Folder Glossary</span>
            <HiArrowRight
              aria-hidden="true"
              className="w-3 h-3 text-[#fec400]"
            />
          </button>
        </div>
      )}
    </div>
  );
}
