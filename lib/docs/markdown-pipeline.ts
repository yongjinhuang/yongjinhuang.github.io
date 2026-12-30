import { isValidElement, type ComponentProps, type ReactNode } from 'react';
import type ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeHighlight from 'rehype-highlight';
import { ESCAPED_DOLLAR_TOKEN } from './markdown-utils';

export function getTextContent(node: ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getTextContent).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return getTextContent(node.props.children);
  }
  return '';
}

export interface AstPositionNode {
  position?: {
    start?: { line?: number };
    end?: { line?: number };
  };
}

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

      if (node.value.includes(ESCAPED_DOLLAR_TOKEN)) {
        node.value = node.value.replaceAll(ESCAPED_DOLLAR_TOKEN, '\\$');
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
    tabs: ['items', 'labels', 'default', 'defaultIndex', 'defaultindex'],
    'doc-tabs': ['items', 'labels', 'default', 'defaultIndex', 'defaultindex'],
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

export type RemarkPlugins = ComponentProps<
  typeof ReactMarkdown
>['remarkPlugins'];
export type RehypePlugins = ComponentProps<
  typeof ReactMarkdown
>['rehypePlugins'];

export const BASE_REMARK_PLUGINS: RemarkPlugins = [
  remarkGfm,
  remarkMathAndCodeMeta,
];

export const BASE_REHYPE_PLUGINS: RehypePlugins = [
  rehypeRaw,
  [rehypeSanitize, DOCS_SANITIZE_SCHEMA],
  [
    rehypeHighlight,
    { ignoreMissing: true, plainText: ['html-preview', 'html-live'] },
  ],
];

const MATH_SYNTAX_RE = /\$\$[\s\S]+?\$\$|(?<!\\)\$(?!\s)[^$\n]+?(?<!\s)\$/;

export function hasMathSyntax(markdown: string): boolean {
  return MATH_SYNTAX_RE.test(markdown);
}
