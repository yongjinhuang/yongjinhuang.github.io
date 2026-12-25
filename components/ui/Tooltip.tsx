import type { ReactNode } from 'react';

export interface TooltipProps {
  readonly label: string;
  readonly align?: 'left' | 'center' | 'right';
  readonly side?: 'top' | 'bottom';
  readonly children: ReactNode;
}

export function Tooltip({
  label,
  align = 'center',
  side = 'bottom',
  children,
}: TooltipProps) {
  const alignClass =
    align === 'left'
      ? 'left-0'
      : align === 'right'
        ? 'right-0'
        : 'left-1/2 -translate-x-1/2';

  const sideClass =
    side === 'top'
      ? 'bottom-full mb-1.5 translate-y-0.5'
      : 'top-full mt-1.5 -translate-y-0.5';

  return (
    <div className="relative inline-flex group/tip">
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute ${sideClass} ${alignClass} z-50 whitespace-nowrap rounded-md bg-gray-900 dark:bg-gray-100 px-2 py-1 text-[11px] font-medium leading-none text-white dark:text-gray-900 shadow-md opacity-0 transition-[opacity,transform] duration-150 [@media(hover:hover)]:group-hover/tip:opacity-100 [@media(hover:hover)]:group-hover/tip:translate-y-0 group-focus-within/tip:opacity-100 group-focus-within/tip:translate-y-0`}
      >
        {label}
      </span>
    </div>
  );
}
