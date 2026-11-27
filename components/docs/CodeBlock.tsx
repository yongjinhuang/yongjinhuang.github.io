'use client';

import {
  useState,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';
import {
  HiClipboardDocument,
  HiCheck,
  HiBars3BottomLeft,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';

interface CodeBlockProps {
  readonly language: string;
  readonly rawCode: string;
  readonly defaultWrap?: boolean;
  readonly children: ReactNode;
}

export function CodeBlock({
  language,
  rawCode,
  defaultWrap = false,
  children,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [wrapped, setWrapped] = useState(defaultWrap);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setWrapped(defaultWrap);
  }, [defaultWrap]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current !== null) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(rawCode.replace(/\n$/, ''));
      setCopied(true);
      if (copyTimeoutRef.current !== null) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => {
        setCopied(false);
        copyTimeoutRef.current = null;
      }, 1800);
    } catch {
      // Fallback if clipboard API fails
    }
  }, [rawCode]);

  return (
    <div className="my-5 rounded-lg border border-gray-200 dark:border-white/10 overflow-hidden bg-gray-50/80 dark:bg-black/20">
      <div
        data-docs-ui="true"
        className="flex items-center justify-between px-3.5 py-1.5 bg-gray-100/90 dark:bg-white/5 border-b border-gray-200 dark:border-white/10 text-xs text-gray-500 dark:text-gray-400"
      >
        <span className="font-mono uppercase tracking-wider text-[11px] font-semibold">
          {language || 'text'}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setWrapped((prev) => !prev)}
            aria-pressed={wrapped}
            aria-label={wrapped ? 'Disable line wrap' : 'Enable line wrap'}
            title={wrapped ? 'Disable line wrap' : 'Wrap long lines'}
            className={cn(
              'inline-flex items-center gap-1 px-2 py-1 sm:py-0.5 rounded text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
              wrapped
                ? 'bg-accent/15 text-accent'
                : 'hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent'
            )}
          >
            <HiBars3BottomLeft aria-hidden="true" className="w-3.5 h-3.5" />
            <span>Wrap</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={
              copied ? 'Copied code to clipboard' : 'Copy code to clipboard'
            }
            className="inline-flex items-center gap-1 px-2 py-1 sm:py-0.5 rounded text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
            title="Copy code"
          >
            {copied ? (
              <>
                <HiCheck
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-emerald-500"
                />
                <span
                  role="status"
                  aria-live="polite"
                  className="text-emerald-500"
                >
                  Copied
                </span>
              </>
            ) : (
              <>
                <HiClipboardDocument
                  aria-hidden="true"
                  className="w-3.5 h-3.5"
                />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
      <pre
        className={cn(
          'font-mono p-4 text-[13px] leading-[1.65] [&>code]:bg-transparent [&>code.hljs]:p-0 scrollbar-thin',
          wrapped
            ? 'whitespace-pre-wrap break-words overflow-x-hidden [&>code.hljs]:whitespace-pre-wrap [&>code.hljs]:break-words'
            : 'overflow-x-auto'
        )}
      >
        {children}
      </pre>
    </div>
  );
}
