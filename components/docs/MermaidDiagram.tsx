'use client';

import { useCallback, useEffect, useRef, useState, useId } from 'react';
import {
  HiMagnifyingGlassPlus,
  HiMagnifyingGlassMinus,
  HiArrowsPointingOut,
  HiXMark,
} from 'react-icons/hi2';
import { useTheme, useColorScheme } from '@/components/theme';
import { SCHEME_DISPLAY_COLORS, SCHEME_DARK_COLORS } from '@/lib/color-schemes';
import { useFocusTrap } from '@/lib/docs/hooks/useFocusTrap';
import { LruCache } from '@/lib/docs/lru-cache';

interface MermaidDiagramProps {
  readonly chart: string;
}

// Module-level cache & sequential render mutex:
// Mermaid's singleton API mutates global config/DOM during initialize() + render(),
// so serializing renders prevents concurrent multi-diagram races or hangs.
const renderedSvgCache = new LruCache<string, string>(150);
let mermaidRenderChain: Promise<void> = Promise.resolve();
let globalDiagramSeq = 0;

function enqueueMermaidTask<T>(task: () => Promise<T>): Promise<T> {
  const next = mermaidRenderChain.then(task, task);
  mermaidRenderChain = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function buildMermaidThemeVars(isDark: boolean, border: string) {
  if (isDark) {
    return {
      primaryColor: '#1e2433',
      primaryTextColor: '#f3f4f6',
      textColor: '#f3f4f6',
      primaryBorderColor: border,
      lineColor: '#9ca3af',
      secondaryColor: '#1f2937',
      tertiaryColor: '#111827',
      background: '#0d1117',
      mainBkg: '#1e2433',
      nodeBorder: border,
      clusterBkg: '#111827',
      edgeLabelBackground: '#1f2937',
      fontSize: '14px',
    };
  }
  return {
    primaryColor: '#f8fafc',
    primaryTextColor: '#111827',
    textColor: '#111827',
    primaryBorderColor: border,
    lineColor: '#4b5563',
    secondaryColor: '#f3f4f6',
    tertiaryColor: '#e5e7eb',
    background: '#ffffff',
    mainBkg: '#f8fafc',
    nodeBorder: border,
    clusterBkg: '#f9fafb',
    edgeLabelBackground: '#f3f4f6',
    fontSize: '14px',
  };
}

export function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const { resolvedTheme } = useTheme();
  const { scheme } = useColorScheme();

  const trimmedChart = chart.trim();
  const isDark = resolvedTheme !== 'light';
  const cacheKey = `${isDark ? 'dark' : 'light'}:${scheme}:${trimmedChart}`;

  const [svg, setSvg] = useState<string>(
    () => renderedSvgCache.get(cacheKey) ?? ''
  );
  const [error, setError] = useState<string>('');
  const [zoom, setZoom] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Strip all non-alphanumeric characters (React 19 useId() uses «r1» / _r_1_)
  // so Mermaid's internal d3.select('#id') always receives a valid CSS selector.
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9]/g, '') || 'm';
  const modalDialogRef = useRef<HTMLDivElement>(null);
  const closeFullscreenRef = useRef<HTMLButtonElement>(null);
  const closeFullscreen = useCallback(() => setIsFullscreen(false), []);

  useFocusTrap({
    isOpen: isFullscreen,
    containerRef: modalDialogRef,
    initialFocusRef: closeFullscreenRef,
    onEscape: closeFullscreen,
  });

  useEffect(() => {
    if (!trimmedChart) return;

    const cached = renderedSvgCache.get(cacheKey);
    if (cached) {
      setSvg(cached);
      setError('');
      return;
    }

    let cancelled = false;

    enqueueMermaidTask(async () => {
      if (cancelled) return;

      const cachedNow = renderedSvgCache.get(cacheKey);
      if (cachedNow) {
        if (!cancelled) {
          setSvg(cachedNow);
          setError('');
        }
        return;
      }

      globalDiagramSeq += 1;
      const diagramId = `mermaid-${safeId}-${globalDiagramSeq}`;

      try {
        const mermaid = (await import('mermaid')).default;
        const lightHex = SCHEME_DISPLAY_COLORS[scheme] ?? '#d97706';
        const darkHex = SCHEME_DARK_COLORS[scheme] ?? '#fbbf24';
        const borderHex = isDark ? darkHex : lightHex;

        mermaid.initialize({
          startOnLoad: false,
          suppressErrorRendering: true,
          theme: isDark ? 'dark' : 'default',
          securityLevel: 'strict',
          fontFamily:
            "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Noto Sans SC', sans-serif",
          flowchart: { curve: 'basis', padding: 16 },
          sequence: { actorMargin: 50, messageMargin: 40 },
          themeVariables: buildMermaidThemeVars(isDark, borderHex),
        });

        const { svg: rendered } = await mermaid.render(diagramId, trimmedChart);
        document.getElementById(`d${diagramId}`)?.remove();

        if (rendered) {
          renderedSvgCache.set(cacheKey, rendered);
        }

        if (!cancelled) {
          setSvg(rendered);
          setError('');
        }
      } catch (err) {
        document.getElementById(`d${diagramId}`)?.remove();
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to render diagram'
          );
          setSvg('');
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [trimmedChart, cacheKey, safeId, isDark, scheme]);

  if (error) {
    return (
      <div className="my-5 rounded-xl border border-red-300 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/30 p-4 font-sans">
        <p className="text-sm font-semibold text-red-700 dark:text-red-300 mb-2">
          Couldn’t render diagram
        </p>
        <pre className="text-xs font-mono text-red-700 dark:text-red-300 overflow-x-auto">
          {error}
        </pre>
        <details className="mt-3">
          <summary className="text-xs font-medium text-red-700 dark:text-red-300 cursor-pointer">
            Show source
          </summary>
          <pre className="mt-2 text-xs font-mono text-[var(--docs-muted-fg)] overflow-x-auto">
            {chart}
          </pre>
        </details>
      </div>
    );
  }

  if (!svg) {
    return (
      <div className="my-5 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] p-8 flex items-center justify-center">
        <div
          role="status"
          aria-live="polite"
          className="animate-pulse text-sm text-[var(--docs-muted-fg)] font-mono"
        >
          Rendering diagram…
        </div>
      </div>
    );
  }

  const renderToolbar = (inModal: boolean) => (
    <div
      data-docs-ui="true"
      className="flex items-center justify-end px-3 py-1.5 border-b border-[var(--docs-border)] bg-[var(--docs-chrome-bg)] text-xs text-[var(--docs-muted-fg)]"
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(50, z - 25))}
          disabled={zoom <= 50}
          aria-label="Zoom out diagram"
          title="Zoom out"
          className="inline-flex items-center justify-center min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 p-2 sm:p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        >
          <HiMagnifyingGlassMinus aria-hidden="true" className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(100)}
          aria-label="Reset diagram zoom"
          title="Reset zoom to 100%"
          className="inline-flex items-center justify-center min-h-11 sm:min-h-0 px-2.5 sm:px-1.5 sm:py-0.5 rounded font-mono tabular-nums text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        >
          {zoom}%
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(250, z + 25))}
          disabled={zoom >= 250}
          aria-label="Zoom in diagram"
          title="Zoom in"
          className="inline-flex items-center justify-center min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 p-2 sm:p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        >
          <HiMagnifyingGlassPlus aria-hidden="true" className="w-3.5 h-3.5" />
        </button>
        <div className="h-3.5 w-px bg-[var(--docs-border)] mx-0.5" />
        <button
          ref={inModal ? closeFullscreenRef : undefined}
          type="button"
          onClick={() => setIsFullscreen((prev) => !prev)}
          aria-label={
            inModal ? 'Close fullscreen diagram' : 'Expand diagram fullscreen'
          }
          title={inModal ? 'Close fullscreen (Esc)' : 'Expand fullscreen'}
          className="inline-flex items-center justify-center min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 p-2 sm:p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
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

  return (
    <>
      <div className="my-5 rounded-xl border border-[var(--docs-border)] overflow-hidden bg-[var(--docs-elevated-bg)]">
        {renderToolbar(false)}
        <div className="p-4 overflow-x-auto scrollbar-thin">
          <div
            style={{
              width: zoom === 100 ? '100%' : `${zoom}%`,
            }}
            className={
              zoom === 100
                ? 'mx-auto [&_svg]:mx-auto [&_svg]:max-w-full'
                : 'mx-auto [&_svg]:mx-auto [&_svg]:!max-w-none [&_svg]:w-full [&_svg]:h-auto'
            }
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      </div>

      {isFullscreen && (
        <div
          ref={modalDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Expanded diagram view"
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex flex-col p-3 sm:p-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] overscroll-contain"
          onClick={closeFullscreen}
        >
          <div
            className="flex-1 flex flex-col rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderToolbar(true)}
            <div className="flex-1 overflow-auto p-4 sm:p-6 flex scrollbar-thin">
              <div
                style={{
                  width: zoom === 100 ? '100%' : `${zoom}%`,
                }}
                className={
                  zoom === 100
                    ? 'm-auto shrink-0 [&_svg]:mx-auto [&_svg]:max-w-full'
                    : 'm-auto shrink-0 [&_svg]:mx-auto [&_svg]:!max-w-none [&_svg]:w-full [&_svg]:h-auto'
                }
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
