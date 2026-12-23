'use client';

import { memo, useRef, type ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { useFocusTrap } from '@/lib/docs/hooks/useFocusTrap';
import { Sidebar } from './Sidebar';

interface MobileSidebarDrawerProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly sidebarProps: ComponentProps<typeof Sidebar>;
}

export const MobileSidebarDrawer = memo(function MobileSidebarDrawer({
  isOpen,
  onClose,
  sidebarProps,
}: MobileSidebarDrawerProps) {
  const drawerRef = useRef<HTMLElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useFocusTrap({
    isOpen,
    containerRef: drawerRef,
    onEscape: onClose,
    restoreFocus: true,
  });

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          'fixed inset-0 top-12 z-30 bg-black/50 backdrop-blur-[1px] lg:hidden transition-[opacity,visibility] duration-200',
          isOpen
            ? 'opacity-100 visible pointer-events-auto'
            : 'opacity-0 invisible pointer-events-none'
        )}
      />
      <aside
        ref={drawerRef}
        aria-label="Mobile documentation navigation"
        aria-hidden={!isOpen || undefined}
        inert={!isOpen || undefined}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) {
            touchStartRef.current = { x: t.clientX, y: t.clientY };
          }
        }}
        onTouchEnd={(e) => {
          const start = touchStartRef.current;
          touchStartRef.current = null;
          const end = e.changedTouches[0];
          if (!start || !end) return;
          const dx = end.clientX - start.x;
          const dy = end.clientY - start.y;
          if (dx < -55 && Math.abs(dy) < 45) {
            onClose();
          }
        }}
        className={cn(
          'fixed top-12 left-0 bottom-0 z-40 w-[min(19rem,86vw)] lg:hidden border-r border-[var(--docs-border)] transition-[transform,visibility] duration-200 overscroll-contain pl-[env(safe-area-inset-left)] bg-[var(--docs-chrome-bg)]',
          isOpen
            ? 'translate-x-0 visible'
            : '-translate-x-full invisible pointer-events-none'
        )}
      >
        {isOpen && <Sidebar {...sidebarProps} />}
      </aside>
    </>
  );
});
