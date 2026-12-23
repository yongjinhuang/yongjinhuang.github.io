'use client';

import { memo, useEffect, useMemo, useCallback, type ReactNode } from 'react';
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
import { buildEntryHighlightRegex } from '@/lib/docs/glossary-utils';
import { useClipboardCopy } from '@/lib/docs/hooks/useClipboardCopy';
import { useGlossaryPronunciation } from '@/lib/docs/hooks/useGlossaryPronunciation';

type SpeakingTarget = 'uk' | 'us' | 'sentence';

export interface CambridgeTermCardProps {
  readonly entry: GlossaryEntry;
  readonly category: string;
  readonly currentModuleStem?: string;
  readonly moduleTitle?: string;
  readonly canShowSplit?: boolean;
  readonly isHighlighted?: boolean;
  readonly showGlossaryFooter?: boolean;
  readonly idAttribute?: string;
  readonly onNavigateModule?: (moduleSlug: string) => void;
  readonly onViewInGlossary?: (options?: { split?: boolean }) => void;
  readonly onCopyTermLink?: (termHash: string) => void;
  readonly onClose?: () => void;
  readonly compact?: boolean;
  readonly embedded?: boolean;
  readonly className?: string;
}

function renderHighlightedSentence(
  sentence: string,
  highlightRegex: RegExp | null
): ReactNode {
  if (!highlightRegex || !sentence) return sentence;
  const parts = sentence.split(highlightRegex);
  if (parts.length <= 1) return sentence;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <strong
        key={idx}
        className="font-bold text-[var(--docs-heading-fg)] underline decoration-[var(--docs-glossary-gold-rule)]/85 decoration-[1.5px] underline-offset-2"
      >
        {part}
      </strong>
    ) : (
      part
    )
  );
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

