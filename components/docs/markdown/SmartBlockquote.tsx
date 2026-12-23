'use client';

import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  HiBookmark,
  HiChevronRight,
  HiCodeBracket,
  HiExclamationTriangle,
  HiInformationCircle,
  HiLightBulb,
  HiQueueList,
  HiShieldExclamation,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import type { AstPositionNode } from '@/lib/docs/markdown-pipeline';

export const PROSE_MEASURE = 'max-w-[var(--reader-prose-max,72ch)]';

export type CalloutKind =
  | 'NOTE'
  | 'TIP'
  | 'IMPORTANT'
  | 'WARNING'
  | 'CAUTION'
  | 'INFO'
  | 'EXAMPLE'
  | 'SUMMARY';

export const CALLOUT_META: Record<
  CalloutKind,
  {
    readonly label: string;
    readonly Icon: typeof HiInformationCircle;
    readonly containerClass: string;
    readonly headerClass: string;
  }
> = {
  NOTE: {
    label: 'Note',
    Icon: HiInformationCircle,
    containerClass:
      'border-blue-500/40 bg-blue-500/[0.05] dark:bg-blue-400/[0.07]',
    headerClass: 'text-blue-700 dark:text-blue-300',
  },
  INFO: {
    label: 'Info',
    Icon: HiInformationCircle,
    containerClass:
      'border-sky-500/40 bg-sky-500/[0.05] dark:bg-sky-400/[0.07]',
    headerClass: 'text-sky-700 dark:text-sky-300',
  },
  SUMMARY: {
    label: 'Summary',
    Icon: HiQueueList,
    containerClass:
      'border-cyan-600/40 bg-cyan-500/[0.05] dark:bg-cyan-400/[0.07]',
    headerClass: 'text-cyan-800 dark:text-cyan-300',
  },
  TIP: {
    label: 'Tip',
    Icon: HiLightBulb,
    containerClass:
      'border-emerald-500/40 bg-emerald-500/[0.05] dark:bg-emerald-400/[0.07]',
    headerClass: 'text-emerald-700 dark:text-emerald-300',
  },
  EXAMPLE: {
    label: 'Example',
    Icon: HiCodeBracket,
    containerClass:
      'border-slate-400/45 dark:border-slate-500/40 bg-slate-500/[0.05] dark:bg-slate-400/[0.07]',
    headerClass: 'text-slate-700 dark:text-slate-300',
  },
  IMPORTANT: {
    label: 'Important',
    Icon: HiBookmark,
    containerClass: 'border-accent/45 bg-accent/[0.05] dark:bg-accent/[0.07]',
    headerClass: 'text-accent-text',
  },
  WARNING: {
    label: 'Warning',
    Icon: HiExclamationTriangle,
    containerClass:
      'border-amber-500/45 bg-amber-500/[0.06] dark:bg-amber-400/[0.08]',
    headerClass: 'text-amber-800 dark:text-amber-300',
  },
  CAUTION: {
    label: 'Caution',
    Icon: HiShieldExclamation,
    containerClass:
      'border-rose-500/45 bg-rose-500/[0.06] dark:bg-rose-400/[0.08]',
    headerClass: 'text-rose-700 dark:text-rose-300',
  },
};

const CALLOUT_HEADER_RE =
  /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|INFO|EXAMPLE|SUMMARY)\]([+-])?(?:[ \t]+([^\n]*))?(?:\n([\s\S]*))?$/i;

