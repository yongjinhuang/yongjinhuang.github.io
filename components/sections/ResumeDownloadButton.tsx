'use client';

import { useEffect, useRef, useState } from 'react';
import { FiDownload, FiLoader } from 'react-icons/fi';
import type { Locale } from '@/app/i18n/settings';
import { useColorScheme } from '@/components/theme';
import { exportResumePdf } from '@/lib/pdf';
import { cn } from '@/lib/utils';

export interface ResumeDownloadButtonProps {
  readonly label: string;
  readonly locale: Locale;
  readonly iconOnly?: boolean;
  readonly hideNativeTitle?: boolean;
  readonly className?: string;
}

export function ResumeDownloadButton({
  label,
  locale,
  iconOnly = false,
  hideNativeTitle = false,
  className,
}: ResumeDownloadButtonProps) {
  const { scheme } = useColorScheme();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const handleClick = async () => {
    if (isGenerating) return;
    setError(null);
    if (clearTimerRef.current) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }

    setIsGenerating(true);
    try {
      await exportResumePdf(locale, scheme);
    } catch {
      setError(
        locale === 'zh'
          ? '简历生成失败，请稍后重试。'
          : 'Failed to generate resume PDF. Please try again.'
      );
      clearTimerRef.current = setTimeout(() => {
        setError(null);
        clearTimerRef.current = null;
      }, 4000);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        disabled={isGenerating}
        aria-busy={isGenerating}
        aria-label={iconOnly ? label : undefined}
        title={iconOnly && !hideNativeTitle ? label : undefined}
        onClick={handleClick}
        className={cn(
          iconOnly
            ? 'w-11 h-11 sm:w-9 sm:h-9 rounded-lg bg-[var(--bg-card)] border border-[var(--card-border)] flex items-center justify-center text-gray-700 dark:text-gray-200 [@media(hover:hover)]:hover:border-accent/50 [@media(hover:hover)]:hover:text-accent-text active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-[transform,border-color,color,background-color] duration-200 disabled:opacity-60 disabled:cursor-wait'
            : 'brutal-btn rounded-lg min-h-11 sm:min-h-0 px-4 py-2 text-xs sm:text-sm bg-[var(--bg-card)] text-gray-900 dark:text-white [@media(hover:hover)]:hover:text-accent-text inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60 disabled:cursor-wait',
          className
        )}
      >
        {isGenerating ? (
          <FiLoader
            aria-hidden="true"
            className="w-3.5 h-3.5 shrink-0 animate-spin motion-reduce:animate-none"
          />
        ) : (
          <FiDownload aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
        )}
        {!iconOnly && (
          <span>
            {isGenerating
              ? locale === 'zh'
                ? '正在生成…'
                : 'Generating…'
              : label}
          </span>
        )}
      </button>

      {error && (
        <span
          role="alert"
          className="absolute left-0 top-full mt-1.5 z-[60] w-max max-w-[min(14rem,calc(100vw-4.5rem))] whitespace-normal rounded-md border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/95 px-2.5 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 shadow-md"
        >
          {error}
        </span>
      )}
    </div>
  );
}
