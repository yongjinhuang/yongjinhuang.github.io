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
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import { useTheme, useColorScheme } from '@/components/theme';
import { SCHEME_DISPLAY_COLORS, SCHEME_DARK_COLORS } from '@/lib/color-schemes';
import type { InterviewFileMeta } from '@/types';
import { resolveRelativeDocLink } from '@/lib/docs/markdown-utils';
import { DEFAULT_VAULT } from '@/lib/docs/vault-registry';
import { useClipboardCopy } from '@/lib/docs/hooks/useClipboardCopy';
import { useFocusTrap } from '@/lib/docs/hooks/useFocusTrap';
import { DocArticleHeader } from './doc-shell/DocArticleHeader';
import { DocLoadError } from './doc-shell/DocLoadError';
import { DocPrevNextNav } from './doc-shell/DocPrevNextNav';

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
  const { copied, copyText } = useClipboardCopy(1600);
  const [smartDarkInvert, setSmartDarkInvert] = useState(false);
  const [shouldMountFrame, setShouldMountFrame] =
    useState<boolean>(fullDocument);

  const cardRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const modalIframeRef = useRef<HTMLIFrameElement>(null);
  const modalDialogRef = useRef<HTMLDivElement>(null);
  const modalCloseRef = useRef<HTMLButtonElement>(null);
  const closeFullscreen = useCallback(() => setFullscreen(false), []);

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
  const [modalSeedTheme, setModalSeedTheme] =
    useState<SandboxThemeSnapshot>(themeSnapshot);
  const themeSnapshotRef = useRef<SandboxThemeSnapshot>(themeSnapshot);
  const srcDoc = useMemo(
    () =>
      shouldMountFrame
        ? buildSandboxedSrcDoc(html, frameId, seedTheme, fullDocument)
        : '',
    [shouldMountFrame, html, frameId, seedTheme, fullDocument]
  );

  useEffect(() => {
    if (shouldMountFrame) return;
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldMountFrame(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMountFrame(true);
          observer.disconnect();
        }
      },
      { rootMargin: '600px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldMountFrame]);
  const modalSrcDoc = useMemo(
    () =>
      fullscreen
        ? buildSandboxedSrcDoc(html, frameId, modalSeedTheme, fullDocument)
        : '',
    [fullscreen, html, frameId, modalSeedTheme, fullDocument]
  );

  // Push live theme updates to running iframe(s) via postMessage
  useEffect(() => {
    themeSnapshotRef.current = themeSnapshot;
    const msg = { type: 'docs-host-theme', theme: themeSnapshot };
    iframeRef.current?.contentWindow?.postMessage(msg, '*');
    modalIframeRef.current?.contentWindow?.postMessage(msg, '*');
  }, [themeSnapshot]);

  // Re-sync live theme whenever an iframe finishes loading (fullscreen open, Code->Preview, doc switch)
  const handleIframeLoad = useCallback(
    (e: React.SyntheticEvent<HTMLIFrameElement>) => {
      e.currentTarget.contentWindow?.postMessage(
        { type: 'docs-host-theme', theme: themeSnapshotRef.current },
        '*'
      );
    },
    []
  );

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
          : Math.max(96, Math.min(1280, Math.ceil(data.height) + 4));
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

  useFocusTrap({
    isOpen: fullscreen,
    containerRef: modalDialogRef,
    initialFocusRef: modalCloseRef,
    onEscape: closeFullscreen,
  });

  const handleCopy = useCallback(() => {
    void copyText(html.replace(/\n$/, ''));
  }, [copyText, html]);

  const renderHeader = (inModal: boolean) => (
    <div
      data-docs-ui="true"
      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-1.5 border-b border-[var(--docs-border)] bg-[var(--docs-chrome-bg)] text-xs font-sans text-[var(--docs-muted-fg)]"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-accent/12 text-accent-text font-mono text-xs font-semibold shrink-0">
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
        <div
          role="group"
          aria-label="Snippet view mode"
          className="inline-flex items-center p-0.5 rounded-lg bg-black/[0.045] dark:bg-white/[0.06]"
        >
          <button
            type="button"
            onClick={() => {
              if (activeTab !== 'preview') {
                setSeedTheme(themeSnapshot);
                setModalSeedTheme(themeSnapshot);
              }
              setActiveTab('preview');
            }}
            aria-pressed={activeTab === 'preview'}
            className={cn(
              'inline-flex items-center justify-center gap-1 min-h-11 sm:min-h-0 px-2.5 py-2 sm:px-2 sm:py-0.5 rounded-md text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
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
              'inline-flex items-center justify-center gap-1 min-h-11 sm:min-h-0 px-2.5 py-2 sm:px-2 sm:py-0.5 rounded-md text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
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
              'inline-flex items-center justify-center gap-1 min-h-11 sm:min-h-0 px-2.5 py-2 sm:px-2 sm:py-1 rounded-lg text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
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
              setModalSeedTheme(themeSnapshot);
              setReloadNonce((n) => n + 1);
            }}
            aria-label="Reset interactive preview"
            title="Reset preview state"
            className="inline-flex items-center justify-center min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 p-2 sm:p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <HiArrowPath aria-hidden="true" className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Copied HTML source' : 'Copy HTML source'}
            className="inline-flex items-center justify-center gap-1 min-h-11 sm:min-h-0 px-2.5 py-2 sm:px-2 sm:py-1 rounded-lg text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            title="Copy HTML source"
          >
            {copied ? (
              <>
                <HiCheck
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400"
                />
                <span className="text-emerald-700 dark:text-emerald-400">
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
            <span role="status" aria-live="polite" className="sr-only">
              {copied ? 'Copied HTML source to clipboard' : ''}
            </span>
          </button>
        )}

        {publicPath && (
          <a
            href={publicPath}
            target="_blank"
            rel="noopener noreferrer"
            title="Open standalone HTML in new tab"
            aria-label="Open standalone HTML in new tab"
            className="inline-flex items-center justify-center min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 p-2 sm:p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <HiArrowTopRightOnSquare
              aria-hidden="true"
              className="w-3.5 h-3.5"
            />
          </a>
        )}

        <button
          ref={inModal ? modalCloseRef : undefined}
          type="button"
          onClick={() => {
            if (!fullscreen) {
              setModalSeedTheme(themeSnapshot);
            }
            setFullscreen((p) => !p);
          }}
          aria-label={inModal ? 'Close fullscreen' : 'Expand fullscreen'}
          title={inModal ? 'Close fullscreen (Esc)' : 'Expand fullscreen'}
          className="inline-flex items-center justify-center min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 p-2 sm:p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
        ref={cardRef}
        className={cn(
          'rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] overflow-hidden shadow-2xs font-sans',
          fullDocument ? 'my-0' : 'my-5'
        )}
      >
        {renderHeader(false)}

        {activeTab === 'preview' ? (
          shouldMountFrame ? (
            <iframe
              key={`inline-${reloadNonce}`}
              ref={iframeRef}
              title={title || 'Interactive HTML preview'}
              loading="lazy"
              sandbox="allow-scripts"
              srcDoc={srcDoc}
              onLoad={handleIframeLoad}
              style={{ height: `${measuredHeight}px` }}
              className={cn(
                'w-full border-0 block bg-transparent',
                iframeFilterClass
              )}
            />
          ) : (
            <div
              aria-hidden="true"
              style={{ height: `${measuredHeight}px` }}
              className="w-full bg-black/[0.015] dark:bg-white/[0.015]"
            />
          )
        ) : (
          <pre className="p-4 max-h-[34rem] overflow-auto font-mono text-[12.5px] leading-[1.65] bg-[var(--code-bg,var(--docs-chrome-bg))] text-[var(--code-fg,var(--docs-body-fg))] scrollbar-thin">
            <code>{html}</code>
          </pre>
        )}
      </div>

      {fullscreen && (
        <div
          ref={modalDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Expanded HTML preview'}
          onClick={closeFullscreen}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex flex-col p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] overscroll-contain font-sans"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 flex flex-col rounded-xl border border-[var(--docs-border)] bg-[var(--docs-canvas-bg)] overflow-hidden shadow-2xl"
          >
            {renderHeader(true)}
            {activeTab === 'preview' ? (
              <iframe
                key={`modal-${reloadNonce}`}
                ref={modalIframeRef}
                title={title || 'Expanded interactive HTML preview'}
                sandbox="allow-scripts"
                srcDoc={modalSrcDoc}
                onLoad={handleIframeLoad}
                className={cn(
                  'flex-1 w-full border-0 block bg-transparent',
                  iframeFilterClass
                )}
              />
            ) : (
              <pre className="flex-1 p-5 overflow-auto font-mono text-[13px] leading-[1.68] bg-[var(--code-bg,var(--docs-chrome-bg))] text-[var(--code-fg,var(--docs-body-fg))] scrollbar-thin">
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
  readonly vaultName?: string;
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
  vaultName = DEFAULT_VAULT,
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
      const resolved = resolveRelativeDocLink(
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

  return (
    <article
      className={cn(
        '@container px-4 py-5 @sm:px-6 @sm:py-6 @lg:px-8 @lg:py-8 max-w-none',
        audioOpen
          ? 'pb-[max(9rem,calc(env(safe-area-inset-bottom)+8rem))]'
          : 'pb-[max(3rem,calc(env(safe-area-inset-bottom)+2rem))]'
      )}
    >
      <div className="max-w-6xl mx-auto">
        {!compactHeader && (
          <DocArticleHeader
            vaultLabel={vaultLabel}
            categoryLabel={categoryLabel}
            readingMinutes={file.readingMinutes}
            wordCount={file.wordCount}
            kind={file.kind}
            className="mb-4"
          />
        )}

        {loadError ? (
          <DocLoadError
            title="Failed to load HTML document"
            message={loadError}
            onRetry={onRetryLoad}
          />
        ) : isLoading && !content ? (
          <div
            role="status"
            aria-live="polite"
            aria-label="Loading HTML document"
            className="h-96 rounded-xl border border-[var(--docs-border)] bg-black/[0.03] dark:bg-white/[0.03] animate-pulse"
          >
            <span className="sr-only">Loading HTML document…</span>
          </div>
        ) : content ? (
          <HtmlSandboxPreview
            key={file.slug}
            html={content}
            title={file.title}
            fullDocument
            publicPath={file.publicPath}
            onNavigateRelativeHref={handleRelativeHref}
          />
        ) : null}

        <DocPrevNextNav
          currentCategory={file.category}
          prevFile={prevFile}
          nextFile={nextFile}
          vaultName={vaultName}
          categoryLabelMap={categoryLabelMap}
          onFileSelect={onFileSelect}
        />
      </div>
    </article>
  );
}