export const CambridgeTermCard = memo(function CambridgeTermCard({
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
  embedded = false,
  className,
}: CambridgeTermCardProps) {
  const {
    speakingKey: speakingTarget,
    toggleSpeak,
    stopSpeaking,
  } = useGlossaryPronunciation<SpeakingTarget>();
  const { copied: copiedLink, copyText } = useClipboardCopy(1600);

  useEffect(() => {
    stopSpeaking();
  }, [entry.id, stopSpeaking]);

  const highlightRegex = useMemo(
    () => buildEntryHighlightRegex(entry),
    [entry]
  );

  const highlightedExample = useMemo(
    () => renderHighlightedSentence(entry.example, highlightRegex),
    [entry.example, highlightRegex]
  );

  const highlightedQuote = useMemo(
    () => renderHighlightedSentence(entry.docQuote, highlightRegex),
    [entry.docQuote, highlightRegex]
  );

  const handleSpeak = useCallback(
    (target: SpeakingTarget) => {
      if (target === 'sentence') {
        toggleSpeak('sentence', entry.example, 'us', false);
      } else {
        toggleSpeak(target, entry.term, target, true);
      }
    },
    [entry.example, entry.term, toggleSpeak]
  );

  const handleCopyAnchor = useCallback(() => {
    const hash = `term-${entry.id}`;
    onCopyTermLink?.(hash);
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${window.location.pathname}${window.location.search}#${encodeURIComponent(hash)}`;
      void copyText(url);
    }
  }, [entry.id, onCopyTermLink, copyText]);

  const moduleSlug = category
    ? `${category}/${entry.sourceModule}`
    : entry.sourceModule;
  const isSameModule =
    Boolean(currentModuleStem) && currentModuleStem === entry.sourceModule;
  const moduleLabel = formatGlossaryModuleChip(entry.sourceModule, moduleTitle);
  const readableModule = moduleTitle || moduleLabel;

  return (
    <div
      id={idAttribute}
      className={cn(
        'group/card bg-[var(--docs-elevated-bg)] text-[var(--docs-heading-fg)] font-sans flex flex-col',
        embedded
          ? ''
          : cn(
              'rounded-xl border overflow-hidden transition-[border-color,box-shadow] duration-200 scroll-mt-24',
              isHighlighted
                ? 'border-[var(--docs-glossary-gold-rule)] ring-2 ring-[var(--docs-glossary-gold-rule)]/45 shadow-lg'
                : 'border-[var(--docs-border)] shadow-2xs'
            ),
        className
      )}
    >
      {/* Calm Paper Card Header */}
      <div className="bg-[var(--docs-chrome-bg)]/70 border-b border-[var(--docs-border)] px-3.5 py-2 flex items-center justify-between gap-2">
        <span
          className="px-2 py-0.5 rounded-md border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] text-[var(--docs-body-fg)] text-xs font-medium truncate"
          title={entry.domain}
        >
          {entry.domain}
        </span>

        <div className="flex items-center gap-1 min-w-0 shrink-0">
          {onNavigateModule && !isSameModule ? (
            <button
              type="button"
              onClick={() => onNavigateModule(moduleSlug)}
              title={`Open source chapter: ${readableModule}`}
              className="inline-flex items-center gap-1 min-h-10 sm:min-h-7 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-md border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] hover:border-accent/60 hover:text-accent-text text-[var(--docs-muted-fg)] text-xs font-medium max-w-[185px] transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span className="truncate">{readableModule}</span>
              <HiArrowUpRight aria-hidden="true" className="w-3 h-3 shrink-0" />
            </button>
          ) : (
            <span
              title={readableModule}
              className="inline-flex items-center px-2 py-0.5 rounded-md border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)]/60 text-[var(--docs-muted-fg)] text-xs max-w-[185px] truncate"
            >
              {isSameModule ? `This file · ${readableModule}` : readableModule}
            </span>
          )}

          {idAttribute && (
            <button
              type="button"
              onClick={handleCopyAnchor}
              aria-label={copiedLink ? 'Copied term link' : 'Copy link to term'}
              title="Copy direct link to this expression"
              className="w-10 h-10 sm:w-7 sm:h-7 inline-flex items-center justify-center rounded-md text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[background-color,color,transform] active:scale-[0.985]"
            >
              {copiedLink ? (
                <HiCheck
                  aria-hidden="true"
                  className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-700 dark:text-emerald-400"
                />
              ) : (
                <HiLink
                  aria-hidden="true"
                  className="w-4 h-4 sm:w-3.5 sm:h-3.5"
                />
              )}
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dictionary card"
              title="Close (Esc)"
              className="w-10 h-10 sm:w-7 sm:h-7 inline-flex items-center justify-center rounded-md text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[background-color,color,transform] active:scale-[0.985]"
            >
              <HiXMark
                aria-hidden="true"
                className="w-4 h-4 sm:w-3.5 sm:h-3.5"
              />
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
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
          <h3
            className={cn(
              'font-extrabold tracking-tight text-[var(--docs-heading-fg)] leading-snug text-balance',
              compact ? 'text-[1.08rem]' : 'text-lg sm:text-[1.2rem]'
            )}
          >
            {entry.term}
          </h3>
          <span className="italic text-xs sm:text-[13px] font-serif text-[var(--docs-muted-fg)]">
            {entry.pos}
          </span>
          {entry.cefr && (
            <span className="px-2 py-0.5 rounded-md text-xs font-mono font-semibold uppercase tracking-wide tabular-nums border border-[var(--docs-border)] bg-[var(--docs-chrome-bg)] text-[var(--docs-heading-fg)]">
              {entry.cefr}
            </span>
          )}
          {entry.register && (
            <span className="px-2 py-0.5 rounded-md text-xs font-medium italic bg-[var(--docs-chrome-bg)]/70 text-[var(--docs-muted-fg)] border border-[var(--docs-border)]">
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
              'inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-2.5 py-1.5 sm:py-1 rounded-lg border text-xs transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              speakingTarget === 'uk'
                ? 'border-[var(--docs-glossary-uk-fg)] bg-[var(--docs-glossary-uk-fg)]/10 ring-1 ring-[var(--docs-glossary-uk-fg)]/35'
                : 'border-[var(--docs-border)] bg-[var(--docs-chrome-bg)]/60 hover:border-[var(--docs-glossary-uk-fg)]/60'
            )}
          >
            <span className="font-bold text-xs uppercase tracking-wide text-[var(--docs-glossary-uk-fg)]">
              UK
            </span>
            <HiSpeakerWave
              aria-hidden="true"
              className={cn(
                'w-3.5 h-3.5 shrink-0 text-[var(--docs-glossary-uk-fg)]',
                speakingTarget === 'uk' && 'animate-pulse'
              )}
            />
            <span className="font-mono text-xs text-[var(--docs-muted-fg)]">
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
              'inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-2.5 py-1.5 sm:py-1 rounded-lg border text-xs transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              speakingTarget === 'us'
                ? 'border-[var(--docs-glossary-us-fg)] bg-[var(--docs-glossary-us-fg)]/10 ring-1 ring-[var(--docs-glossary-us-fg)]/35'
                : 'border-[var(--docs-border)] bg-[var(--docs-chrome-bg)]/60 hover:border-[var(--docs-glossary-us-fg)]/60'
            )}
          >
            <span className="font-bold text-xs uppercase tracking-wide text-[var(--docs-glossary-us-fg)]">
              US
            </span>
            <HiSpeakerWave
              aria-hidden="true"
              className={cn(
                'w-3.5 h-3.5 shrink-0 text-[var(--docs-glossary-us-fg)]',
                speakingTarget === 'us' && 'animate-pulse'
              )}
            />
            <span className="font-mono text-xs text-[var(--docs-muted-fg)]">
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
              'inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-2.5 py-1.5 sm:py-1 rounded-lg border text-xs font-semibold transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              speakingTarget === 'sentence'
                ? 'border-[var(--docs-glossary-gold-rule)] bg-[var(--docs-glossary-gold-rule)]/12 text-[var(--docs-heading-fg)] ring-1 ring-[var(--docs-glossary-gold-rule)]/35'
                : 'border-[var(--docs-border)] bg-[var(--docs-chrome-bg)]/60 text-[var(--docs-body-fg)] hover:border-accent/60 hover:text-accent-text'
            )}
          >
            {speakingTarget === 'sentence' ? (
              <HiStop
                aria-hidden="true"
                className="w-3.5 h-3.5 text-[var(--docs-glossary-gold-rule)] animate-pulse"
              />
            ) : (
              <HiPlay aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>Sentence</span>
          </button>
        </div>

        {/* Bilingual Cambridge Definitions */}
        <div className="space-y-1">
          <p className="text-sm font-medium leading-relaxed text-[var(--docs-heading-fg)] text-pretty">
            {entry.enDef}
          </p>
          <p className="text-sm font-semibold leading-relaxed text-[var(--docs-glossary-zh-fg)] text-pretty">
            {entry.zhDef}
          </p>
        </div>

        {/* Divider-Separated Example & In-Folder Quote */}
        <div className="pt-2.5 border-t border-[var(--docs-border)] space-y-2.5 mt-auto">
          <p className="border-l-2 border-[var(--docs-glossary-gold-rule)] pl-3 text-[13px] leading-relaxed text-[var(--docs-body-fg)] text-pretty">
            {highlightedExample}
          </p>

          <div className="pt-2 border-t border-[var(--docs-border)]/70 space-y-1">
            <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--docs-muted-fg)] italic text-pretty">
              &ldquo;{highlightedQuote}&rdquo;
            </p>
            <div className="flex items-center justify-end">
              {onNavigateModule ? (
                <button
                  type="button"
                  onClick={() => onNavigateModule(moduleSlug)}
                  title={`Open ${readableModule}`}
                  className="inline-flex items-center gap-1 min-h-10 sm:min-h-0 px-1.5 sm:px-1 -mx-1.5 sm:-mx-1 text-xs font-medium text-accent-text hover:underline truncate max-w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded transition-colors"
                >
                  <span className="truncate">{readableModule}</span>
                  <HiArrowUpRight
                    aria-hidden="true"
                    className="w-3 h-3 shrink-0"
                  />
                </button>
              ) : (
                <span className="text-xs text-[var(--docs-muted-fg)] truncate max-w-full">
                  {readableModule}
                </span>
              )}
            </div>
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
              className="inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-2.5 py-1 rounded-lg text-xs font-semibold border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] text-[var(--docs-body-fg)] hover:border-accent hover:text-accent-text transition-[background-color,border-color,color,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <HiArrowsPointingOut aria-hidden="true" className="w-3.5 h-3.5" />
              <span>Split View</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={() => onViewInGlossary({ split: false })}
            className="inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-3 py-1 rounded-lg text-xs font-semibold bg-accent text-accent-foreground hover:opacity-90 transition-[opacity,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 ml-auto"
          >
            <span>View in Folder Glossary</span>
            <HiArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
});
