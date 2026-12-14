'use client';

import {
  memo,
  useMemo,
  useState,
  useEffect,
  useRef,
  useCallback,
  isValidElement,
  Children,
  cloneElement,
  type ComponentProps,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import {
  HiChevronLeft,
  HiChevronRight,
  HiLink,
  HiCheck,
  HiClock,
  HiXMark,
  HiArrowPath,
  HiInformationCircle,
  HiLightBulb,
  HiSparkles,
  HiExclamationTriangle,
  HiShieldExclamation,
  HiClipboardDocument,
  HiArrowsPointingOut,
  HiMagnifyingGlassPlus,
  HiMagnifyingGlassMinus,
  HiBookOpen,
} from 'react-icons/hi2';
import 'katex/dist/katex.min.css';
import './hljs-themes.css';
import { cn } from '@/lib/utils';
import type { FolderGlossary, InterviewFileMeta } from '@/types';
import * as md from '@/lib/docs';
import type { CodeThemeId } from '@/lib/docs/code-themes';
import {
  DEFAULT_READER_APPEARANCE,
  FONT_SIZE_META,
  LINE_WIDTH_META,
  type ReaderAppearancePrefs,
} from './ReaderAppearancePicker';
import { CodeBlock } from './CodeBlock';
import { MermaidDiagram } from './MermaidDiagram';
import { HtmlSandboxPreview } from './HtmlSandboxPreview';
import {
  DocTabs,
  DocTab,
  DocCards,
  DocCard,
  DocSteps,
  DocStep,
  DocAccordion,
  DocBadge,
  DocCalloutTag,
  DocColumns,
} from './RichMarkdownWidgets';

interface MathAstNode {
  type?: string;
  value?: string;
  meta?: string;
  position?: {
    start?: { offset?: number };
    end?: { offset?: number };
  };
  data?: {
    hProperties?: Record<string, unknown>;
    hChildren?: Array<{ type?: string; value?: string }>;
  };
  children?: MathAstNode[];
}

function remarkMathAndCodeMeta() {
  const walk = (node: MathAstNode) => {
    if (node.type === 'code' && typeof node.meta === 'string' && node.meta) {
      node.data ??= {};
      node.data.hProperties ??= {};
      node.data.hProperties['data-meta'] = node.meta;
    }

    if (
      (node.type === 'math' || node.type === 'inlineMath') &&
      typeof node.value === 'string'
    ) {
      const rawLen = node.value.length;
      const spanLen =
        (node.position?.end?.offset ?? 0) - (node.position?.start?.offset ?? 0);
      const isDisplay = node.type === 'math' || spanLen - rawLen >= 4;

      if (node.value.includes(md.ESCAPED_DOLLAR_TOKEN)) {
        node.value = node.value.replaceAll(md.ESCAPED_DOLLAR_TOKEN, '\\$');
        if (node.data?.hChildren?.[0]?.type === 'text') {
          node.data.hChildren[0].value = node.value;
        }
      }

      if (isDisplay && node.data?.hProperties) {
        node.data.hProperties.className = ['language-math', 'math-display'];
      }
    }
    node.children?.forEach(walk);
  };

  return (tree: MathAstNode) => {
    walk(tree);
  };
}

const CUSTOM_COMPONENT_TAGS = [
  'tabs',
  'tab',
  'doc-tabs',
  'doc-tab',
  'cards',
  'card',
  'doc-cards',
  'doc-card',
  'steps',
  'step',
  'doc-steps',
  'doc-step',
  'callout',
  'doc-callout',
  'accordion',
  'doc-accordion',
  'badge',
  'doc-badge',
  'columns',
  'doc-columns',
] as const;

const RICH_HTML_TAGS = [
  'section',
  'article',
  'aside',
  'header',
  'footer',
  'nav',
  'figure',
  'figcaption',
  'mark',
  'abbr',
  'dfn',
  'time',
  'small',
  'u',
  'wbr',
  'video',
  'audio',
  'source',
  'svg',
  'g',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'defs',
  'marker',
] as const;

const DOCS_SANITIZE_SCHEMA = {
  ...defaultSchema,
  clobberPrefix: '',
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    ...RICH_HTML_TAGS,
    ...CUSTOM_COMPONENT_TAGS,
  ],
  attributes: {
    ...defaultSchema.attributes,
    '*': [
      ...(defaultSchema.attributes?.['*'] ?? []),
      'className',
      'id',
      'title',
      'role',
      'ariaLabel',
      'ariaHidden',
      'data*',
      'align',
    ],
    code: [
      ...(defaultSchema.attributes?.code ?? []),
      ['className', /^language-./, 'math-inline', 'math-display'],
      'dataMeta',
      'data*',
    ],
    svg: [
      'viewBox',
      'width',
      'height',
      'fill',
      'stroke',
      'strokeWidth',
      'xmlns',
    ],
    path: [
      'd',
      'fill',
      'stroke',
      'strokeWidth',
      'strokeLinecap',
      'strokeLinejoin',
    ],
    rect: [
      'x',
      'y',
      'width',
      'height',
      'rx',
      'ry',
      'fill',
      'stroke',
      'strokeWidth',
    ],
    circle: ['cx', 'cy', 'r', 'fill', 'stroke', 'strokeWidth'],
    ellipse: ['cx', 'cy', 'rx', 'ry', 'fill', 'stroke', 'strokeWidth'],
    line: [
      'x1',
      'y1',
      'x2',
      'y2',
      'stroke',
      'strokeWidth',
      'strokeDasharray',
      'markerEnd',
    ],
    polyline: ['points', 'fill', 'stroke', 'strokeWidth'],
    polygon: ['points', 'fill', 'stroke', 'strokeWidth'],
    text: [
      'x',
      'y',
      'dx',
      'dy',
      'fontSize',
      'fontWeight',
      'textAnchor',
      'fill',
    ],
    marker: [
      'id',
      'viewBox',
      'refX',
      'refY',
      'markerWidth',
      'markerHeight',
      'orient',
    ],
    video: [
      'src',
      'controls',
      'loop',
      'muted',
      'playsInline',
      'poster',
      'width',
      'height',
    ],
    audio: ['src', 'controls', 'loop', 'preload'],
    source: ['src', 'type'],
    tabs: ['items', 'labels', 'default', 'defaultIndex'],
    'doc-tabs': ['items', 'labels', 'default', 'defaultIndex'],
    tab: ['title', 'label'],
    'doc-tab': ['title', 'label'],
    cards: ['cols'],
    'doc-cards': ['cols'],
    card: ['title', 'icon', 'badge', 'metric', 'href'],
    'doc-card': ['title', 'icon', 'badge', 'metric', 'href'],
    steps: [],
    'doc-steps': [],
    step: ['title'],
    'doc-step': ['title'],
    callout: ['type', 'title'],
    'doc-callout': ['type', 'title'],
    accordion: ['title', 'open'],
    'doc-accordion': ['title', 'open'],
    badge: ['variant'],
    'doc-badge': ['variant'],
    columns: ['cols'],
    'doc-columns': ['cols'],
  },
};

