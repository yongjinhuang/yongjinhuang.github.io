'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { highlightMatches } from '@/lib/docs';

export interface SidebarTooltipData {
  readonly id: string;
  readonly title: string;
  readonly highlightTokens?: readonly string[];
  readonly subtitle?: string;
  readonly anchorCenterY: number;
  readonly sidebarRight: number;
}

interface SidebarTooltipProps {
  readonly tooltip: SidebarTooltipData | null;
  readonly portalContainer: Element | null;
}

const VIEWPORT_MARGIN = 8;
const HORIZONTAL_OFFSET = 8;
const CARET_INSET = 10;

export function SidebarTooltip({
  tooltip,
  portalContainer,
}: SidebarTooltipProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{
    readonly top: number;
    readonly left: number;
    readonly caretTop: number;
  } | null>(null);

  useLayoutEffect(() => {
    if (!tooltip || !cardRef.current) {
      setCoords(null);
      return;
    }

    const rect = cardRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const rawTop = tooltip.anchorCenterY - rect.height / 2;
    const clampedTop = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vh - rect.height - VIEWPORT_MARGIN, rawTop)
    );
    const clampedLeft = Math.max(
      VIEWPORT_MARGIN,
      Math.min(
        vw - rect.width - VIEWPORT_MARGIN,
        tooltip.sidebarRight + HORIZONTAL_OFFSET
      )
    );
    const caretTop = Math.max(
      CARET_INSET,
      Math.min(rect.height - CARET_INSET, tooltip.anchorCenterY - clampedTop)
    );

    setCoords({ top: clampedTop, left: clampedLeft, caretTop });
  }, [tooltip]);

  if (!tooltip || !portalContainer) return null;

  const fallbackTop = Math.max(VIEWPORT_MARGIN, tooltip.anchorCenterY - 18);
  const fallbackLeft = tooltip.sidebarRight + HORIZONTAL_OFFSET;

  return createPortal(
    <div
      ref={cardRef}
      id={tooltip.id}
      role="tooltip"
      style={{
        top: `${coords?.top ?? fallbackTop}px`,
        left: `${coords?.left ?? fallbackLeft}px`,
        opacity: coords ? 1 : 0,
      }}
      className="fixed z-[75] pointer-events-none max-w-[320px] rounded-lg px-2.5 py-1.5 bg-[var(--docs-elevated-bg)]/98 backdrop-blur-md border border-[var(--docs-border)] shadow-lg transition-opacity duration-100 motion-reduce:transition-none"
    >
      <span
        aria-hidden="true"
        style={{ top: `${coords?.caretTop ?? 14}px` }}
        className="absolute -left-[3.5px] -translate-y-1/2 w-[6px] h-[6px] rotate-45 bg-[var(--docs-elevated-bg)] border-l border-b border-[var(--docs-border)]"
      />
      <p className="text-xs font-medium leading-snug text-[var(--docs-heading-fg)] break-words line-clamp-3">
        {tooltip.highlightTokens && tooltip.highlightTokens.length > 0
          ? highlightMatches(tooltip.title, tooltip.highlightTokens, {
              variant: 'inline',
            })
          : tooltip.title}
      </p>
      {tooltip.subtitle && (
        <p className="mt-0.5 text-[10.5px] font-mono tabular-nums text-[var(--docs-muted-fg)] truncate">
          {tooltip.subtitle}
        </p>
      )}
    </div>,
    portalContainer
  );
}
