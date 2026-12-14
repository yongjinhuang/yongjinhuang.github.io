'use client';

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type RefObject,
} from 'react';
import type { SidebarTooltipData } from '@/components/docs/SidebarTooltip';

export const TOOLTIP_COLD_OPEN_MS = 380;
export const TOOLTIP_FOCUS_OPEN_MS = 150;
const TOOLTIP_CLOSE_GRACE_MS = 80;
const TOOLTIP_WARM_COOLDOWN_MS = 300;

export interface ActiveTooltipState extends SidebarTooltipData {
  readonly nodeKey: string;
}

export interface UseSidebarTooltipOptions {
  readonly tooltipId: string;
  readonly sidebarRootRef: RefObject<HTMLDivElement | null>;
  readonly treeScrollRef: RefObject<HTMLDivElement | null>;
  readonly isResizing: boolean;
  readonly isSearching: boolean;
  readonly highlightTokens: readonly string[];
  readonly currentVault: string;
  readonly query: string;
}

export interface UseSidebarTooltipResult {
  readonly activeTooltip: ActiveTooltipState | null;
  readonly portalContainer: Element | null;
  readonly scheduleTooltip: (
    nodeKey: string,
    anchorEl: HTMLElement,
    labelEl: HTMLSpanElement | null,
    title: string,
    subtitle: string | undefined,
    delayMs: number
  ) => void;
  readonly scheduleCloseTooltip: () => void;
  readonly dismissTooltip: (resetWarm?: boolean) => void;
}

export function useSidebarTooltip({
  tooltipId,
  sidebarRootRef,
  treeScrollRef,
  isResizing,
  isSearching,
  highlightTokens,
  currentVault,
  query,
}: UseSidebarTooltipOptions): UseSidebarTooltipResult {
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltipState | null>(
    null
  );
  const [portalContainer, setPortalContainer] = useState<Element | null>(null);

  const activeTooltipRef = useRef<ActiveTooltipState | null>(null);
  const isResizingRef = useRef(isResizing);
  const isSearchingRef = useRef(isSearching);
  const highlightTokensRef = useRef(highlightTokens);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const warmUntilRef = useRef(0);

  useEffect(() => {
    isResizingRef.current = isResizing;
  }, [isResizing]);

  useEffect(() => {
    isSearchingRef.current = isSearching;
    highlightTokensRef.current = highlightTokens;
  }, [isSearching, highlightTokens]);

  const updateTooltip = useCallback((next: ActiveTooltipState | null) => {
    activeTooltipRef.current = next;
    setActiveTooltip(next);
  }, []);

  // Resolve portal container inside [data-docs-root] so ambient paper themes apply
  useEffect(() => {
    setPortalContainer(
      sidebarRootRef.current?.closest('[data-docs-root]') ?? null
    );
  }, [sidebarRootRef]);

  const dismissTooltip = useCallback(
    (resetWarm = false) => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      if (resetWarm) {
        warmUntilRef.current = 0;
      }
      updateTooltip(null);
    },
    [updateTooltip]
  );

  // Dismiss tooltip when sidebar resize drag starts, vault switches, or filter query changes
  useEffect(() => {
    if (isResizing) {
      dismissTooltip(true);
    }
  }, [isResizing, dismissTooltip]);

  useEffect(() => {
    dismissTooltip(true);
  }, [query, currentVault, dismissTooltip]);

  // Dismiss tooltip on scroll, wheel, touch, pointerdown, Escape, blur, or unmount
  useEffect(() => {
    const scrollEl = treeScrollRef.current;
    const handleDismiss = () => dismissTooltip(true);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissTooltip(true);
    };

    scrollEl?.addEventListener('scroll', handleDismiss, {
      passive: true,
      capture: true,
    });
    scrollEl?.addEventListener('wheel', handleDismiss, {
      passive: true,
      capture: true,
    });
    window.addEventListener('touchstart', handleDismiss, { passive: true });
    window.addEventListener('pointerdown', handleDismiss, { passive: true });
    window.addEventListener('blur', handleDismiss);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      scrollEl?.removeEventListener('scroll', handleDismiss, true);
      scrollEl?.removeEventListener('wheel', handleDismiss, true);
      window.removeEventListener('touchstart', handleDismiss);
      window.removeEventListener('pointerdown', handleDismiss);
      window.removeEventListener('blur', handleDismiss);
      window.removeEventListener('keydown', handleKeyDown, true);
      dismissTooltip(true);
    };
  }, [treeScrollRef, dismissTooltip]);

  const scheduleTooltip = useCallback(
    (
      nodeKey: string,
      anchorEl: HTMLElement,
      labelEl: HTMLSpanElement | null,
      title: string,
      subtitle: string | undefined,
      delayMs: number
    ) => {
      if (isResizingRef.current) return;
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }

      if (!labelEl || labelEl.scrollWidth <= labelEl.clientWidth + 1) {
        if (activeTooltipRef.current !== null) {
          warmUntilRef.current = Date.now() + TOOLTIP_WARM_COOLDOWN_MS;
        }
        updateTooltip(null);
        return;
      }

      const buildPayload = (): ActiveTooltipState | null => {
        const sidebarEl = sidebarRootRef.current;
        if (!sidebarEl || !anchorEl.isConnected || !labelEl.isConnected) {
          return null;
        }
        if (labelEl.scrollWidth <= labelEl.clientWidth + 1) {
          return null;
        }
        const anchorRect = anchorEl.getBoundingClientRect();
        const sidebarRect = sidebarEl.getBoundingClientRect();
        return {
          id: tooltipId,
          nodeKey,
          title,
          highlightTokens: isSearchingRef.current
            ? highlightTokensRef.current
            : undefined,
          subtitle,
          anchorCenterY: (anchorRect.top + anchorRect.bottom) / 2,
          sidebarRight: sidebarRect.right,
        };
      };

      const isWarm =
        activeTooltipRef.current !== null || Date.now() < warmUntilRef.current;
      if (isWarm || delayMs <= 0) {
        const payload = buildPayload();
        updateTooltip(payload);
        return;
      }

      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = null;
        const payload = buildPayload();
        if (payload) {
          updateTooltip(payload);
        }
      }, delayMs);
    },
    [tooltipId, sidebarRootRef, updateTooltip]
  );

  const scheduleCloseTooltip = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (activeTooltipRef.current !== null) {
      warmUntilRef.current = Date.now() + TOOLTIP_WARM_COOLDOWN_MS;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      updateTooltip(null);
    }, TOOLTIP_CLOSE_GRACE_MS);
  }, [updateTooltip]);

  return {
    activeTooltip,
    portalContainer,
    scheduleTooltip,
    scheduleCloseTooltip,
    dismissTooltip,
  };
}