type RemarkPlugins = ComponentProps<typeof ReactMarkdown>['remarkPlugins'];
type RehypePlugins = ComponentProps<typeof ReactMarkdown>['rehypePlugins'];

const REMARK_PLUGINS: RemarkPlugins = [
  remarkGfm,
  remarkMath,
  remarkMathAndCodeMeta,
];
const REHYPE_PLUGINS: RehypePlugins = [
  rehypeRaw,
  [rehypeSanitize, DOCS_SANITIZE_SCHEMA],
  [rehypeKatex, { strict: false }],
  [rehypeHighlight, { ignoreMissing: true }],
];

type CodeChildProps = {
  className?: string;
  'data-meta'?: string;
  children?: ReactNode;
};
type AstPositionNode = {
  position?: {
    start?: { line?: number };
    end?: { line?: number };
  };
};
type HeadingProps = {
  node?: AstPositionNode;
  className?: string;
  children?: ReactNode;
};

const PROSE_MEASURE = 'max-w-[var(--reader-prose-max,72ch)]';

const HEADING_CLASSES = {
  h1: `${PROSE_MEASURE} text-2xl sm:text-[1.95rem] sm:leading-[1.22] font-extrabold text-[var(--docs-heading-fg)] tracking-tight text-balance break-words mb-6 scroll-mt-6`,
  h2: `group ${PROSE_MEASURE} text-xl sm:text-[1.45rem] sm:leading-[1.3] font-bold mt-11 mb-4 border-b border-[var(--docs-border)] pb-2.5 text-[var(--docs-heading-fg)] tracking-tight text-balance break-words scroll-mt-6`,
  h3: `group ${PROSE_MEASURE} text-lg sm:text-[1.2rem] sm:leading-[1.35] font-bold mt-7 mb-3 text-[var(--docs-heading-fg)] tracking-tight text-balance break-words scroll-mt-6`,
  h4: `group ${PROSE_MEASURE} text-base sm:text-[1.05rem] font-bold mt-5 mb-2 text-[var(--docs-heading-fg)] text-balance break-words scroll-mt-6`,
  h5: `group ${PROSE_MEASURE} text-[0.95em] font-bold mt-4 mb-1.5 text-[var(--docs-heading-fg)] text-balance break-words scroll-mt-6`,
  h6: `group ${PROSE_MEASURE} text-[0.85em] font-bold uppercase tracking-wider mt-4 mb-1.5 text-[var(--docs-muted-fg)] text-balance break-words scroll-mt-6`,
} as const;

const STYLED_TAGS = {
  p: `${PROSE_MEASURE} mb-4 text-[length:var(--reader-font-size,16px)] leading-[var(--reader-leading,1.75)] text-[var(--docs-body-fg)] text-pretty break-words`,
  ul: `${PROSE_MEASURE} list-disc pl-5 sm:pl-6 mb-4 space-y-1.5 text-[length:var(--reader-font-size,16px)] leading-[var(--reader-leading,1.75)] [&.contains-task-list]:list-none [&.contains-task-list]:pl-1 [&_ul]:my-1.5 [&_ul]:list-[circle] [&_ul_ul]:list-[square] [&_ol]:my-1.5`,
  ol: `${PROSE_MEASURE} list-decimal pl-5 sm:pl-6 mb-4 space-y-1.5 text-[length:var(--reader-font-size,16px)] leading-[var(--reader-leading,1.75)] marker:font-semibold marker:tabular-nums [&_ol]:my-1.5 [&_ul]:my-1.5`,
  li: 'text-[var(--docs-body-fg)] marker:text-accent-text leading-[var(--reader-leading,1.75)] text-pretty break-words [&>p]:mb-1.5 [&>p:last-child]:mb-0 [&.task-list-item]:flex [&.task-list-item]:items-baseline [&.task-list-item]:gap-2',
  strong: 'font-bold text-[var(--docs-heading-fg)]',
  del: 'text-[var(--docs-muted-fg)] line-through decoration-current/60',
  kbd: 'px-1.5 py-0.5 text-[0.8em] font-sans font-semibold rounded-md bg-black/[0.05] dark:bg-white/[0.09] border border-b-2 border-[var(--docs-border)] text-[var(--docs-heading-fg)]',
  thead: 'bg-black/[0.035] dark:bg-white/[0.045]',
  tr: 'even:bg-black/[0.015] dark:even:bg-white/[0.018] hover:bg-accent/[0.045] transition-colors',
} as const;

