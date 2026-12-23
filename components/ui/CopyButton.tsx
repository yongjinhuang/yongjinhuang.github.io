'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { FiCheck, FiCopy } from 'react-icons/fi';
import { cn } from '@/lib/utils';

export interface CopyButtonProps {
  readonly value: string;
  readonly copyLabel?: string;
  readonly copiedLabel?: string;
  readonly className?: string;
}

export function CopyButton({
  value,
  copyLabel = 'Copy to clipboard',
  copiedLabel = 'Copied',
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleCopy = useCallback(() => {
    navigator.clipboard
      .writeText(value)
      .then(() => {
        setCopied(true);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  }, [value]);

  return (
    <span className="inline-flex items-center shrink-0">
      <button
        onClick={handleCopy}
        type="button"
        aria-label={copied ? copiedLabel : copyLabel}
        className={cn(
          'shrink-0 inline-flex items-center justify-center w-11 h-11 -mr-2.5 sm:w-7 sm:h-7 sm:mr-0 rounded-md text-gray-400 dark:text-gray-500 [@media(hover:hover)]:hover:text-accent-text [@media(hover:hover)]:hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
          className
        )}
        title={copied ? copiedLabel : copyLabel}
      >
        {copied ? (
          <FiCheck
            aria-hidden="true"
            className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
          />
        ) : (
          <FiCopy aria-hidden="true" className="w-3.5 h-3.5" />
        )}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? copiedLabel : ''}
      </span>
    </span>
  );
}