function stripCalloutPrefixFromParagraph(
  paragraphEl: ReactElement<{ children?: ReactNode }>
): {
  kind: CalloutKind;
  fold: '' | '+' | '-';
  customTitle: string;
  remainingParagraph: ReactNode | null;
} | null {
  const childArr = Children.toArray(paragraphEl.props.children);
  const first = childArr[0];
  if (typeof first !== 'string') return null;

  const match = CALLOUT_HEADER_RE.exec(first);
  if (!match) return null;

  const kind = match[1].toUpperCase() as CalloutKind;
  const fold = (match[2] ?? '') as '' | '+' | '-';
  const customTitle = (match[3] ?? '').trim();
  const restOfFirstString = match[4] ?? '';

  const nextChildren: ReactNode[] = [];
  if (restOfFirstString.trim().length > 0) {
    nextChildren.push(restOfFirstString);
  }
  for (let i = 1; i < childArr.length; i++) {
    const item = childArr[i];
    if (
      nextChildren.length === 0 &&
      typeof item === 'string' &&
      item.trim() === ''
    ) {
      continue;
    }
    if (
      nextChildren.length === 0 &&
      isValidElement(item) &&
      item.type === 'br'
    ) {
      continue;
    }
    nextChildren.push(item);
  }

  return {
    kind,
    fold,
    customTitle,
    remainingParagraph:
      nextChildren.length > 0
        ? cloneElement(paragraphEl, { key: 'callout-first-p' }, nextChildren)
        : null,
  };
}

export function SmartBlockquote({
  node,
  children,
}: {
  readonly node?: AstPositionNode;
  readonly children?: ReactNode;
}) {
  const startLine = node?.position?.start?.line;
  const endLine = node?.position?.end?.line;
  const nodes = Children.toArray(children).filter(
    (n) => !(typeof n === 'string' && n.trim() === '')
  );
  const firstNode = nodes[0];

  if (isValidElement<{ children?: ReactNode }>(firstNode)) {
    const parsed = stripCalloutPrefixFromParagraph(firstNode);
    if (parsed) {
      const meta = CALLOUT_META[parsed.kind];
      const Icon = meta.Icon;
      const title = parsed.customTitle || meta.label;
      const bodyNodes = [
        ...(parsed.remainingParagraph ? [parsed.remainingParagraph] : []),
        ...nodes.slice(1),
      ];

      if (parsed.fold === '+' || parsed.fold === '-') {
        return (
          <details
            open={parsed.fold === '+'}
            data-source-line={startLine}
            data-source-end-line={endLine}
            className={cn(
              PROSE_MEASURE,
              'group/callout my-5 rounded-xl border border-l-4 px-4 py-3',
              meta.containerClass
            )}
          >
            <summary
              className={cn(
                'flex items-center gap-2 cursor-pointer select-none font-sans text-[13px] font-semibold list-none [&::-webkit-details-marker]:hidden rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                meta.headerClass
              )}
            >
              <Icon aria-hidden="true" className="w-4 h-4 shrink-0" />
              <span className="flex-1">{title}</span>
              <HiChevronRight
                aria-hidden="true"
                className="w-3.5 h-3.5 shrink-0 transition-transform duration-150 group-open/callout:rotate-90"
              />
            </summary>
            {bodyNodes.length > 0 && (
              <div className="mt-2.5 [&>p:last-child]:mb-0">{bodyNodes}</div>
            )}
          </details>
        );
      }

      return (
        <aside
          aria-label={title}
          data-source-line={startLine}
          data-source-end-line={endLine}
          className={cn(
            PROSE_MEASURE,
            'my-5 rounded-xl border border-l-4 px-4 py-3.5',
            meta.containerClass
          )}
        >
          <div
            className={cn(
              'flex items-center gap-2 font-sans text-[13px] font-semibold mb-1.5',
              meta.headerClass
            )}
          >
            <Icon aria-hidden="true" className="w-4 h-4 shrink-0" />
            <span>{title}</span>
          </div>
          {bodyNodes.length > 0 && (
            <div className="[&>p:last-child]:mb-0">{bodyNodes}</div>
          )}
        </aside>
      );
    }
  }

  return (
    <blockquote
      data-source-line={startLine}
      data-source-end-line={endLine}
      className={cn(
        PROSE_MEASURE,
        'border-l-[3px] border-accent bg-accent/[0.045] dark:bg-accent/[0.06] rounded-r-xl py-3 px-4 my-5 text-[var(--docs-body-fg)] [&>p:last-child]:mb-0'
      )}
    >
      {children}
    </blockquote>
  );
}
