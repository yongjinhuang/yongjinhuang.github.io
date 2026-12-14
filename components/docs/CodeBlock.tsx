'use client';

import dynamic from 'next/dynamic';
import {
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';
import {
  HiClipboardDocument,
  HiCheck,
  HiBars3BottomLeft,
  HiHashtag,
  HiChevronDown,
  HiChevronUp,
  HiEye,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import { useCodeBlockPrefs } from './CodeBlockPrefsContext';

const LazyHtmlSandboxPreview = dynamic(
  () => import('./HtmlSandboxPreview').then((m) => m.HtmlSandboxPreview),
  { ssr: false }
);

const COLLAPSE_LINE_THRESHOLD = 42;

interface CodeBlockProps {
  readonly language: string;
  readonly rawCode: string;
  readonly defaultWrap?: boolean;
  readonly defaultLineNumbers?: boolean;
  readonly children: ReactNode;
}

export function CodeBlock({
  language,
  rawCode,
  defaultWrap,
  defaultLineNumbers,
  children,
}: CodeBlockProps) {
  const { codeWrap, codeLineNumbers } = useCodeBlockPrefs();
  const effectiveDefaultWrap = defaultWrap ?? codeWrap;
  const effectiveDefaultLineNumbers = defaultLineNumbers ?? codeLineNumbers;

  const [copied, setCopied] = useState(false);
  const [wrapped, setWrapped] = useState(effectiveDefaultWrap);
  const [showLineNumbers, setShowLineNumbers] = useState(
    effectiveDefaultLineNumbers
  );
  const [showHtmlPreview, setShowHtmlPreview] = useState(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const trimmedCode = useMemo(() => rawCode.replace(/\n$/, ''), [rawCode]);
  const canPreviewHtml = useMemo(
    () =>
      language.toLowerCase() === 'html' && /<[a-z!][\s\S]*>/i.test(trimmedCode),
    [language, trimmedCode]
  );
  const lineCount = useMemo(
    () => (trimmedCode ? trimmedCode.split('\n').length : 1),
    [trimmedCode]
  );
  const isCollapsible = lineCount > COLLAPSE_LINE_THRESHOLD;
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setWrapped(effectiveDefaultWrap);
  }, [effectiveDefaultWrap]);

  useEffect(() => {
    setShowLineNumbers(effectiveDefaultLineNumbers);
  }, [effectiveDefaultLineNumbers]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current !== null) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(trimmedCode);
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
  }, [trimmedCode]);

  const isPlainDiagram = !language || language === 'text' || language === 'txt';
  const effectiveLineNumbers = showLineNumbers && !wrapped && lineCount > 1;

  if (canPreviewHtml && showHtmlPreview) {
    return (
      <LazyHtmlSandboxPreview
        html={trimmedCode}
        title="HTML Snippet Preview"
        defaultTab="preview"
      />
    );
  }

  return (
    <div
      className="my-5 rounded-xl border overflow-hidden shadow-2xs"
      style={{
        backgroundColor: 'var(--code-bg, #0d1117)',
        color: 'var(--code-fg, #e6edf3)',
        borderColor: 'var(--code-border, rgba(148, 163, 184, 0.18))',
      }}
    >
      <div
        data-docs-ui="true"
        className="flex items-center justify-between px-3.5 py-1.5 border-b text-xs"
        style={{
          backgroundColor: 'var(--code-header-bg, rgba(127, 127, 127, 0.08))',
          borderColor: 'var(--code-border, rgba(148, 163, 184, 0.16))',
          color: 'var(--code-gutter-fg, #7d8590)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono uppercase tracking-wider text-[11px] font-semibold">
            {language || 'text'}
          </span>
          {lineCount >= 6 && (
            <span className="text-[10.5px] font-mono tabular-nums opacity-75">
              {lineCount} lines
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {canPreviewHtml && (
            <button
              type="button"
              onClick={() => setShowHtmlPreview(true)}
              aria-label="Render HTML snippet in live sandbox preview"
              title="Run interactive HTML preview"
              className="inline-flex items-center gap-1 px-2 py-1 sm:py-0.5 rounded text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <HiEye aria-hidden="true" className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
          )}
          {lineCount > 1 && !wrapped && (
            <button
              type="button"
              onClick={() => setShowLineNumbers((prev) => !prev)}
              aria-pressed={showLineNumbers}
              aria-label={
                showLineNumbers ? 'Hide line numbers' : 'Show line numbers'
              }
              title={
                showLineNumbers ? 'Line numbers: ON' : 'Toggle line numbers'
              }
              className={cn(
                'inline-flex items-center gap-1 px-1.5 py-1 sm:py-0.5 rounded text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
                showLineNumbers
                  ? 'bg-accent/20 text-accent'
                  : 'hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--code-fg)]'
              )}
            >
              <HiHashtag aria-hidden="true" className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setWrapped((prev) => !prev)}
            aria-pressed={wrapped}
            aria-label={wrapped ? 'Disable line wrap' : 'Enable line wrap'}
            title={wrapped ? 'Disable line wrap' : 'Wrap long lines'}
            className={cn(
              'inline-flex items-center gap-1 px-2 py-1 sm:py-0.5 rounded text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors',
              wrapped
                ? 'bg-accent/20 text-accent'
                : 'hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--code-fg)]'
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
            className="inline-flex items-center gap-1 px-2 py-1 sm:py-0.5 rounded text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--code-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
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

      <div
        className={cn(
          'relative',
          isCollapsible && !expanded && 'max-h-[26rem] overflow-hidden'
        )}
      >
        <div
          className={cn(
            'flex font-mono text-[13px] leading-[1.68] scrollbar-thin',
            wrapped ? 'overflow-x-hidden' : 'overflow-x-auto'
          )}
        >
          {effectiveLineNumbers && (
            <div
              aria-hidden="true"
              data-docs-ui="true"
              className="select-none shrink-0 py-4 pl-3.5 pr-2.5 text-right tabular-nums border-r opacity-70"
              style={{
                color: 'var(--code-gutter-fg, #7d8590)',
                borderColor: 'var(--code-border, rgba(148, 163, 184, 0.14))',
              }}
            >
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i + 1}>{i + 1}</div>
              ))}
            </div>
          )}
          <pre
            className={cn(
              'flex-1 min-w-0 font-mono p-4 [&>code]:bg-transparent [&>code.hljs]:p-0',
              isPlainDiagram && '[font-variant-ligatures:none]',
              wrapped
                ? 'whitespace-pre-wrap break-words [&>code.hljs]:whitespace-pre-wrap [&>code.hljs]:break-words'
                : ''
            )}
          >
            {children}
          </pre>
        </div>

        {isCollapsible && !expanded && (
          <div
            data-docs-ui="true"
            className="absolute inset-x-0 bottom-0 h-20 flex items-end justify-center pb-2.5"
            style={{
              background:
                'linear-gradient(to top, var(--code-bg, #0d1117) 25%, transparent)',
            }}
          >
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border shadow-md backdrop-blur-xs transition-colors hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              style={{
                backgroundColor: 'var(--code-header-bg, #161b22)',
                borderColor: 'var(--code-border, rgba(240, 246, 252, 0.2))',
                color: 'var(--code-fg, #e6edf3)',
              }}
            >
              <HiChevronDown aria-hidden="true" className="w-3.5 h-3.5" />
              Expand all {lineCount} lines
            </button>
          </div>
        )}
      </div>

      {isCollapsible && expanded && (
        <div
          data-docs-ui="true"
          className="border-t px-3 py-1.5 flex justify-center"
          style={{
            backgroundColor: 'var(--code-header-bg, rgba(127, 127, 127, 0.08))',
            borderColor: 'var(--code-border, rgba(148, 163, 184, 0.16))',
          }}
        >
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="inline-flex items-center gap-1 text-[11px] font-medium hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-2 py-0.5 transition-colors"
            style={{ color: 'var(--code-gutter-fg, #7d8590)' }}
          >
            <HiChevronUp aria-hidden="true" className="w-3.5 h-3.5" />
            Collapse code block
          </button>
        </div>
      )}
    </div>
  );
}
