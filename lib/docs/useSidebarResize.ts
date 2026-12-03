'use client';

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type RefObject,
  type PointerEvent as ReactPointerEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';

export const MIN_SIDEBAR_WIDTH = 200;
export const DEFAULT_SIDEBAR_WIDTH = 272;
export const MAX_SIDEBAR_WIDTH = 460;
export const COLLAPSE_THRESHOLD_PX = 130;

const DRAG_DEADZONE_PX = 3;
const KEY_STEP_PX = 16;
const KEY_SHIFT_STEP_PX = 48;
const CSS_WIDTH_VAR = '--docs-sidebar-w';

export function clampSidebarWidth(width: number): number {
  if (!Number.isFinite(width)) return DEFAULT_SIDEBAR_WIDTH;
  return Math.round(
    Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, width))
  );
}

function computeEffectiveMaxWidth(
  containerWidth: number,
  isRightPanelOpen: boolean,
  isSplitActive: boolean
): number {
  if (containerWidth <= 0) return MAX_SIDEBAR_WIDTH;
  const rightTocWidth = !isRightPanelOpen
    ? 0
    : typeof window !== 'undefined' && window.innerWidth >= 1536
      ? 256
      : 224;
  const minMainWidth = isSplitActive ? 560 : 420;
  return Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(
      MAX_SIDEBAR_WIDTH,
      Math.floor(containerWidth * 0.42),
      containerWidth - rightTocWidth - minMainWidth
    )
  );
}

export interface UseSidebarResizeOptions {
  readonly preferredWidth: number;
  readonly onCommitWidth: (width: number) => void;
  readonly onCollapse: () => void;
  readonly workspaceRef: RefObject<HTMLDivElement | null>;
  readonly docsRootRef: RefObject<HTMLDivElement | null>;
  readonly isRightPanelOpen: boolean;
  readonly isSplitActive: boolean;
  readonly isEnabled: boolean;
}

export interface SidebarSeparatorProps {
  readonly role: 'separator';
  readonly tabIndex: number;
  readonly 'aria-orientation': 'vertical';
  readonly 'aria-controls': string;
  readonly 'aria-valuemin': number;
  readonly 'aria-valuemax': number;
  readonly 'aria-valuenow': number;
  readonly 'aria-valuetext': string;
  readonly 'aria-label': string;
  readonly title: string;
  readonly onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onPointerCancel: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onDoubleClick: () => void;
  readonly onKeyDown: (e: ReactKeyboardEvent<HTMLDivElement>) => void;
}

export interface UseSidebarResizeResult {
  readonly isResizing: boolean;
  readonly willCollapse: boolean;
  readonly displayedWidth: number;
  readonly effectiveMaxWidth: number;
  readonly separatorProps: SidebarSeparatorProps;
}

