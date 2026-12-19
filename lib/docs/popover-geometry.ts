export interface RectLike {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right?: number;
  readonly width: number;
  readonly height?: number;
}

export interface ClampedPopoverPositionOptions {
  readonly anchorRect: RectLike;
  readonly popoverWidth: number;
  readonly popoverHeight: number;
  readonly gap?: number;
  readonly margin?: number;
  readonly preferAbove?: boolean;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
}

export interface ClampedPopoverPosition {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly placement: 'above' | 'below';
  readonly availableHeight: number;
}

/**
 * Computes viewport-clamped anchor coordinates for floating popovers.
 * When `placement === 'above'`, `top` is the anchor-side bottom edge meant to be
 * paired with CSS `-translate-y-full`.
 */
export function computeClampedPopoverPosition({
  anchorRect,
  popoverWidth,
  popoverHeight,
  gap = 8,
  margin = 12,
  preferAbove = false,
  viewportWidth,
  viewportHeight,
}: ClampedPopoverPositionOptions): ClampedPopoverPosition {
  const vw =
    viewportWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 1024);
  const vh =
    viewportHeight ??
    (typeof window !== 'undefined' ? window.innerHeight : 768);

  const width = Math.min(popoverWidth, Math.max(0, vw - margin * 2));
  const rawLeft = anchorRect.left + anchorRect.width / 2 - width / 2;
  const maxLeft = Math.max(margin, vw - width - margin);
  const left = Math.max(margin, Math.min(maxLeft, rawLeft));

  const spaceBelow = vh - anchorRect.bottom - margin - gap;
  const spaceAbove = anchorRect.top - margin - gap;

  const placeAbove = preferAbove
    ? spaceAbove >= popoverHeight || spaceAbove >= spaceBelow
    : spaceBelow < popoverHeight && spaceAbove > spaceBelow;

  const placement: 'above' | 'below' = placeAbove ? 'above' : 'below';
  const top = placeAbove
    ? Math.max(margin, anchorRect.top - gap)
    : Math.min(vh - margin, anchorRect.bottom + gap);
  const availableHeight = Math.max(
    0,
    Math.floor(placeAbove ? spaceAbove : spaceBelow)
  );

  return { top, left, width, placement, availableHeight };
}

export function clampHorizontalCenter(
  centerX: number,
  halfWidth: number,
  margin = 8,
  viewportWidth?: number
): number {
  const vw =
    viewportWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 1024);
  const minX = halfWidth + margin;
  const maxX = vw - halfWidth - margin;
  if (minX > maxX) return vw / 2;
  return Math.max(minX, Math.min(maxX, centerX));
}

export function supportsHoverPointer(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}
