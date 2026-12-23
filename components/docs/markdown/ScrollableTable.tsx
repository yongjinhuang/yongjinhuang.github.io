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
import { useClipboardCopy } from '@/lib/docs/hooks/useClipboardCopy';
import { useFocusTrap } from '@/lib/docs/hooks/useFocusTrap';

export function ScrollableTable({
  children,
}: {
  readonly children?: ReactNode;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const modalDialogRef = useRef<HTMLDivElement>(null);
  const modalCloseRef = useRef<HTMLButtonElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const [isWide, setIsWide] = useState(false);
  const [dimensions, setDimensions] = useState<{
    readonly rows: number;
    readonly cols: number;
  }>({ rows: 0, cols: 0 });
  const { copied: copiedTsv, copyText } = useClipboardCopy(1600);
  const [expandedModal, setExpandedModal] = useState(false);
  const closeExpandedModal = useCallback(() => setExpandedModal(false), []);

  const updateShadows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setCanLeft(left);
    setCanRight(right);
    const table = tableRef.current;
    const colCount = table?.querySelector('tr')?.children.length ?? 0;
    const bodyRowCount = table?.querySelectorAll('tbody tr').length ?? 0;
    const rowCount =
      bodyRowCount || (table?.querySelectorAll('tr').length ?? 0);
    setDimensions((prev) =>
      prev.rows === rowCount && prev.cols === colCount
        ? prev
        : { rows: rowCount, cols: colCount }
    );
    setIsWide(left || right || colCount >= 5);
  }, []);

  useEffect(() => {
    updateShadows();
    const el = scrollerRef.current;
    const table = tableRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateShadows);
    ro.observe(el);
    if (table) ro.observe(table);
    return () => ro.disconnect();
  }, [updateShadows]);

  useFocusTrap({
    isOpen: expandedModal,
    containerRef: modalDialogRef,
    initialFocusRef: modalCloseRef,
    onEscape: closeExpandedModal,
  });

  const handleCopyTsv = useCallback(() => {
    const table = tableRef.current;
    if (!table) return;
    const rows = Array.from(table.querySelectorAll('tr')).map((tr) =>
      Array.from(tr.querySelectorAll('th, td'))
        .map((cell) => (cell.textContent ?? '').replace(/\s+/g, ' ').trim())
        .join('\t')
    );
    void copyText(rows.join('\n'));
  }, [copyText]);

  const sizeLabel =
    dimensions.rows > 0 && dimensions.cols > 0
      ? `${dimensions.rows}×${dimensions.cols}`
      : '';

  return (
    <>
      <div className="relative my-5 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] overflow-hidden font-sans">
        {isWide && (
          <div
            data-docs-ui="true"
            className="flex items-center justify-between px-3 py-1 border-b border-[var(--docs-border)] bg-black/[0.025] dark:bg-white/[0.03] text-xs text-[var(--docs-muted-fg)]"
          >
            <span className="font-mono tabular-nums text-xs font-medium">
              {sizeLabel}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleCopyTsv}
                className="inline-flex items-center justify-center gap-1 min-h-11 sm:min-h-0 px-2.5 py-2 sm:px-2 sm:py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                title="Copy table as TSV (paste into Sheets, Excel, or Notion)"
              >
                {copiedTsv ? (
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
                  {copiedTsv ? 'Copied table as TSV' : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setExpandedModal(true)}
                className="inline-flex items-center justify-center gap-1 min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 p-2 sm:px-1.5 sm:py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                title="Expand table fullscreen"
                aria-label="Expand table fullscreen"
              >
                <HiArrowsPointingOut
                  aria-hidden="true"
                  className="w-3.5 h-3.5"
                />
              </button>
            </div>
          </div>
        )}
        <div className="relative">
          {canLeft && (
            <div
              aria-hidden="true"
              data-docs-ui="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-6 z-10 bg-gradient-to-r from-black/10 dark:from-black/45 to-transparent"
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
              className="min-w-full border-collapse text-[13.5px] tabular-nums [&_tbody_tr:last-child_td]:border-b-0"
            >
              {children}
            </table>
          </div>
        </div>
      </div>

      {expandedModal && (
        <div
          ref={modalDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Expanded table view"
          onClick={closeExpandedModal}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex flex-col p-3 sm:p-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] overscroll-contain font-sans"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 flex flex-col rounded-xl border border-[var(--docs-border)] bg-[var(--docs-canvas-bg)] text-[var(--docs-body-fg)] overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--docs-border)] bg-[var(--docs-chrome-bg)]">
              <span className="text-xs font-mono tabular-nums font-medium text-[var(--docs-muted-fg)]">
                {sizeLabel}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyTsv}
                  className="inline-flex items-center justify-center gap-1 min-h-11 sm:min-h-0 px-3 py-2 sm:px-2.5 sm:py-1 rounded-lg text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  {copiedTsv ? (
                    <>
                      <HiCheck
                        aria-hidden="true"
                        className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400"
                      />
                      <span className="text-emerald-700 dark:text-emerald-400">
                        Copied TSV
                      </span>
                    </>
                  ) : (
                    <>
                      <HiClipboardDocument
                        aria-hidden="true"
                        className="w-3.5 h-3.5"
                      />
                      <span>Copy TSV</span>
                    </>
                  )}
                  <span role="status" aria-live="polite" className="sr-only">
                    {copiedTsv ? 'Copied table as TSV' : ''}
                  </span>
                </button>
                <button
                  ref={modalCloseRef}
                  type="button"
                  onClick={closeExpandedModal}
                  aria-label="Close expanded table"
                  className="inline-flex items-center justify-center min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 p-2 sm:p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  <HiXMark aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 sm:p-6 scrollbar-thin">
              <table className="min-w-full border-collapse text-sm tabular-nums [&_tbody_tr:last-child_td]:border-b-0">
                {children}
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
