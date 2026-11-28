'use client';

import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useId,
} from 'react';
import {
  HiEye,
  HiCodeBracket,
  HiArrowsPointingOut,
  HiXMark,
  HiArrowPath,
  HiClipboardDocument,
  HiCheck,
  HiMoon,
  HiArrowTopRightOnSquare,
  HiClock,
  HiChevronLeft,
  HiChevronRight,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import { useTheme, useColorScheme } from '@/components/theme';
import { SCHEME_DISPLAY_COLORS, SCHEME_DARK_COLORS } from '@/lib/color-schemes';
import type { InterviewFileMeta } from '@/types';
import * as md from '@/lib/docs';

interface SandboxThemeSnapshot {
  readonly isDark: boolean;
  readonly accent: string;
  readonly bg: string;
  readonly fg: string;
  readonly heading: string;
  readonly muted: string;
  readonly border: string;
}

function buildSandboxedSrcDoc(
  rawHtml: string,
  frameId: string,
  initialTheme: SandboxThemeSnapshot,
  isFullDocumentMode: boolean
): string {
  const isCompleteDoc =
    /^\s*<!doctype\s+html/i.test(rawHtml) || /<html[\s>]/i.test(rawHtml);
  const safeFrameId = JSON.stringify(frameId);

  const bridgeBlock = `
<style id="docs-host-vars">
  :root {
    --docs-accent: ${initialTheme.accent};
    --docs-bg: ${initialTheme.bg};
    --docs-fg: ${initialTheme.fg};
    --docs-heading: ${initialTheme.heading};
    --docs-muted: ${initialTheme.muted};
    --docs-border: ${initialTheme.border};
  }
</style>
<script>
(function() {
  var FRAME_ID = ${safeFrameId};
  function applyHostTheme(t) {
    if (!t) return;
    var root = document.documentElement;
    root.dataset.theme = t.isDark ? 'dark' : 'light';
    root.classList.toggle('dark', Boolean(t.isDark));
    var s = root.style;
    if (t.accent) s.setProperty('--docs-accent', t.accent);
    if (t.bg) s.setProperty('--docs-bg', t.bg);
    if (t.fg) s.setProperty('--docs-fg', t.fg);
    if (t.heading) s.setProperty('--docs-heading', t.heading);
    if (t.muted) s.setProperty('--docs-muted', t.muted);
    if (t.border) s.setProperty('--docs-border', t.border);
  }
  applyHostTheme(${JSON.stringify(initialTheme)});

  var raf = 0;
  function reportHeight() {
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function() {
      raf = 0;
      var body = document.body;
      var docEl = document.documentElement;
      if (!body || !docEl) return;
      var h = Math.max(
        body.scrollHeight,
        body.offsetHeight,
        docEl.offsetHeight
      );
      parent.postMessage({ type: 'docs-sandbox-resize', frameId: FRAME_ID, height: h }, '*');
    });
  }

  window.addEventListener('message', function(e) {
    var d = e.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'docs-host-theme') {
      applyHostTheme(d.theme);
      reportHeight();
    } else if (d.type === 'docs-scroll-hash' && typeof d.hash === 'string') {
      var target = document.getElementById(d.hash);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  window.addEventListener('DOMContentLoaded', function() {
    reportHeight();
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      new ResizeObserver(reportHeight).observe(document.body);
    }
    document.addEventListener('click', function(e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!href || href.startsWith('#')) {
        setTimeout(reportHeight, 60);
        return;
      }
      if (/\\.(md|html?)(#.*)?$/i.test(href) && !/^https?:\\/\\//i.test(href)) {
        e.preventDefault();
        parent.postMessage({
          type: 'docs-sandbox-nav',
          frameId: FRAME_ID,
          href: href,
          split: Boolean(e.metaKey || e.ctrlKey)
        }, '*');
      }
    });
    setTimeout(reportHeight, 120);
    setTimeout(reportHeight, 500);
  });
  window.addEventListener('load', reportHeight);
})();
</script>`;

  if (isCompleteDoc) {
    if (/<\/head>/i.test(rawHtml)) {
      return rawHtml.replace(/<\/head>/i, `${bridgeBlock}\n</head>`);
    }
    return `${bridgeBlock}\n${rawHtml}`;
  }

  // Fragment wrapper with adaptive studio tokens & clean typography
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: ${isFullDocumentMode ? 'var(--docs-bg)' : 'transparent'};
      color: var(--docs-fg);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans SC', sans-serif;
      font-size: 14.5px;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    body {
      padding: ${isFullDocumentMode ? '28px 24px 48px' : '18px 20px'};
    }
    h1, h2, h3, h4 {
      color: var(--docs-heading);
      margin-top: 0;
      line-height: 1.28;
    }
    a { color: var(--docs-accent); }
    button, input, select, textarea { font: inherit; }
  </style>
  ${bridgeBlock}
</head>
<body>
${rawHtml}
</body>
</html>`;
}

export interface HtmlSandboxPreviewProps {
  readonly html: string;
  readonly title?: string;
  readonly defaultTab?: 'preview' | 'code';
  readonly fullDocument?: boolean;
  readonly publicPath?: string;
  readonly onNavigateRelativeHref?: (href: string, split: boolean) => void;
}

export function HtmlSandboxPreview({
  html,
  title,
  defaultTab = 'preview',
  fullDocument = false,
  publicPath,
  onNavigateRelativeHref,
}: HtmlSandboxPreviewProps) {
  const rawId = useId();
  const frameId = useMemo(
    () => `docs-html-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`,
    [rawId]
  );

  const { resolvedTheme } = useTheme();
  const { scheme } = useColorScheme();
  const isDark = resolvedTheme !== 'light';

  const [activeTab, setActiveTab] = useState<'preview' | 'code'>(defaultTab);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [measuredHeight, setMeasuredHeight] = useState<number>(
    fullDocument ? 680 : 220
  );
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [smartDarkInvert, setSmartDarkInvert] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const modalIframeRef = useRef<HTMLIFrameElement>(null);

  // Check if a standalone HTML file lacks dark-mode CSS so we can offer optional Smart Dark filter
  const isLightOnlyCompleteDoc = useMemo(() => {
    const isComplete =
      /^\s*<!doctype\s+html/i.test(html) || /<html[\s>]/i.test(html);
    if (!isComplete) return false;
    const mentionsDark =
      /prefers-color-scheme:\s*dark|\[data-theme=['"]dark['"]\]|\.dark\s*\{/i.test(
        html
      );
    return !mentionsDark;
  }, [html]);

  const themeSnapshot = useMemo<SandboxThemeSnapshot>(() => {
    const accent = isDark
      ? (SCHEME_DARK_COLORS[scheme] ?? '#fbbf24')
      : (SCHEME_DISPLAY_COLORS[scheme] ?? '#d97706');
    return isDark
      ? {
          isDark: true,
          accent,
          bg: '#11131a',
          fg: '#d7dbe6',
          heading: '#f3f4f8',
          muted: '#949db0',
          border: 'rgba(255, 255, 255, 0.1)',
        }
      : {
          isDark: false,
          accent,
          bg: '#ffffff',
          fg: '#27303f',
          heading: '#111827',
          muted: '#5b6475',
          border: 'rgba(15, 23, 42, 0.11)',
        };
  }, [isDark, scheme]);

  // Freeze seed theme per reloadNonce so toggling theme uses postMessage instead of resetting iframe DOM state!
  const [seedTheme, setSeedTheme] =
    useState<SandboxThemeSnapshot>(themeSnapshot);
  const srcDoc = useMemo(
    () => buildSandboxedSrcDoc(html, frameId, seedTheme, fullDocument),
    [html, frameId, seedTheme, fullDocument]
  );

  // Push live theme updates to running iframe(s) via postMessage
  useEffect(() => {
    const msg = { type: 'docs-host-theme', theme: themeSnapshot };
    iframeRef.current?.contentWindow?.postMessage(msg, '*');
    modalIframeRef.current?.contentWindow?.postMessage(msg, '*');
  }, [themeSnapshot]);

  // Listen for auto-resize & internal link navigation messages from this sandbox frame
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      const data = e.data as Record<string, unknown> | null;
      if (!data || data.frameId !== frameId) return;

      const fromInline =
        iframeRef.current && e.source === iframeRef.current.contentWindow;
      const fromModal =
        modalIframeRef.current &&
        e.source === modalIframeRef.current.contentWindow;
      if (!fromInline && !fromModal) return;

      if (
        data.type === 'docs-sandbox-resize' &&
        typeof data.height === 'number' &&
        Number.isFinite(data.height)
      ) {
        const clamped = fullDocument
          ? Math.max(480, Math.min(18000, Math.ceil(data.height) + 8))
          : Math.max(96, Math.min(820, Math.ceil(data.height) + 4));
        setMeasuredHeight(clamped);
      } else if (
        data.type === 'docs-sandbox-nav' &&
        typeof data.href === 'string'
      ) {
        setFullscreen(false);
        onNavigateRelativeHref?.(data.href, Boolean(data.split));
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [frameId, fullDocument, onNavigateRelativeHref]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(html.replace(/\n$/, ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard error
    }
  }, [html]);

  const renderHeader = (inModal: boolean) => (
    <div
      data-docs-ui="true"
      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-1.5 border-b border-[var(--docs-border)] bg-[var(--docs-chrome-bg)] text-xs font-sans text-[var(--docs-muted-fg)]"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-accent/12 text-accent-text font-mono text-[10.5px] font-semibold uppercase tracking-wider shrink-0">
          {fullDocument ? 'HTML Page' : 'Live HTML'}
        </span>
        {title && (
          <span className="font-semibold text-[var(--docs-heading-fg)] truncate">
            {title}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {/* Segmented Preview / Code Switcher */}
        <div className="inline-flex items-center p-0.5 rounded-lg bg-black/[0.045] dark:bg-white/[0.06] border border-[var(--docs-border)]">
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            aria-pressed={activeTab === 'preview'}
            className={cn(
              'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors',
              activeTab === 'preview'
                ? 'bg-[var(--docs-canvas-bg)] text-accent-text shadow-2xs'
                : 'text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)]'
            )}
          >
            <HiEye aria-hidden="true" className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            aria-pressed={activeTab === 'code'}
            className={cn(
              'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors',
              activeTab === 'code'
                ? 'bg-[var(--docs-canvas-bg)] text-accent-text shadow-2xs'
                : 'text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)]'
            )}
          >
            <HiCodeBracket aria-hidden="true" className="w-3.5 h-3.5" />
            <span>Code</span>
          </button>
        </div>

        {activeTab === 'preview' && isDark && isLightOnlyCompleteDoc && (
          <button
            type="button"
            aria-pressed={smartDarkInvert}
            onClick={() => setSmartDarkInvert((p) => !p)}
            title="Adapt light-themed HTML page to Dark Mode"
            className={cn(
              'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors',
              smartDarkInvert
                ? 'bg-accent/15 text-accent-text font-semibold'
                : 'hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--docs-heading-fg)]'
            )}
          >
            <HiMoon aria-hidden="true" className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dark Adapt</span>
          </button>
        )}

        {activeTab === 'preview' ? (
          <button
            type="button"
            onClick={() => {
              setSeedTheme(themeSnapshot);
              setReloadNonce((n) => n + 1);
            }}
            aria-label="Reset interactive preview"
            title="Reset preview state"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text transition-colors"
          >
            <HiArrowPath aria-hidden="true" className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text transition-colors"
            title="Copy HTML source"
          >
            {copied ? (
              <>
                <HiCheck
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-emerald-500"
                />
                <span className="text-emerald-500">Copied</span>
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
        )}

        {publicPath && (
          <a
            href={publicPath}
            target="_blank"
            rel="noopener noreferrer"
            title="Open standalone HTML in new tab"
            aria-label="Open standalone HTML in new tab"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text transition-colors"
          >
            <HiArrowTopRightOnSquare
              aria-hidden="true"
              className="w-3.5 h-3.5"
            />
          </a>
        )}

        <button
          type="button"
          onClick={() => setFullscreen((p) => !p)}
          aria-label={inModal ? 'Close fullscreen' : 'Expand fullscreen'}
          title={inModal ? 'Close fullscreen (Esc)' : 'Expand fullscreen'}
          className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text transition-colors"
        >
          {inModal ? (
            <HiXMark aria-hidden="true" className="w-4 h-4" />
          ) : (
            <HiArrowsPointingOut aria-hidden="true" className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );

  const iframeFilterClass =
    isDark && smartDarkInvert
      ? 'invert-[0.91] hue-rotate-180 contrast-[0.96]'
      : '';

  return (
    <>
      <div
        className={cn(
          'rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] overflow-hidden shadow-2xs font-sans',
          fullDocument ? 'my-0' : 'my-5'
        )}
      >
        {renderHeader(false)}

        {activeTab === 'preview' ? (
          <iframe
            key={`inline-${reloadNonce}`}
            ref={iframeRef}
            title={title || 'Interactive HTML preview'}
            sandbox="allow-scripts"
            srcDoc={srcDoc}
            style={{ height: `${measuredHeight}px` }}
            className={cn(
              'w-full border-0 block transition-[height] duration-150 bg-transparent',
              iframeFilterClass
            )}
          />
        ) : (
          <pre className="p-4 max-h-[34rem] overflow-auto font-mono text-[12.5px] leading-[1.65] bg-[#0d1117] text-[#e6edf3] scrollbar-thin">
            <code>{html}</code>
          </pre>
        )}
      </div>

      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Expanded HTML preview'}
          onClick={() => setFullscreen(false)}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex flex-col p-2.5 sm:p-5 overscroll-contain font-sans"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 flex flex-col rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-canvas-bg)] overflow-hidden shadow-2xl"
          >
            {renderHeader(true)}
            {activeTab === 'preview' ? (
              <iframe
                key={`modal-${reloadNonce}`}
                ref={modalIframeRef}
                title={title || 'Expanded interactive HTML preview'}
                sandbox="allow-scripts"
                srcDoc={srcDoc}
                className={cn(
                  'flex-1 w-full border-0 block bg-transparent',
                  iframeFilterClass
                )}
              />
            ) : (
              <pre className="flex-1 p-5 overflow-auto font-mono text-[13px] leading-[1.68] bg-[#0d1117] text-[#e6edf3] scrollbar-thin">
                <code>{html}</code>
              </pre>
            )}
          </div>
        </div>
      )}
    </>
  );
}

interface HtmlVaultDocumentProps {
  readonly file: InterviewFileMeta;
  readonly content?: string;
  readonly isLoading?: boolean;
  readonly loadError?: string | null;
  readonly onRetryLoad?: () => void;
  readonly vaultName: string;
  readonly vaultLabel?: string;
  readonly categoryLabel?: string;
  readonly categoryLabelMap?: ReadonlyMap<string, string>;
  readonly knownVaults?: readonly string[];
  readonly prevFile?: InterviewFileMeta | null;
  readonly nextFile?: InterviewFileMeta | null;
  readonly audioOpen?: boolean;
  readonly compactHeader?: boolean;
  readonly onFileSelect?: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
}

export function HtmlVaultDocument({
  file,
  content,
  isLoading = false,
  loadError = null,
  onRetryLoad,
  vaultName,
  vaultLabel,
  categoryLabel,
  categoryLabelMap,
  knownVaults,
  prevFile,
  nextFile,
  audioOpen = false,
  compactHeader = false,
  onFileSelect,
}: HtmlVaultDocumentProps) {
  const handleRelativeHref = useCallback(
    (href: string, split: boolean) => {
      const resolved = md.resolveRelativeDocLink(
        href,
        file.category,
        vaultName,
        knownVaults
      );
      if (resolved?.kind === 'doc') {
        onFileSelect?.(resolved.slug, {
          vault: resolved.vault,
          hash: resolved.hash || undefined,
          split,
        });
      }
    },
    [file.category, vaultName, knownVaults, onFileSelect]
  );

  const renderNavBtn = (item?: InterviewFileMeta | null, isNext = false) => {
    if (!item) return <div className="hidden sm:block" />;
    const adjCatLabel =
      item.category !== file.category
        ? (categoryLabelMap?.get(item.category) ?? item.category)
        : null;

    return (
      <button
        type="button"
        onClick={() => onFileSelect?.(item.slug)}
        onMouseEnter={() => md.prefetchDocContent(vaultName, item)}
        onTouchStart={() => md.prefetchDocContent(vaultName, item)}
        title={item.title}
        className={`group p-4 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] hover:border-accent/60 hover:bg-accent/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-200 font-sans ${isNext ? 'text-right' : 'text-left'}`}
      >
        <span
          className={`flex items-center gap-1.5 text-[11px] font-semibold text-[var(--docs-muted-fg)] group-hover:text-accent-text mb-1.5 ${isNext ? 'justify-end' : ''}`}
        >
          {!isNext && (
            <HiChevronLeft
              aria-hidden="true"
              className="w-3.5 h-3.5 shrink-0"
            />
          )}
          <span>{isNext ? 'Next' : 'Previous'}</span>
          {adjCatLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[140px]">{adjCatLabel}</span>
            </>
          )}
          {isNext && (
            <HiChevronRight
              aria-hidden="true"
              className="w-3.5 h-3.5 shrink-0"
            />
          )}
        </span>
        <span className="block text-sm font-semibold text-[var(--docs-heading-fg)] group-hover:text-accent-text line-clamp-2 leading-snug">
          {item.title}
        </span>
      </button>
    );
  };

  return (
    <article
      className={cn(
        '@container px-3 py-4 @sm:px-6 @sm:py-6 @lg:px-8 @lg:py-8 max-w-none',
        audioOpen
          ? 'pb-[max(9rem,calc(env(safe-area-inset-bottom)+8rem))]'
          : 'pb-[max(3rem,calc(env(safe-area-inset-bottom)+2rem))]'
      )}
    >
      <div className="max-w-6xl mx-auto">
        {!compactHeader && (
          <div
            data-docs-ui="true"
            className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[var(--docs-border)] text-[11.5px] font-sans text-[var(--docs-muted-fg)]"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {vaultLabel && (
                <>
                  <span className="px-2 py-0.5 rounded-md bg-accent/10 text-accent-text font-semibold truncate">
                    {vaultLabel}
                  </span>
                  {categoryLabel && <span aria-hidden="true">/</span>}
                </>
              )}
              {categoryLabel && (
                <span className="truncate text-[var(--docs-body-fg)] font-medium">
                  {categoryLabel}
                </span>
              )}
            </div>
            {file.readingMinutes > 0 && (
              <div className="inline-flex items-center gap-1.5 shrink-0 text-[var(--docs-muted-fg)] font-mono text-[11px] tabular-nums">
                <HiClock aria-hidden="true" className="w-3.5 h-3.5" />
                <span>{file.readingMinutes} min read</span>
                <span aria-hidden="true">·</span>
                <span>{file.wordCount.toLocaleString()} words</span>
              </div>
            )}
          </div>
        )}

        {loadError ? (
          <div className="my-8 p-6 rounded-xl border border-red-300 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 text-center font-sans">
            <p className="text-sm font-semibold text-red-600 dark:text-red-400 mb-1.5">
              Failed to load HTML document
            </p>
            <p className="text-xs text-[var(--docs-muted-fg)] mb-4">
              {loadError}
            </p>
            {onRetryLoad && (
              <button
                type="button"
                onClick={onRetryLoad}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-[var(--accent-foreground,#000)]"
              >
                <HiArrowPath aria-hidden="true" className="w-3.5 h-3.5" />
                Retry
              </button>
            )}
          </div>
        ) : isLoading && !content ? (
          <div className="h-96 rounded-xl border border-[var(--docs-border)] bg-black/[0.03] dark:bg-white/[0.03] animate-pulse" />
        ) : content ? (
          <HtmlSandboxPreview
            html={content}
            title={file.title}
            fullDocument
            publicPath={file.publicPath}
            onNavigateRelativeHref={handleRelativeHref}
          />
        ) : null}

        {(prevFile || nextFile) && onFileSelect && (
          <nav
            aria-label="Document navigation"
            className="mt-10 pt-6 border-t border-[var(--docs-border)] grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
          >
            {renderNavBtn(prevFile, false)}
            {renderNavBtn(nextFile, true)}
          </nav>
        )}
      </div>
    </article>
  );
}