export function useSidebarResize({
  preferredWidth,
  onCommitWidth,
  onCollapse,
  workspaceRef,
  docsRootRef,
  isRightPanelOpen,
  isSplitActive,
  isEnabled,
}: UseSidebarResizeOptions): UseSidebarResizeResult {
  const [containerWidth, setContainerWidth] = useState(0);
  const [isResizing, setIsResizing] = useState(false);
  const [willCollapse, setWillCollapse] = useState(false);

  const effectiveMaxWidth = computeEffectiveMaxWidth(
    containerWidth,
    isRightPanelOpen,
    isSplitActive
  );
  const safePreferred = clampSidebarWidth(preferredWidth);
  const displayedWidth = Math.min(safePreferred, effectiveMaxWidth);

  const effectiveMaxRef = useRef(effectiveMaxWidth);
  const displayedWidthRef = useRef(displayedWidth);

  useEffect(() => {
    effectiveMaxRef.current = effectiveMaxWidth;
    displayedWidthRef.current = displayedWidth;
  }, [effectiveMaxWidth, displayedWidth]);

  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    pointerId: number | null;
    targetEl: HTMLDivElement | null;
    startX: number;
    preDragWidth: number;
    liveWidth: number;
    willCollapse: boolean;
    rafId: number | null;
    pendingClientX: number;
  }>({
    active: false,
    moved: false,
    pointerId: null,
    targetEl: null,
    startX: 0,
    preDragWidth: DEFAULT_SIDEBAR_WIDTH,
    liveWidth: DEFAULT_SIDEBAR_WIDTH,
    willCollapse: false,
    rafId: null,
    pendingClientX: 0,
  });

  const applyWidthCssVar = useCallback((px: number) => {
    if (typeof document === 'undefined') return;
    document.documentElement.style.setProperty(
      CSS_WIDTH_VAR,
      `${Math.round(px)}px`
    );
  }, []);

  // Keep workspace container width tracked for dynamic Split/TOC clamping
  useEffect(() => {
    const el = workspaceRef.current;
    if (!el) return;

    const measure = () => {
      setContainerWidth(el.getBoundingClientRect().width);
    };
    measure();

    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [workspaceRef]);

  // Keep CSS var synced with clamped width whenever not actively dragging
  useEffect(() => {
    if (dragStateRef.current.active) return;
    applyWidthCssVar(displayedWidth);
  }, [displayedWidth, applyWidthCssVar]);

  const cleanupDragChrome = useCallback(() => {
    const s = dragStateRef.current;
    if (s.rafId !== null) {
      window.cancelAnimationFrame(s.rafId);
      s.rafId = null;
    }
    if (
      s.targetEl &&
      s.pointerId !== null &&
      s.targetEl.hasPointerCapture?.(s.pointerId)
    ) {
      try {
        s.targetEl.releasePointerCapture(s.pointerId);
      } catch {
        // Ignore if element unmounted or pointer already released
      }
    }
    s.active = false;
    s.moved = false;
    s.pointerId = null;
    s.targetEl = null;
    s.willCollapse = false;

    if (typeof document !== 'undefined') {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
    docsRootRef.current?.removeAttribute('data-resizing');
    setIsResizing(false);
    setWillCollapse(false);
  }, [docsRootRef]);

  const abortDrag = useCallback(() => {
    if (!dragStateRef.current.active) return;
    const restoreWidth = dragStateRef.current.preDragWidth;
    cleanupDragChrome();
    applyWidthCssVar(restoreWidth);
  }, [cleanupDragChrome, applyWidthCssVar]);

  // Abort cleanly if sidebar closes/hides mid-drag or on unmount/blur/Escape
  useEffect(() => {
    if (!isEnabled && dragStateRef.current.active) {
      abortDrag();
    }
  }, [isEnabled, abortDrag]);

  useEffect(() => {
    const handleBlur = () => abortDrag();
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dragStateRef.current.active) {
        e.preventDefault();
        abortDrag();
      }
    };
    window.addEventListener('blur', handleBlur);
    window.addEventListener('keydown', handleEscape, true);
    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('keydown', handleEscape, true);
      abortDrag();
    };
  }, [abortDrag]);

  const flushDragFrame = useCallback(() => {
    const s = dragStateRef.current;
    s.rafId = null;
    if (!s.active || !workspaceRef.current) return;

    const rect = workspaceRef.current.getBoundingClientRect();
    const rawWidth = s.pendingClientX - rect.left;
    const maxW = effectiveMaxRef.current;

    if (rawWidth < COLLAPSE_THRESHOLD_PX) {
      s.liveWidth = MIN_SIDEBAR_WIDTH;
      applyWidthCssVar(MIN_SIDEBAR_WIDTH);
      if (!s.willCollapse) {
        s.willCollapse = true;
        setWillCollapse(true);
      }
    } else if (rawWidth < MIN_SIDEBAR_WIDTH) {
      s.liveWidth = MIN_SIDEBAR_WIDTH;
      applyWidthCssVar(MIN_SIDEBAR_WIDTH);
      if (s.willCollapse) {
        s.willCollapse = false;
        setWillCollapse(false);
      }
    } else {
      const clamped = Math.round(Math.min(maxW, rawWidth));
      s.liveWidth = clamped;
      applyWidthCssVar(clamped);
      if (s.willCollapse) {
        s.willCollapse = false;
        setWillCollapse(false);
      }
    }
  }, [workspaceRef, applyWidthCssVar]);

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if ((e.pointerType === 'mouse' && e.button !== 0) || !e.isPrimary) {
        return;
      }
      e.preventDefault();

      const s = dragStateRef.current;
      s.active = true;
      s.moved = false;
      s.pointerId = e.pointerId;
      s.targetEl = e.currentTarget;
      s.startX = e.clientX;
      s.pendingClientX = e.clientX;
      s.preDragWidth = displayedWidthRef.current;
      s.liveWidth = displayedWidthRef.current;
      s.willCollapse = false;

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic pointers
      }
    },
    []
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const s = dragStateRef.current;
      if (!s.active || e.pointerId !== s.pointerId) return;

      if (!s.moved) {
        if (Math.abs(e.clientX - s.startX) < DRAG_DEADZONE_PX) return;
        s.moved = true;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        docsRootRef.current?.setAttribute('data-resizing', 'true');
        setIsResizing(true);
      }

      s.pendingClientX = e.clientX;
      if (s.rafId === null) {
        s.rafId = window.requestAnimationFrame(flushDragFrame);
      }
    },
    [docsRootRef, flushDragFrame]
  );

  const handlePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const s = dragStateRef.current;
      if (!s.active || e.pointerId !== s.pointerId) return;

      const didMove = s.moved;
      const shouldCollapse = s.willCollapse;
      const finalWidth = s.liveWidth;
      const preDragWidth = s.preDragWidth;

      cleanupDragChrome();

      if (!didMove) return;

      if (shouldCollapse) {
        applyWidthCssVar(preDragWidth);
        onCollapse();
      } else {
        const nextWidth = clampSidebarWidth(finalWidth);
        applyWidthCssVar(Math.min(nextWidth, effectiveMaxRef.current));
        onCommitWidth(nextWidth);
      }
    },
    [cleanupDragChrome, applyWidthCssVar, onCollapse, onCommitWidth]
  );

  const handlePointerCancel = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const s = dragStateRef.current;
      if (!s.active || e.pointerId !== s.pointerId) return;
      abortDrag();
    },
    [abortDrag]
  );

  const handleDoubleClick = useCallback(() => {
    const nextWidth = Math.min(DEFAULT_SIDEBAR_WIDTH, effectiveMaxRef.current);
    applyWidthCssVar(nextWidth);
    onCommitWidth(DEFAULT_SIDEBAR_WIDTH);
  }, [applyWidthCssVar, onCommitWidth]);

  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      const maxW = effectiveMaxRef.current;
      const step = e.shiftKey ? KEY_SHIFT_STEP_PX : KEY_STEP_PX;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const next = Math.max(
          MIN_SIDEBAR_WIDTH,
          displayedWidthRef.current - step
        );
        applyWidthCssVar(next);
        onCommitWidth(next);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = Math.min(maxW, displayedWidthRef.current + step);
        applyWidthCssVar(next);
        onCommitWidth(next);
      } else if (e.key === 'Home') {
        e.preventDefault();
        applyWidthCssVar(MIN_SIDEBAR_WIDTH);
        onCommitWidth(MIN_SIDEBAR_WIDTH);
      } else if (e.key === 'End') {
        e.preventDefault();
        applyWidthCssVar(maxW);
        onCommitWidth(maxW);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const next = Math.min(DEFAULT_SIDEBAR_WIDTH, maxW);
        applyWidthCssVar(next);
        onCommitWidth(DEFAULT_SIDEBAR_WIDTH);
      }
    },
    [applyWidthCssVar, onCommitWidth]
  );

  return {
    isResizing,
    willCollapse,
    displayedWidth,
    effectiveMaxWidth,
    separatorProps: {
      role: 'separator',
      tabIndex: 0,
      'aria-orientation': 'vertical',
      'aria-controls': 'docs-left-sidebar',
      'aria-valuemin': MIN_SIDEBAR_WIDTH,
      'aria-valuemax': effectiveMaxWidth,
      'aria-valuenow': displayedWidth,
      'aria-valuetext': `${displayedWidth} pixels`,
      'aria-label':
        'Resize navigation sidebar (Arrow Left/Right to resize, Enter or double-click to reset)',
      title: 'Drag to resize sidebar (double-click to reset)',
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
      onDoubleClick: handleDoubleClick,
      onKeyDown: handleKeyDown,
    },
  };
}
