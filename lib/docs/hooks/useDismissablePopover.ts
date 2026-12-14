'use client';

import { useEffect, type RefObject } from 'react';

interface UseDismissablePopoverOptions {
  readonly isOpen: boolean;
  readonly containerRef: RefObject<HTMLElement | null>;
  readonly triggerRef?: RefObject<HTMLElement | null>;
  readonly onClose: () => void;
  readonly stopEscapePropagation?: boolean;
}

export function useDismissablePopover({
  isOpen,
  containerRef,
  triggerRef,
  onClose,
  stopEscapePropagation = false,
}: UseDismissablePopoverOptions): void {
  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (stopEscapePropagation) {
          event.stopPropagation();
        }
        onClose();
        triggerRef?.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, containerRef, triggerRef, onClose, stopEscapePropagation]);
}
