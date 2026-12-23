'use client';

import { HiCheck, HiLink } from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import {
  findHeadingBySlug,
  getPreferredScrollBehavior,
} from '@/lib/docs/markdown-utils';
import { useClipboardCopy } from '@/lib/docs/hooks/useClipboardCopy';

export function HeadingCopyAnchor({
  id,
  onSelectHash,
}: {
  readonly id: string;
  readonly onSelectHash?: (hash: string) => void;
}) {
  const { copied, copyText } = useClipboardCopy(1500);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const root = e.currentTarget.closest('article');
    const el = findHeadingBySlug(root, id);
    if (el) {
      el.scrollIntoView({
        behavior: getPreferredScrollBehavior(),
        block: 'start',
      });
    }
    onSelectHash?.(id);
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${window.location.pathname}${window.location.search}#${encodeURIComponent(id)}`;
      void copyText(url);
    }
  };

  return (
    <button
      type="button"
      data-docs-ui="true"
      onClick={handleClick}
      aria-label={copied ? 'Copied section link' : 'Copy link to section'}
      title="Copy link to this section"
      className={cn(
        'ml-1.5 inline-flex items-center justify-center align-middle w-11 h-11 -my-2 sm:my-0 sm:w-7 sm:h-7 rounded-md text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-accent/10 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-[opacity,color,background-color]',
        copied
          ? 'opacity-100 text-emerald-700 dark:text-emerald-400'
          : 'opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-55'
      )}
    >
      {copied ? (
        <HiCheck
          aria-hidden="true"
          className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400"
        />
      ) : (
        <HiLink aria-hidden="true" className="w-3.5 h-3.5" />
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? 'Copied section link' : ''}
      </span>
    </button>
  );
}
