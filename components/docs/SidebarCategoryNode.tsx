'use client';

import {
  memo,
  useRef,
  useEffect,
  type PointerEvent as ReactPointerEvent,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  HiChevronDown,
  HiChevronRight,
  HiFolder,
  HiFolderOpen,
  HiStar,
  HiOutlineStar,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import type { InterviewMetaCategory } from '@/types';
import { highlightMatches } from '@/lib/docs';
import {
  TOOLTIP_COLD_OPEN_MS,
  TOOLTIP_FOCUS_OPEN_MS,
} from '@/lib/docs/hooks/useSidebarTooltip';
import { SidebarItem } from './SidebarItem';

export interface SidebarCategoryNodeProps {
  readonly category: InterviewMetaCategory;
  readonly section: 'pinned' | 'main';
  readonly instanceId: string;
  readonly currentVault: string;
  readonly isExpanded: boolean;
  readonly isHighlighted: boolean;
  readonly selectedSlug: string;
  readonly splitSlug: string | null;
  readonly openTabs?: ReadonlySet<string>;
  readonly canShowSplit: boolean;
  readonly highlightTokens: readonly string[];
  readonly contentOnlyMatchSlugs: ReadonlySet<string> | null;
  readonly locateTrigger: number;
  readonly locatePulseSlug: string | null;
  readonly activeFocusKey: string | null;
  readonly activeTooltipNodeKey: string | null;
  readonly activeTooltipId: string | undefined;
  readonly onToggleCategory: (categoryName: string) => void;
  readonly onToggleHighlightFolder: (
    categoryName: string,
    e?: ReactMouseEvent
  ) => void;
  readonly onSelect: (slug: string, options?: { split?: boolean }) => void;
  readonly onToggleSplit?: (slug: string) => void;
  readonly onTreeFocus: (nodeKey: string) => void;
  readonly onTreeKeyDown: (
    nodeKey: string,
    e: ReactKeyboardEvent<HTMLButtonElement>
  ) => void;
  readonly onRegisterRef: (
    nodeKey: string,
    el: HTMLButtonElement | null
  ) => void;
  readonly onScheduleTooltip: (
    nodeKey: string,
    anchorEl: HTMLElement,
    labelEl: HTMLSpanElement | null,
    title: string,
    subtitle: string | undefined,
    delayMs: number
  ) => void;
  readonly onScheduleCloseTooltip: () => void;
  readonly onDismissTooltip: (resetWarm?: boolean) => void;
}

export const SidebarCategoryNode = memo(function SidebarCategoryNode({
  category,
  section,
  instanceId,
  currentVault,
  isExpanded,
  isHighlighted,
  selectedSlug,
  splitSlug,
  openTabs,
  canShowSplit,
  highlightTokens,
  contentOnlyMatchSlugs,
  locateTrigger,
  locatePulseSlug,
  activeFocusKey,
  activeTooltipNodeKey,
  activeTooltipId,
  onToggleCategory,
  onToggleHighlightFolder,
  onSelect,
  onToggleSplit,
  onTreeFocus,
  onTreeKeyDown,
  onRegisterRef,
  onScheduleTooltip,
  onScheduleCloseTooltip,
  onDismissTooltip,
}: SidebarCategoryNodeProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  const folderKey = `${section}:folder:${category.name}`;
  const groupId = `${instanceId}-${section}-group-${category.name}`;
  const hasSelected = category.files.some((f) => f.slug === selectedSlug);
  const folderSubtitle = `${category.files.length} doc${category.files.length === 1 ? '' : 's'}`;

  useEffect(() => {
    onRegisterRef(folderKey, buttonRef.current);
    return () => onRegisterRef(folderKey, null);
  }, [folderKey, onRegisterRef]);

  return (
    <div className="group/folder">
      <div
        className={cn(
          'group/row w-full px-2 py-2 lg:py-1.5 rounded-md border flex items-center gap-1.5 transition-colors duration-150',
          'text-xs font-medium',
          isHighlighted
            ? hasSelected
              ? 'bg-amber-500/15 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300 font-semibold border-amber-500/35 dark:border-amber-400/30'
              : 'bg-amber-500/8 dark:bg-amber-400/8 text-amber-900 dark:text-amber-200 border-amber-500/25 dark:border-amber-400/20 hover:bg-amber-500/15 dark:hover:bg-amber-400/15'
            : hasSelected
              ? 'border-transparent text-accent-text font-semibold bg-accent/[0.06]'
              : 'border-transparent text-[var(--docs-body-fg)] hover:text-[var(--docs-heading-fg)] hover:bg-black/[0.04] dark:hover:bg-white/5'
        )}
      >
        <button
          ref={buttonRef}
          type="button"
          role="treeitem"
          tabIndex={activeFocusKey === folderKey ? 0 : -1}
          aria-level={1}
          aria-selected={false}
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? groupId : undefined}
          aria-describedby={
            activeTooltipNodeKey === folderKey ? activeTooltipId : undefined
          }
          onClick={() => onToggleCategory(category.name)}
          onKeyDown={(e) => onTreeKeyDown(folderKey, e)}
          onPointerEnter={(e: ReactPointerEvent<HTMLButtonElement>) => {
            if (e.pointerType !== 'mouse') return;
            onScheduleTooltip(
              folderKey,
              e.currentTarget,
              labelRef.current,
              category.label,
              folderSubtitle,
              TOOLTIP_COLD_OPEN_MS
            );
          }}
          onPointerLeave={(e: ReactPointerEvent<HTMLButtonElement>) => {
            if (e.pointerType !== 'mouse') return;
            onScheduleCloseTooltip();
          }}
          onFocus={(e: ReactFocusEvent<HTMLButtonElement>) => {
            onTreeFocus(folderKey);
            if (!e.currentTarget.matches(':focus-visible')) return;
            onScheduleTooltip(
              folderKey,
              e.currentTarget,
              labelRef.current,
              category.label,
              folderSubtitle,
              TOOLTIP_FOCUS_OPEN_MS
            );
          }}
          onBlur={() => onDismissTooltip(false)}
          className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent rounded"
        >
          {isExpanded ? (
            <HiChevronDown
              aria-hidden="true"
              className="w-3.5 h-3.5 shrink-0 text-[var(--docs-muted-fg)]"
            />
          ) : (
            <HiChevronRight
              aria-hidden="true"
              className="w-3.5 h-3.5 shrink-0 text-[var(--docs-muted-fg)]"
            />
          )}
          {isExpanded ? (
            <HiFolderOpen
              aria-hidden="true"
              className={cn(
                'w-3.5 h-3.5 shrink-0',
                isHighlighted
                  ? 'text-amber-500 dark:text-amber-400'
                  : 'text-accent'
              )}
            />
          ) : (
            <HiFolder
              aria-hidden="true"
              className={cn(
                'w-3.5 h-3.5 shrink-0',
                isHighlighted
                  ? 'text-amber-500 dark:text-amber-400'
                  : 'text-[var(--docs-muted-fg)]'
              )}
            />
          )}
          <span ref={labelRef} className="truncate">
            {highlightTokens.length > 0
              ? highlightMatches(category.label, highlightTokens, {
                  variant: 'inline',
                })
              : category.label}
          </span>
        </button>

        {isHighlighted ? (
          <>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => onToggleHighlightFolder(category.name, e)}
              aria-pressed={true}
              aria-label={`Remove highlight from ${category.label}`}
              title="Unpin / remove folder highlight"
              className="p-1.5 lg:p-0.5 rounded cursor-pointer shrink-0 text-amber-500 dark:text-amber-400 hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <HiStar aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-mono tabular-nums font-normal text-[var(--docs-muted-fg)]/85 shrink-0 min-w-[16px] text-right">
              {category.files.length}
            </span>
          </>
        ) : (
          <div className="relative flex items-center justify-end shrink-0">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => onToggleHighlightFolder(category.name, e)}
              aria-pressed={false}
              aria-label={`Highlight ${category.label} folder`}
              title="Highlight & pin folder to top"
              className={cn(
                'p-1.5 lg:p-0.5 rounded cursor-pointer text-[var(--docs-muted-fg)] hover:text-amber-500 dark:hover:text-amber-400 transition-opacity',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:opacity-100',
                '[@media(hover:hover)]:absolute [@media(hover:hover)]:right-0 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/row:opacity-100 [@media(hover:hover)]:group-focus-within/row:opacity-100'
              )}
            >
              <HiOutlineStar aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
            <span
              className={cn(
                'text-[10px] font-mono tabular-nums font-normal text-[var(--docs-muted-fg)]/80 min-w-[16px] text-right transition-opacity',
                '[@media(hover:hover)]:group-hover/row:opacity-0 [@media(hover:hover)]:group-focus-within/row:opacity-0'
              )}
            >
              {category.files.length}
            </span>
          </div>
        )}
      </div>

      {isExpanded && (
        <div
          id={groupId}
          role="group"
          className={cn(
            'ml-3.5 mt-0.5 mb-1 space-y-0.5 border-l pl-1.5 transition-colors duration-150',
            isHighlighted
              ? 'border-amber-500/30 dark:border-amber-400/25 group-hover/folder:border-amber-500/55 dark:group-hover/folder:border-amber-400/50'
              : 'border-[var(--docs-border)] group-hover/folder:border-accent/40'
          )}
        >
          {category.files.map((file) => {
            const nodeKey = `${section}:file:${file.slug}`;
            return (
              <SidebarItem
                key={nodeKey}
                nodeKey={nodeKey}
                file={file}
                vaultName={currentVault}
                isSelected={file.slug === selectedSlug}
                isSplit={Boolean(splitSlug && file.slug === splitSlug)}
                isOpenTab={Boolean(openTabs?.has(file.slug))}
                canShowSplit={canShowSplit}
                highlightTokens={highlightTokens}
                matchedInContent={Boolean(
                  contentOnlyMatchSlugs?.has(file.slug)
                )}
                locateTrigger={locateTrigger}
                locatePulse={locatePulseSlug === file.slug}
                tabIndex={activeFocusKey === nodeKey ? 0 : -1}
                ariaLevel={2}
                describedById={
                  activeTooltipNodeKey === nodeKey ? activeTooltipId : undefined
                }
                onSelect={onSelect}
                onToggleSplit={onToggleSplit}
                onTreeFocus={onTreeFocus}
                onTreeKeyDown={onTreeKeyDown}
                onRegisterRef={onRegisterRef}
                onScheduleTooltip={onScheduleTooltip}
                onScheduleCloseTooltip={onScheduleCloseTooltip}
                onDismissTooltip={onDismissTooltip}
              />
            );
          })}
        </div>
      )}
    </div>
  );
});
