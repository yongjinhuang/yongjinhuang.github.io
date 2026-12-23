'use client';

import {
  useId,
  useRef,
  useState,
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import type { IconType } from 'react-icons';
import {
  HiCpuChip,
  HiBolt,
  HiBookmark,
  HiCodeBracket,
  HiShieldCheck,
  HiBookOpen,
  HiChartBar,
  HiGlobeAlt,
  HiBeaker,
  HiCheckCircle,
  HiExclamationTriangle,
  HiRocketLaunch,
  HiClock,
  HiHeart,
  HiInformationCircle,
  HiLightBulb,
  HiChevronRight,
  HiArrowUpRight,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import {
  findHeadingBySlug,
  getPreferredScrollBehavior,
  resolveRelativeDocLink,
} from '@/lib/docs/markdown-utils';
import { DEFAULT_VAULT } from '@/lib/docs/vault-registry';
import {
  CALLOUT_META,
  PROSE_MEASURE,
  type CalloutKind,
} from './markdown/SmartBlockquote';

const CARD_ICONS: Readonly<Record<string, IconType>> = {
  cpu: HiCpuChip,
  bolt: HiBolt,
  sparkles: HiBookmark,
  bookmark: HiBookmark,
  code: HiCodeBracket,
  shield: HiShieldCheck,
  book: HiBookOpen,
  chart: HiChartBar,
  globe: HiGlobeAlt,
  beaker: HiBeaker,
  check: HiCheckCircle,
  warning: HiExclamationTriangle,
  rocket: HiRocketLaunch,
  clock: HiClock,
  heart: HiHeart,
  info: HiInformationCircle,
  tip: HiLightBulb,
};

interface TabItemProps {
  readonly title?: string;
  readonly label?: string;
  readonly children?: ReactNode;
}

export function DocTab({ children }: TabItemProps) {
  return <div className="[&>*:last-child]:mb-0">{children}</div>;
}

export function DocTabs({
  items,
  labels,
  defaultIndex,
  defaultindex,
  default: defaultProp,
  children,
}: {
  readonly items?: string;
  readonly labels?: string;
  readonly defaultIndex?: string | number;
  readonly defaultindex?: string | number;
  readonly default?: string | number;
  readonly children?: ReactNode;
}) {
  const parsedLabels = (items ?? labels ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const elementChildren = Children.toArray(children).filter(
    (c): c is ReactElement<TabItemProps> =>
      isValidElement<TabItemProps>(c) &&
      !(typeof c.type === 'string' && c.type === 'br')
  );

  const rawDefault = defaultIndex ?? defaultindex ?? defaultProp ?? 0;
  const initialIdx = Math.max(
    0,
    Math.min(Math.max(0, elementChildren.length - 1), Number(rawDefault) || 0)
  );
  const [activeIdx, setActiveIdx] = useState(initialIdx);
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  if (elementChildren.length === 0) return null;

  const safeIdx = Math.min(activeIdx, elementChildren.length - 1);
  const tabCount = elementChildren.length;

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % tabCount;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + tabCount) % tabCount;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = tabCount - 1;
    }
    if (nextIdx === null) return;
    e.preventDefault();
    setActiveIdx(nextIdx);
    tabRefs.current[nextIdx]?.focus();
  };

  return (
    <div className="my-5 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] overflow-hidden font-sans">
      <div
        role="tablist"
        data-docs-ui="true"
        className="flex items-center gap-1 px-2 pt-1.5 border-b border-[var(--docs-border)] bg-[var(--docs-chrome-bg)] overflow-x-auto scrollbar-thin"
      >
        {elementChildren.map((child, idx) => {
          const tabLabel =
            child.props.title ??
            child.props.label ??
            parsedLabels[idx] ??
            `Tab ${idx + 1}`;
          const active = idx === safeIdx;
          const tabId = `${baseId}-tab-${idx}`;
          const panelId = `${baseId}-panel-${idx}`;
          return (
            <button
              key={`${tabLabel}-${idx}`}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={panelId}
              tabIndex={active ? 0 : -1}
              onClick={() => setActiveIdx(idx)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={cn(
                'inline-flex items-center min-h-11 sm:min-h-0 px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-t-lg border-b-2 -mb-[1px] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                active
                  ? 'border-accent text-accent-text bg-[var(--docs-elevated-bg)]'
                  : 'border-transparent text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)]'
              )}
            >
              {tabLabel}
            </button>
          );
        })}
      </div>
      <div
        id={`${baseId}-panel-${safeIdx}`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${safeIdx}`}
        className="p-4 [&>*:last-child]:mb-0"
      >
        {elementChildren[safeIdx]}
      </div>
    </div>
  );
}

export function DocCards({
  cols = '2',
  children,
}: {
  readonly cols?: string | number;
  readonly children?: ReactNode;
}) {
  const n = Number(cols) || 2;
  const gridCols =
    n >= 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : n === 1
        ? 'grid-cols-1'
        : 'grid-cols-1 sm:grid-cols-2';

  return <div className={cn('my-5 grid gap-3.5', gridCols)}>{children}</div>;
}

export function DocCard({
  title,
  icon,
  badge,
  metric,
  href,
  children,
  fileCategory,
  vaultName = DEFAULT_VAULT,
  knownVaults,
  onFileSelect,
  onAnchorClick,
}: {
  readonly title?: string;
  readonly icon?: string;
  readonly badge?: string;
  readonly metric?: string;
  readonly href?: string;
  readonly children?: ReactNode;
  readonly fileCategory?: string;
  readonly vaultName?: string;
  readonly knownVaults?: readonly string[];
  readonly onFileSelect?: (
    slug: string,
    options?: { vault?: string; hash?: string }
  ) => void;
  readonly onAnchorClick?: (hash: string) => void;
}) {
  const Icon = icon ? CARD_ICONS[icon.toLowerCase()] : undefined;
  const resolved = href
    ? resolveRelativeDocLink(href, fileCategory, vaultName, knownVaults)
    : null;

  const inner = (
    <>
      <div className="flex items-start justify-between gap-2 mb-1.5 font-sans">
        <div className="flex items-center gap-2 min-w-0">
          {Icon && (
            <span className="w-7 h-7 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] text-[var(--docs-muted-fg)] group-hover/doccard:text-accent-text border border-[var(--docs-border)] flex items-center justify-center shrink-0 transition-colors">
              <Icon aria-hidden="true" className="w-4 h-4" />
            </span>
          )}
          {title && (
            <span className="text-sm font-semibold text-[var(--docs-heading-fg)] leading-snug">
              {title}
            </span>
          )}
        </div>
        {badge ? (
          <span className="px-2 py-0.5 rounded-full text-xs font-mono font-medium bg-black/[0.045] dark:bg-white/[0.07] text-[var(--docs-muted-fg)] border border-[var(--docs-border)] shrink-0">
            {badge}
          </span>
        ) : href ? (
          <HiArrowUpRight
            aria-hidden="true"
            className="w-3.5 h-3.5 text-[var(--docs-muted-fg)] group-hover/doccard:text-accent-text shrink-0 mt-0.5 transition-colors"
          />
        ) : null}
      </div>

      {metric && (
        <div className="text-xl font-bold font-mono tabular-nums text-[var(--docs-heading-fg)] mb-1.5">
          {metric}
        </div>
      )}

      {children && (
        <div className="text-[13.5px] leading-relaxed text-[var(--docs-body-fg)] [&>p]:text-[13.5px] [&>p]:mb-2 [&>*:last-child]:mb-0">
          {children}
        </div>
      )}
    </>
  );

  const cardClasses =
    'group/doccard block w-full text-left p-4 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] transition-colors';
  const interactiveCardClasses =
    'no-underline hover:border-accent/55 hover:bg-accent/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer';

  if (resolved?.kind === 'doc') {
    const docHref = `/docs?${resolved.vault !== DEFAULT_VAULT ? `vault=${encodeURIComponent(resolved.vault)}&` : ''}file=${encodeURIComponent(resolved.slug)}${resolved.hash ? `#${encodeURIComponent(resolved.hash)}` : ''}`;
    return (
      <a
        href={docHref}
        data-doc-link-vault={resolved.vault}
        data-doc-link-slug={resolved.slug}
        data-doc-link-hash={resolved.hash || undefined}
        onClick={(e) => {
          if (
            !onFileSelect ||
            e.defaultPrevented ||
            e.button !== 0 ||
            e.metaKey ||
            e.ctrlKey ||
            e.shiftKey ||
            e.altKey
          ) {
            return;
          }
          e.preventDefault();
          onFileSelect(resolved.slug, {
            vault: resolved.vault,
            hash: resolved.hash || undefined,
          });
        }}
        className={cn(cardClasses, interactiveCardClasses)}
      >
        {inner}
      </a>
    );
  }

  if (resolved?.kind === 'anchor') {
    return (
      <a
        href={`#${encodeURIComponent(resolved.hash)}`}
        onClick={(e) => {
          e.preventDefault();
          const root = e.currentTarget.closest('article');
          const el = findHeadingBySlug(root, resolved.hash);
          el?.scrollIntoView({
            behavior: getPreferredScrollBehavior(),
            block: 'start',
          });
          onAnchorClick?.(resolved.hash);
        }}
        className={cn(cardClasses, interactiveCardClasses)}
      >
        {inner}
      </a>
    );
  }

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(cardClasses, interactiveCardClasses)}
      >
        {inner}
      </a>
    );
  }

  return <div className={cardClasses}>{inner}</div>;
}