type CalloutKind =
  | 'NOTE'
  | 'TIP'
  | 'IMPORTANT'
  | 'WARNING'
  | 'CAUTION'
  | 'INFO'
  | 'EXAMPLE'
  | 'SUMMARY';

const CALLOUT_META: Record<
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
    Icon: HiSparkles,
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
    Icon: HiSparkles,
    containerClass:
      'border-violet-500/40 bg-violet-500/[0.05] dark:bg-violet-400/[0.07]',
    headerClass: 'text-violet-700 dark:text-violet-300',
  },
  IMPORTANT: {
    label: 'Important',
    Icon: HiSparkles,
    containerClass:
      'border-purple-500/40 bg-purple-500/[0.05] dark:bg-purple-400/[0.07]',
    headerClass: 'text-purple-700 dark:text-purple-300',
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

function SmartBlockquote({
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
                'flex items-center gap-2 cursor-pointer select-none font-sans text-sm font-bold list-none [&::-webkit-details-marker]:hidden',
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
              'flex items-center gap-2 font-sans text-xs font-bold uppercase tracking-wider mb-1.5',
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

function ScrollableTable({ children }: { readonly children?: ReactNode }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const [isWide, setIsWide] = useState(false);
  const [copiedTsv, setCopiedTsv] = useState(false);
  const [expandedModal, setExpandedModal] = useState(false);

  const updateShadows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setCanLeft(left);
    setCanRight(right);
    const colCount =
      tableRef.current?.querySelector('tr')?.children.length ?? 0;
    setIsWide(left || right || colCount >= 5);
  }, []);

  useEffect(() => {
    updateShadows();
    const el = scrollerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateShadows);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateShadows]);

  useEffect(() => {
    if (!expandedModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expandedModal]);

  const handleCopyTsv = useCallback(async () => {
    const table = tableRef.current;
    if (!table) return;
    const rows = Array.from(table.querySelectorAll('tr')).map((tr) =>
      Array.from(tr.querySelectorAll('th, td'))
        .map((cell) => (cell.textContent ?? '').replace(/\s+/g, ' ').trim())
        .join('\t')
    );
    try {
      await navigator.clipboard.writeText(rows.join('\n'));
      setCopiedTsv(true);
      setTimeout(() => setCopiedTsv(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  }, []);

  return (
    <>
      <div className="relative my-5 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] overflow-hidden font-sans">
        {isWide && (
          <div
            data-docs-ui="true"
            className="flex items-center justify-between px-3 py-1 border-b border-[var(--docs-border)] bg-black/[0.025] dark:bg-white/[0.03] text-[11px] text-[var(--docs-muted-fg)]"
          >
            <span className="font-mono uppercase tracking-wider text-[10px] font-semibold">
              table
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleCopyTsv}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                title="Copy table as TSV (paste into Sheets, Excel, or Notion)"
              >
                {copiedTsv ? (
                  <>
                    <HiCheck
                      aria-hidden="true"
                      className="w-3 h-3 text-emerald-500"
                    />
                    <span className="text-emerald-500">Copied</span>
                  </>
                ) : (
                  <>
                    <HiClipboardDocument
                      aria-hidden="true"
                      className="w-3 h-3"
                    />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setExpandedModal(true)}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                title="Expand table fullscreen"
                aria-label="Expand table fullscreen"
              >
                <HiArrowsPointingOut aria-hidden="true" className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
        <div className="relative">
          {canLeft && (
            <div
              aria-hidden="true"
              data-docs-ui="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-5 z-10 bg-gradient-to-r from-black/10 dark:from-black/45 to-transparent"
            />
          )}
          {canRight && (
            <div
              aria-hidden="true"
              data-docs-ui="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-6 z-10 bg-gradient-to-l from-black/10 dark:from-black/45 to-transparent"
            />
          )}
          <div
            ref={scrollerRef}
            onScroll={updateShadows}
            className="overflow-x-auto scrollbar-thin"
          >
            <table
              ref={tableRef}
              className="min-w-full border-collapse text-[13.5px] tabular-nums"
            >
              {children}
            </table>
          </div>
        </div>
      </div>

      {expandedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded table view"
          onClick={() => setExpandedModal(false)}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex flex-col p-3 sm:p-6 overscroll-contain font-sans"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 flex flex-col rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-canvas-bg)] text-[var(--docs-body-fg)] overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--docs-border)] bg-[var(--docs-chrome-bg)]">
              <span className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--docs-muted-fg)]">
                Expanded Table
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyTsv}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  {copiedTsv ? 'Copied TSV' : 'Copy TSV'}
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedModal(false)}
                  aria-label="Close expanded table"
                  className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                >
                  <HiXMark aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 sm:p-6 scrollbar-thin">
              <table className="min-w-full border-collapse text-sm tabular-nums">
                {children}
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function HeadingCopyAnchor({
  id,
  onSelectHash,
}: {
  readonly id: string;
  readonly onSelectHash?: (hash: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const root = e.currentTarget.closest('article');
    const el = md.findHeadingBySlug(root, id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    onSelectHash?.(id);
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${window.location.pathname}${window.location.search}#${encodeURIComponent(id)}`;
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        if (timerRef.current !== null) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setCopied(false);
          timerRef.current = null;
        }, 1500);
      } catch {
        // Ignore clipboard errors
      }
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
        'ml-1.5 inline-flex items-center justify-center align-middle w-7 h-7 rounded-md text-[var(--docs-muted-fg)] hover:text-accent-text hover:bg-accent/10 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-opacity',
        copied
          ? 'opacity-100 text-emerald-500'
          : 'opacity-0 group-hover:opacity-100'
      )}
    >
      {copied ? (
        <HiCheck aria-hidden="true" className="w-3.5 h-3.5 text-emerald-500" />
      ) : (
        <HiLink aria-hidden="true" className="w-3.5 h-3.5" />
      )}
    </button>
  );
}

const SOURCE_LINE_TAGS = new Set(['p', 'li', 'tr']);

const STATIC_TAG_COMPONENTS: Partial<Components> = {
  ...Object.fromEntries(
    (Object.keys(STYLED_TAGS) as Array<keyof typeof STYLED_TAGS>).map((Tag) => [
      Tag,
      ({
        node,
        children,
        className,
      }: {
        node?: AstPositionNode;
        children?: ReactNode;
        className?: string;
      }) => {
        const trackLine = SOURCE_LINE_TAGS.has(Tag);
        return (
          <Tag
            data-source-line={
              trackLine ? node?.position?.start?.line : undefined
            }
            data-source-end-line={
              trackLine ? node?.position?.end?.line : undefined
            }
            className={cn(STYLED_TAGS[Tag], className)}
          >
            {children}
          </Tag>
        );
      },
    ])
  ),
  blockquote: ({ node, children }) => (
    <SmartBlockquote node={node}>{children}</SmartBlockquote>
  ),
  th: ({ children, style, align, className }) => {
    const textAlignClass =
      align === 'center'
        ? 'text-center'
        : align === 'right'
          ? 'text-right'
          : !style?.textAlign
            ? 'text-left'
            : '';
    return (
      <th
        style={style}
        className={cn(
          'px-3.5 sm:px-4 py-2.5 min-w-[6rem] align-bottom leading-snug text-[13px] font-bold text-[var(--docs-heading-fg)] border-b-2 border-[var(--docs-border)]',
          textAlignClass,
          className
        )}
      >
        {children}
      </th>
    );
  },
  td: ({ children, style, align, className }) => {
    const textAlignClass =
      align === 'center'
        ? 'text-center'
        : align === 'right'
          ? 'text-right'
          : '';
    return (
      <td
        style={style}
        className={cn(
          'px-3.5 sm:px-4 py-2.5 align-top leading-relaxed text-[13.5px] text-[var(--docs-body-fg)] border-b border-[var(--docs-border)]',
          textAlignClass,
          className
        )}
      >
        {children}
      </td>
    );
  },
  code: ({ children, className }) =>
    className?.includes('hljs') || className?.includes('language-') ? (
      <code className={`${className} font-mono`}>{children}</code>
    ) : (
      <code className="bg-black/[0.045] dark:bg-white/[0.075] border border-black/[0.08] dark:border-white/[0.11] px-1.5 py-[1px] rounded-md text-[0.86em] font-mono font-medium text-[var(--docs-heading-fg)] [a_&]:text-current [font-variant-ligatures:none] break-words [overflow-wrap:anywhere]">
        {children}
      </code>
    ),
  hr: () => (
    <hr
      className={cn(
        PROSE_MEASURE,
        'border-[var(--docs-border)] my-8 [hr:has(+h2)&]:hidden'
      )}
    />
  ),
  input: (props) => {
    if (props.type === 'checkbox') {
      const checked = Boolean(props.checked);
      return (
        <span
          role="checkbox"
          aria-checked={checked}
          aria-label={checked ? 'Completed item' : 'Pending item'}
          className={cn(
            'inline-flex items-center justify-center w-4 h-4 rounded-[4px] border shrink-0 translate-y-[2px]',
            checked
              ? 'bg-accent border-accent text-[var(--accent-foreground,#000)]'
              : 'border-gray-300 dark:border-white/25 bg-transparent'
          )}
        >
          {checked && <HiCheck aria-hidden="true" className="w-3 h-3" />}
        </span>
      );
    }
    return (
      <input {...props} className="mr-2 accent-[var(--accent)]" disabled />
    );
  },
  table: ({ children }) => <ScrollableTable>{children}</ScrollableTable>,
  section: ({ children, className, ...rest }) => (
    <section
      {...rest}
      className={cn(
        className,
        'data-[footnotes]:mt-12 data-[footnotes]:pt-6 data-[footnotes]:border-t data-[footnotes]:border-[var(--docs-border)] data-[footnotes]:text-xs data-[footnotes]:text-[var(--docs-muted-fg)]'
      )}
    >
      {children}
    </section>
  ),
};

interface MarkdownComponentsConfig {
  readonly headingIdMap: ReadonlyMap<number, string>;
  readonly onFileSelect?: (
    slug: string,
    options?: { vault?: string; hash?: string }
  ) => void;
  readonly onAnchorClick?: (hash: string) => void;
  readonly onZoomImage?: (img: { src: string; alt: string }) => void;
  readonly fileCategory?: string;
  readonly vaultName: string;
  readonly knownVaults?: readonly string[];
  readonly codeWrap: boolean;
  readonly codeLineNumbers: boolean;
}

const LINK_CLASSES =
  'text-accent-text underline decoration-current/35 underline-offset-[3px] decoration-1 hover:decoration-current hover:decoration-[1.5px] cursor-pointer break-words [overflow-wrap:anywhere] transition-colors';

function createMarkdownComponents({
  headingIdMap,
  onFileSelect,
  onAnchorClick,
  onZoomImage,
  fileCategory,
  vaultName,
  knownVaults,
  codeWrap,
  codeLineNumbers,
}: MarkdownComponentsConfig): Components {
  const headings = Object.fromEntries(
    (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const).map((Tag) => [
      Tag,
      ({ node, className, children }: HeadingProps) => {
        const line = node?.position?.start?.line;
        const endLine = node?.position?.end?.line;
        const fallback = md.slugify(md.getTextContent(children)) || 'heading';
        const id = (line ? headingIdMap.get(line) : undefined) ?? fallback;
        const isSrOnly = className?.includes('sr-only');
        return (
          <Tag
            id={id}
            data-source-line={isSrOnly ? undefined : line}
            data-source-end-line={isSrOnly ? undefined : endLine}
            className={
              isSrOnly ? className : cn(HEADING_CLASSES[Tag], className)
            }
          >
            <span>{children}</span>
            {Tag !== 'h1' && !isSrOnly && (
              <HeadingCopyAnchor id={id} onSelectHash={onAnchorClick} />
            )}
          </Tag>
        );
      },
    ])
  );

  const cardRenderer = (props: {
    title?: string;
    icon?: string;
    badge?: string;
    metric?: string;
    href?: string;
    children?: ReactNode;
  }) => (
    <DocCard
      {...props}
      fileCategory={fileCategory}
      vaultName={vaultName}
      knownVaults={knownVaults}
      onFileSelect={onFileSelect}
      onAnchorClick={onAnchorClick}
    />
  );

  const customWidgets: Record<string, unknown> = {
    tabs: DocTabs,
    'doc-tabs': DocTabs,
    tab: DocTab,
    'doc-tab': DocTab,
    cards: DocCards,
    'doc-cards': DocCards,
    card: cardRenderer,
    'doc-card': cardRenderer,
    steps: DocSteps,
    'doc-steps': DocSteps,
    step: DocStep,
    'doc-step': DocStep,
    callout: DocCalloutTag,
    'doc-callout': DocCalloutTag,
    accordion: DocAccordion,
    'doc-accordion': DocAccordion,
    badge: DocBadge,
    'doc-badge': DocBadge,
    columns: DocColumns,
    'doc-columns': DocColumns,
  };

  return {
    ...STATIC_TAG_COMPONENTS,
    ...(customWidgets as Partial<Components>),
    ...headings,
    pre: ({ children }) => {
      const child = Array.isArray(children) ? children[0] : children;
      const el = isValidElement<CodeChildProps>(child) ? child : null;
      const cls = el?.props.className || '';
      const meta = el?.props['data-meta'] || '';
      const rawCode = md.getTextContent(el ? el.props.children : children);
      if (/language-(mermaid|sequence|flowchart|graph)/.test(cls)) {
        return <MermaidDiagram chart={rawCode} />;
      }
      const language = /language-([\w-]+)/.exec(cls)?.[1] ?? '';
      const lowerLang = language.toLowerCase();
      const isLiveHtml =
        lowerLang === 'html-preview' ||
        lowerLang === 'html-live' ||
        (lowerLang === 'html' && /\b(preview|live)\b/i.test(meta));

      if (isLiveHtml) {
        const titleMatch = /\btitle=(?:"([^"]+)"|'([^']+)')/.exec(meta);
        const customTitle = titleMatch?.[1] ?? titleMatch?.[2];
        return (
          <HtmlSandboxPreview
            html={rawCode}
            title={customTitle}
            onNavigateRelativeHref={(href) => {
              const resolved = md.resolveRelativeDocLink(
                href,
                fileCategory,
                vaultName,
                knownVaults
              );
              if (resolved?.kind === 'doc') {
                onFileSelect?.(resolved.slug, {
                  vault: resolved.vault,
                  hash: resolved.hash || undefined,
                });
              }
            }}
          />
        );
      }

      return (
        <CodeBlock
          language={language}
          rawCode={rawCode}
          defaultWrap={codeWrap}
          defaultLineNumbers={codeLineNumbers}
        >
          {children}
        </CodeBlock>
      );
    },
    img: ({ src, alt }) => {
      const resolvedSrc = md.resolveImageSrc(
        typeof src === 'string' ? src : undefined,
        vaultName
      );
      const altText = alt || '';
      const hasCaption =
        altText.trim().length > 2 &&
        !/\.(png|jpe?g|gif|webp|svg)$/i.test(altText.trim());
      const imgEl = (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolvedSrc}
          alt={altText}
          tabIndex={0}
          role="button"
          aria-label={altText ? `Zoom image: ${altText}` : 'Zoom image preview'}
          onClick={() => {
            if (resolvedSrc) {
              onZoomImage?.({ src: resolvedSrc, alt: altText });
            }
          }}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && resolvedSrc) {
              e.preventDefault();
              onZoomImage?.({ src: resolvedSrc, alt: altText });
            }
          }}
          className="max-w-full h-auto rounded-xl border border-[var(--docs-border)] cursor-zoom-in transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          loading="lazy"
        />
      );
      if (hasCaption) {
        return (
          <figure className="my-5">
            {imgEl}
            <figcaption className="mt-2 text-xs font-sans text-[var(--docs-muted-fg)]">
              {altText}
            </figcaption>
          </figure>
        );
      }
      return <span className="block my-4">{imgEl}</span>;
    },
    a: ({ href, children }) => {
      const resolved = md.resolveRelativeDocLink(
        href,
        fileCategory,
        vaultName,
        knownVaults
      );

      if (resolved?.kind === 'anchor') {
        return (
          <a
            href={`#${encodeURIComponent(resolved.hash)}`}
            onClick={(e) => {
              e.preventDefault();
              const root = e.currentTarget.closest('article');
              const el = md.findHeadingBySlug(root, resolved.hash);
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
              onAnchorClick?.(resolved.hash);
            }}
            className={LINK_CLASSES}
          >
            {children}
          </a>
        );
      }

      if (resolved?.kind === 'doc' && onFileSelect) {
        return (
          <button
            type="button"
            data-doc-link-vault={resolved.vault}
            data-doc-link-slug={resolved.slug}
            data-doc-link-hash={resolved.hash || undefined}
            onClick={() =>
              onFileSelect(resolved.slug, {
                vault: resolved.vault,
                hash: resolved.hash || undefined,
              })
            }
            className={`${LINK_CLASSES} text-left inline`}
          >
            {children}
          </button>
        );
      }

      return (
        <a
          href={href}
          className={LINK_CLASSES}
          target="_blank"
          rel="noopener noreferrer"
        >
          {children}
        </a>
      );
    },
  };
}

