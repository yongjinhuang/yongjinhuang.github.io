'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  HiArrowsPointingOut,
  HiCheck,
  HiClipboardDocument,
  HiXMark,
} from 'react-icons/hi2';

export function ScrollableTable({
  children,
}: {
  readonly children?: ReactNode;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const [isWide, setIsWide] = useState(false);
  const [copiedTsv, setCopiedTsv] = useState(false);
  const [expandedModal, setExpandedModal] = useState(false);

  const updateShadows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setCanLeft(left);
    setCanRight(right);
    const colCount =
      tableRef.current?.querySelector('tr')?.children.length ?? 0;
    setIsWide(left || right || colCount >= 5);
  }, []);

  useEffect(() => {
    updateShadows();
    const el = scrollerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateShadows);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateShadows]);

  useEffect(() => {
    if (!expandedModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expandedModal]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyTsv = useCallback(async () => {
    const table = tableRef.current;
    if (!table) return;
    const rows = Array.from(table.querySelectorAll('tr')).map((tr) =>
      Array.from(tr.querySelectorAll('th, td'))
        .map((cell) => (cell.textContent ?? '').replace(/\s+/g, ' ').trim())
        .join('\t')
    );
    try {
      await navigator.clipboard.writeText(rows.join('\n'));
      setCopiedTsv(true);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedTsv(false);
        copyTimerRef.current = null;
      }, 1600);
    } catch {
      // Ignore clipboard failures
    }
  }, []);

  return (
    <>
      <div className="relative my-5 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] overflow-hidden font-sans">
        {isWide && (
          <div
            data-docs-ui="true"
            className="flex items-center justify-between px-3 py-1 border-b border-[var(--docs-border)] bg-black/[0.025] dark:bg-white/[0.03] text-[11px] text-[var(--docs-muted-fg)]"
          >
            <span className="font-mono uppercase tracking-wider text-[10px] font-semibold">
              table
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleCopyTsv}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                title="Copy table as TSV (paste into Sheets, Excel, or Notion)"
              >
                {copiedTsv ? (
                  <>
                    <HiCheck
                      aria-hidden="true"
                      className="w-3 h-3 text-emerald-500"
                    />
                    <span className="text-emerald-500">Copied</span>
                  </>
                ) : (
                  <>
                    <HiClipboardDocument
                      aria-hidden="true"
                      className="w-3 h-3"
                    />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setExpandedModal(true)}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                title="Expand table fullscreen"
                aria-label="Expand table fullscreen"
              >
                <HiArrowsPointingOut aria-hidden="true" className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
        <div className="relative">
          {canLeft && (
            <div
              aria-hidden="true"
              data-docs-ui="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-5 z-10 bg-gradient-to-r from-black/10 dark:from-black/45 to-transparent"
            />
          )}
          {canRight && (
            <div
              aria-hidden="true"
              data-docs-ui="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-6 z-10 bg-gradient-to-l from-black/10 dark:from-black/45 to-transparent"
            />
          )}
          <div
            ref={scrollerRef}
            onScroll={updateShadows}
            className="overflow-x-auto scrollbar-thin"
          >
            <table
              ref={tableRef}
              className="min-w-full border-collapse text-[13.5px] tabular-nums"
            >
              {children}
            </table>
          </div>
        </div>
      </div>

      {expandedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded table view"
          onClick={() => setExpandedModal(false)}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex flex-col p-3 sm:p-6 overscroll-contain font-sans"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 flex flex-col rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-canvas-bg)] text-[var(--docs-body-fg)] overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--docs-border)] bg-[var(--docs-chrome-bg)]">
              <span className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--docs-muted-fg)]">
                Expanded Table
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyTsv}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  {copiedTsv ? 'Copied TSV' : 'Copy TSV'}
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedModal(false)}
                  aria-label="Close expanded table"
                  className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  <HiXMark aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 sm:p-6 scrollbar-thin">
              <table className="min-w-full border-collapse text-sm tabular-nums">
                {children}
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
