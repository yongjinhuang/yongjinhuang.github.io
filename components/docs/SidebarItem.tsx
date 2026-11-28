'use client';

import { useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import type { InterviewFileMeta } from '@/types';
import { prefetchDocContent } from '@/lib/docs';
import { HiDocumentText } from 'react-icons/hi2';

interface SidebarItemProps {
  readonly file: InterviewFileMeta;
  readonly vaultName?: string;
  readonly isSelected: boolean;
  readonly onSelect: (slug: string) => void;
  readonly locateTrigger?: number;
}

export function SidebarItem({
  file,
  vaultName,
  isSelected,
  onSelect,
  locateTrigger = 0,
}: SidebarItemProps) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isSelected && ref.current) {
      ref.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [isSelected, locateTrigger]);

  return (
    <button
      ref={ref}
      type="button"
      title={file.title}
      onClick={() => onSelect(file.slug)}
      onMouseEnter={() => prefetchDocContent(vaultName ?? '', file)}
      onTouchStart={() => prefetchDocContent(vaultName ?? '', file)}
      aria-current={isSelected ? 'page' : undefined}
      className={cn(
        'w-full text-left px-2.5 py-2.5 lg:py-1.5 rounded-md flex items-center gap-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
        'text-xs font-medium',
        isSelected
          ? 'bg-accent/12 text-accent-text font-semibold'
          : 'text-[var(--docs-body-fg)] hover:bg-black/[0.04] dark:hover:bg-white/5 hover:text-[var(--docs-heading-fg)]'
      )}
    >
      <HiDocumentText
        aria-hidden="true"
        className={cn(
          'w-3.5 h-3.5 shrink-0',
          isSelected ? 'text-accent-text' : 'text-[var(--docs-muted-fg)]'
        )}
      />
      <span className="truncate">{file.title}</span>
    </button>
  );
}