export function DocSteps({ children }: { readonly children?: ReactNode }) {
  const items = Children.toArray(children).filter(
    (c) => !(typeof c === 'string' && c.trim() === '')
  );

  return (
    <div
      className={cn(
        PROSE_MEASURE,
        'my-6 space-y-4 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-px before:bg-[var(--docs-border)]'
      )}
    >
      {items.map((child, idx) => {
        const title = isValidElement<{ title?: string }>(child)
          ? child.props.title
          : undefined;
        const body = isValidElement<{ children?: ReactNode }>(child)
          ? child.props.children
          : child;
        return (
          <div key={idx} className="relative pl-10">
            <span
              aria-hidden="true"
              className="absolute left-0 top-0.5 w-7 h-7 rounded-full bg-[var(--docs-elevated-bg)] border border-accent text-accent-text font-mono text-xs font-bold flex items-center justify-center tabular-nums"
            >
              {idx + 1}
            </span>
            {title && (
              <div className="font-sans text-sm font-bold text-[var(--docs-heading-fg)] mb-1">
                {title}
              </div>
            )}
            <div className="text-[var(--docs-body-fg)] [&>*:last-child]:mb-0">
              {body}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DocStep({
  children,
}: {
  readonly title?: string;
  readonly children?: ReactNode;
}) {
  return <>{children}</>;
}

export function DocAccordion({
  title = 'Details',
  open,
  children,
}: {
  readonly title?: string;
  readonly open?: boolean | string;
  readonly children?: ReactNode;
}) {
  const defaultOpen = open === true || open === '' || open === 'true';
  return (
    <details
      open={defaultOpen}
      className={cn(
        PROSE_MEASURE,
        'group/acc my-4 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] px-4 py-3'
      )}
    >
      <summary className="flex items-center justify-between gap-2 min-h-11 sm:min-h-0 cursor-pointer select-none font-sans text-sm font-semibold text-[var(--docs-heading-fg)] list-none [&::-webkit-details-marker]:hidden rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        <span>{title}</span>
        <HiChevronRight
          aria-hidden="true"
          className="w-4 h-4 text-[var(--docs-muted-fg)] shrink-0 transition-transform duration-150 group-open/acc:rotate-90"
        />
      </summary>
      <div className="mt-3 pt-2.5 border-t border-[var(--docs-border)] text-[var(--docs-body-fg)] [&>*:last-child]:mb-0">
        {children}
      </div>
    </details>
  );
}

export function DocBadge({
  variant = 'accent',
  children,
}: {
  readonly variant?: string;
  readonly children?: ReactNode;
}) {
  const v = variant.toLowerCase();
  const variantClass =
    v === 'success' || v === 'green'
      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
      : v === 'warning' || v === 'amber'
        ? 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30'
        : v === 'danger' || v === 'red'
          ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30'
          : v === 'neutral'
            ? 'bg-black/[0.05] dark:bg-white/10 text-[var(--docs-muted-fg)] border-[var(--docs-border)]'
            : 'bg-accent/12 text-accent-text border-accent/30';

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-sans font-semibold border align-middle',
        variantClass
      )}
    >
      {children}
    </span>
  );
}

export function DocCalloutTag({
  type = 'note',
  title,
  children,
}: {
  readonly type?: string;
  readonly title?: string;
  readonly children?: ReactNode;
}) {
  const normalized = type.trim().toUpperCase();
  const kind: CalloutKind =
    normalized === 'DANGER'
      ? 'CAUTION'
      : normalized in CALLOUT_META
        ? (normalized as CalloutKind)
        : 'NOTE';
  const meta = CALLOUT_META[kind];
  const Icon = meta.Icon;
  const heading = title || meta.label;

  return (
    <aside
      aria-label={heading}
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
        <span>{heading}</span>
      </div>
      <div className="[&>*:last-child]:mb-0">{children}</div>
    </aside>
  );
}

export function DocColumns({
  cols = '2',
  children,
}: {
  readonly cols?: string | number;
  readonly children?: ReactNode;
}) {
  const n = Number(cols) || 2;
  return (
    <div
      className={cn(
        'my-5 grid gap-4 items-start',
        n >= 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'
      )}
    >
      {children}
    </div>
  );
}
