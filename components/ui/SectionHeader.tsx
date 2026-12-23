'use client';

import { useState, useEffect } from 'react';
import { FiChevronDown } from 'react-icons/fi';
import { cn, isCJK } from '@/lib/utils';

interface SectionHeaderProps {
  tagline?: string;
  title: string;
  isExpanded: boolean;
  controlsId: string;
  onToggle: () => void;
}

function SectionHeader({
  tagline,
  title,
  isExpanded,
  controlsId,
  onToggle,
}: SectionHeaderProps) {
  const toggleLabel = isCJK(title)
    ? isExpanded
      ? `收起${title}`
      : `展开${title}`
    : isExpanded
      ? `Collapse ${title}`
      : `Expand ${title}`;

  return (
    <div
      className={cn(
        'pb-3.5 border-b border-gray-200/80 dark:border-white/10 [@media(hover:hover)]:hover:border-accent/50 transition-colors',
        isExpanded ? 'mb-6 md:mb-8' : 'mb-0'
      )}
    >
      <h2 className="m-0">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          aria-controls={controlsId}
          aria-label={toggleLabel}
          className="w-full min-h-11 sm:min-h-0 flex items-center justify-between gap-4 select-none group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 min-w-0 text-left">
            <span className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white tracking-[-0.025em] leading-tight text-balance transition-colors [@media(hover:hover)]:group-hover:text-accent-text">
              {title}
            </span>
            {tagline && (
              <span className="text-sm font-mono font-medium text-gray-500 dark:text-gray-400">
                {tagline}
              </span>
            )}
          </div>

          <span
            aria-hidden="true"
            className="w-11 h-11 sm:w-8 sm:h-8 rounded-lg border border-[var(--card-border)] bg-[var(--bg-card)] flex items-center justify-center text-gray-500 dark:text-gray-400 [@media(hover:hover)]:group-hover:border-accent/50 [@media(hover:hover)]:group-hover:text-accent-text transition-colors shrink-0"
          >
            <FiChevronDown
              className={cn(
                'w-4 h-4 transition-transform duration-200',
                !isExpanded && '-rotate-90'
              )}
            />
          </span>
        </button>
      </h2>
    </div>
  );
}

interface CollapsibleSectionProps {
  id: string;
  title: string;
  tagline?: string;
  defaultExpanded?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function CollapsibleSection({
  id,
  title,
  tagline,
  defaultExpanded = true,
  className,
  children,
}: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultExpanded);
  const panelId = `${id}-panel`;

  // Auto-expand when user navigates to this section via hash link (#experience, #skills, etc.)
  useEffect(() => {
    const expandIfTargeted = () => {
      if (window.location.hash === `#${id}`) {
        setIsOpen(true);
      }
    };

    expandIfTargeted();
    window.addEventListener('hashchange', expandIfTargeted);
    return () => window.removeEventListener('hashchange', expandIfTargeted);
  }, [id]);

  return (
    <section id={id} className={cn('scroll-mt-24 flex flex-col', className)}>
      <SectionHeader
        title={title}
        tagline={tagline}
        isExpanded={isOpen}
        controlsId={panelId}
        onToggle={() => setIsOpen((prev) => !prev)}
      />
      <div
        id={panelId}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        )}
      >
        <div className="overflow-hidden min-h-0" inert={!isOpen || undefined}>
          {children}
        </div>
      </div>
    </section>
  );
}