interface MarkdownContentProps {
  readonly file: InterviewFileMeta & { readonly content?: string };
  readonly content?: string;
  readonly isLoading?: boolean;
  readonly loadError?: string | null;
  readonly onRetryLoad?: () => void;
  readonly onFileSelect?: (
    slug: string,
    options?: { vault?: string; hash?: string }
  ) => void;
  readonly onNavigateHash?: (hash: string) => void;
  readonly codeTheme?: CodeThemeId | string;
  readonly codeWrap?: boolean;
  readonly appearance?: ReaderAppearancePrefs;
  readonly audioOpen?: boolean;
  readonly vaultName?: string;
  readonly vaultLabel?: string;
  readonly categoryLabel?: string;
  readonly categoryLabelMap?: ReadonlyMap<string, string>;
  readonly knownVaults?: readonly string[];
  readonly prevFile?: InterviewFileMeta | null;
  readonly nextFile?: InterviewFileMeta | null;
  readonly compactHeader?: boolean;
  readonly folderGlossary?: FolderGlossary | null;
  readonly glossaryFileMeta?: InterviewFileMeta | null;
  readonly onOpenGlossary?: () => void;
}

export const MarkdownContent = memo(function MarkdownContent({
  file,
  content: contentProp,
  isLoading = false,
  loadError = null,
  onRetryLoad,
  onFileSelect,
  onNavigateHash,
  codeTheme = 'github',
  codeWrap = false,
  appearance = DEFAULT_READER_APPEARANCE,
  audioOpen = false,
  vaultName = 'interviews',
  vaultLabel,
  categoryLabel,
  categoryLabelMap,
  knownVaults,
  prevFile,
  nextFile,
  compactHeader = false,
  folderGlossary = null,
  glossaryFileMeta = null,
  onOpenGlossary,
}: MarkdownContentProps) {
  const [zoomedImage, setZoomedImage] = useState<{
    src: string;
    alt: string;
  } | null>(null);
  const [imageScale, setImageScale] = useState(100);

  const rawMarkdown = contentProp ?? file.content ?? '';

  const closeLightbox = useCallback(() => {
    setZoomedImage(null);
    setImageScale(100);
  }, []);

  useEffect(() => {
    if (!zoomedImage) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeLightbox();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      prevFocus?.focus?.();
    };
  }, [zoomedImage, closeLightbox]);

  const normalizedContent = useMemo(
    () => (rawMarkdown ? md.normalizeMarkdownMath(rawMarkdown) : ''),
    [rawMarkdown]
  );

  const headingIdMap = useMemo(
    () => (rawMarkdown ? md.buildHeadingIdMap(rawMarkdown) : new Map()),
    [rawMarkdown]
  );

  const handleOpenZoom = useCallback((img: { src: string; alt: string }) => {
    setImageScale(100);
    setZoomedImage(img);
  }, []);

  const components = useMemo(
    () =>
      createMarkdownComponents({
        headingIdMap,
        onFileSelect,
        onAnchorClick: onNavigateHash,
        onZoomImage: handleOpenZoom,
        fileCategory: file.category,
        vaultName,
        knownVaults,
        codeWrap,
        codeLineNumbers: appearance.codeLineNumbers,
      }),
    [
      headingIdMap,
      onFileSelect,
      onNavigateHash,
      handleOpenZoom,
      file.category,
      vaultName,
      knownVaults,
      codeWrap,
      appearance.codeLineNumbers,
    ]
  );

  const glossaryMatcher = useMemo(
    () =>
      appearance.glossaryHighlights && folderGlossary
        ? md.compileGlossaryMatcher(folderGlossary)
        : null,
    [appearance.glossaryHighlights, folderGlossary]
  );

  const activeRehypePlugins = useMemo<RehypePlugins>(() => {
    if (!glossaryMatcher) return REHYPE_PLUGINS;
    return [
      ...(REHYPE_PLUGINS ?? []),
      md.createRehypeFolderGlossary(glossaryMatcher),
    ];
  }, [glossaryMatcher]);

  const renderedMarkdown = useMemo(() => {
    if (!normalizedContent) return null;
    return (
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={activeRehypePlugins}
        components={components}
      >
        {normalizedContent}
      </ReactMarkdown>
    );
  }, [normalizedContent, activeRehypePlugins, components]);

  const sizeMeta = FONT_SIZE_META[appearance.fontSize];
  const widthMeta = LINE_WIDTH_META[appearance.lineWidth];
  const proseFontClass =
    appearance.fontFamily === 'serif'
      ? 'font-serif'
      : appearance.fontFamily === 'mono'
        ? 'font-mono'
        : 'font-sans';

  const articleVars: CSSProperties = {
    '--reader-font-size': sizeMeta.px,
    '--reader-leading':
      appearance.fontFamily === 'serif'
        ? String(Number(sizeMeta.leading) + 0.04)
        : sizeMeta.leading,
    '--reader-prose-max': widthMeta.proseMax,
    '--reader-block-max': widthMeta.blockMax,
  } as CSSProperties;

  const renderNavBtn = (item?: InterviewFileMeta | null, isNext = false) => {
    if (!item) return <div className="hidden sm:block" />;
    const adjCatLabel =
      item.category !== file.category
        ? (categoryLabelMap?.get(item.category) ?? item.category)
        : null;

    return (
      <button
        type="button"
        onClick={() => onFileSelect?.(item.slug)}
        onMouseEnter={() => md.prefetchDocContent(vaultName, item)}
        onTouchStart={() => md.prefetchDocContent(vaultName, item)}
        title={item.title}
        className={`group p-4 rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] hover:border-accent/60 hover:bg-accent/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-200 font-sans ${isNext ? 'text-right' : 'text-left'}`}
      >
        <span
          className={`flex items-center gap-1.5 text-[11px] font-semibold text-[var(--docs-muted-fg)] group-hover:text-accent-text mb-1.5 ${isNext ? 'justify-end' : ''}`}
        >
          {!isNext && (
            <HiChevronLeft
              aria-hidden="true"
              className="w-3.5 h-3.5 shrink-0"
            />
          )}
          <span>{isNext ? 'Next' : 'Previous'}</span>
          {adjCatLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[140px]">{adjCatLabel}</span>
            </>
          )}
          {item.kind === 'glossary' ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono text-[10.5px]">
                {item.wordCount} terms
              </span>
            </>
          ) : item.readingMinutes > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono text-[10.5px]">
                {item.readingMinutes}m
              </span>
            </>
          ) : null}
          {isNext && (
            <HiChevronRight
              aria-hidden="true"
              className="w-3.5 h-3.5 shrink-0"
            />
          )}
        </span>
        <span className="block text-sm font-semibold text-[var(--docs-heading-fg)] group-hover:text-accent-text line-clamp-2 leading-snug">
          {item.title}
        </span>
      </button>
    );
  };

  const glossaryTermCount =
    folderGlossary?.entries.length ?? glossaryFileMeta?.wordCount ?? 0;

  return (
    <>
      <article
        style={articleVars}
        className={cn(
          '@container docs-prose px-4 py-5 @sm:px-7 @sm:py-8 @lg:px-11 @lg:py-10 max-w-none overflow-x-clip',
          proseFontClass,
          audioOpen
            ? 'pb-[max(9rem,calc(env(safe-area-inset-bottom)+8rem))]'
            : 'pb-[max(3rem,calc(env(safe-area-inset-bottom)+2rem))]'
        )}
        data-code-theme={codeTheme}
        data-glossary-category={file.category}
        data-glossary-slug={file.slug}
      >
        <div className="max-w-[var(--reader-block-max,54rem)] mx-auto [&_hr:has(+h2)]:hidden">
          {!compactHeader && (
            <div
              data-docs-ui="true"
              className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b border-[var(--docs-border)] text-[11.5px] font-sans text-[var(--docs-muted-fg)]"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {vaultLabel && (
                  <>
                    <span className="px-2 py-0.5 rounded-md bg-accent/10 text-accent-text font-semibold truncate max-w-[190px] sm:max-w-none">
                      {vaultLabel}
                    </span>
                    {categoryLabel && <span aria-hidden="true">/</span>}
                  </>
                )}
                {categoryLabel && (
                  <span className="truncate text-[var(--docs-body-fg)] font-medium">
                    {categoryLabel}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {onOpenGlossary &&
                  glossaryTermCount > 0 &&
                  file.kind !== 'glossary' && (
                    <button
                      type="button"
                      onClick={onOpenGlossary}
                      title="Open Cambridge Vocabulary & Idioms for this folder"
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-sans font-semibold bg-[#1d2a57] text-white border border-[#fec400]/75 hover:border-[#fec400] hover:bg-[#25366e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors shadow-2xs"
                    >
                      <HiBookOpen
                        aria-hidden="true"
                        className="w-3.5 h-3.5 text-[#fec400] shrink-0"
                      />
                      <span>Glossary</span>
                      <span aria-hidden="true" className="text-[#fec400]">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-[#fec400]">
                        {glossaryTermCount}
                      </span>
                    </button>
                  )}
                {file.readingMinutes > 0 && (
                  <div className="inline-flex items-center gap-1.5 shrink-0 text-[var(--docs-muted-fg)] font-mono text-[11px] tabular-nums">
                    <HiClock aria-hidden="true" className="w-3.5 h-3.5" />
                    <span>{file.readingMinutes} min read</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {file.wordCount.toLocaleString()}{' '}
                      {file.kind === 'glossary' ? 'terms' : 'words'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {loadError ? (
            <div className="my-8 p-6 rounded-xl border-2 border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 text-center font-sans">
              <p className="text-sm font-semibold text-red-600 dark:text-red-400 mb-1.5">
                Failed to load document
              </p>
              <p className="text-xs text-[var(--docs-muted-fg)] mb-4">
                {loadError}
              </p>
              {onRetryLoad && (
                <button
                  type="button"
                  onClick={onRetryLoad}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-[var(--accent-foreground,#000)] hover:opacity-90 transition-opacity"
                >
                  <HiArrowPath aria-hidden="true" className="w-3.5 h-3.5" />
                  Retry
                </button>
              )}
            </div>
          ) : isLoading && !rawMarkdown ? (
            <div
              role="status"
              aria-live="polite"
              aria-label="Loading document"
              className="space-y-4 py-2 animate-pulse"
            >
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--docs-heading-fg)] tracking-tight mb-6">
                {file.title}
              </h1>
              <div className="h-4 bg-black/10 dark:bg-white/10 rounded w-5/6" />
              <div className="h-4 bg-black/10 dark:bg-white/10 rounded w-full" />
              <div className="h-4 bg-black/10 dark:bg-white/10 rounded w-4/6" />
              <div className="h-28 bg-black/[0.04] dark:bg-white/5 rounded-xl border border-[var(--docs-border)] my-6" />
              <div className="h-4 bg-black/10 dark:bg-white/10 rounded w-11/12" />
              <div className="h-4 bg-black/10 dark:bg-white/10 rounded w-3/4" />
            </div>
          ) : (
            renderedMarkdown
          )}

          {(prevFile || nextFile) && onFileSelect && (
            <nav
              aria-label="Document navigation"
              className="mt-12 pt-6 border-t border-[var(--docs-border)] grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
            >
              {renderNavBtn(prevFile, false)}
              {renderNavBtn(nextFile, true)}
            </nav>
          )}
        </div>
      </article>

      {zoomedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomedImage.alt || 'Expanded image preview'}
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xs flex flex-col p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] overscroll-contain font-sans"
          onClick={closeLightbox}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-2 px-3 py-1.5 mx-auto mb-3 rounded-full bg-white/12 border border-white/20 text-white text-xs backdrop-blur-md"
          >
            <button
              type="button"
              disabled={imageScale <= 100}
              onClick={() => setImageScale((s) => Math.max(100, s - 50))}
              aria-label="Zoom out image"
              className="p-1 rounded-full hover:bg-white/15 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <HiMagnifyingGlassMinus aria-hidden="true" className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setImageScale(100)}
              className="px-2 font-mono tabular-nums text-[11px] font-semibold hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              title="Reset zoom"
            >
              {imageScale}%
            </button>
            <button
              type="button"
              disabled={imageScale >= 250}
              onClick={() => setImageScale((s) => Math.min(250, s + 50))}
              aria-label="Zoom in image"
              className="p-1 rounded-full hover:bg-white/15 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <HiMagnifyingGlassPlus aria-hidden="true" className="w-4 h-4" />
            </button>
            <div className="h-3.5 w-px bg-white/25 mx-0.5" />
            <button
              type="button"
              onClick={closeLightbox}
              aria-label="Close image preview"
              className="p-1 rounded-full hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <HiXMark aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 overflow-auto flex items-center justify-center scrollbar-thin"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={zoomedImage.src}
              alt={zoomedImage.alt}
              onDoubleClick={() =>
                setImageScale((s) => (s === 100 ? 175 : 100))
              }
              style={{
                maxWidth: imageScale === 100 ? '100%' : 'none',
                maxHeight: imageScale === 100 ? '80dvh' : 'none',
                width: imageScale === 100 ? undefined : `${imageScale}%`,
              }}
              className="object-contain rounded-lg shadow-2xl select-none cursor-zoom-in"
            />
          </div>

          {zoomedImage.alt && (
            <p className="mt-2.5 text-xs text-gray-200 text-center max-w-xl mx-auto">
              {zoomedImage.alt}
            </p>
          )}
        </div>
      )}
    </>
  );
});
