'use client';

import {
  memo,
  useMemo,
  useState,
  useEffect,
  useRef,
  useCallback,
  isValidElement,
  type ComponentProps,
  type ReactNode,
} from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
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
} from 'react-icons/hi2';
import 'katex/dist/katex.min.css';
import './hljs-themes.css';
import { cn } from '@/lib/utils';
import type { InterviewFileMeta } from '@/types';
import * as md from '@/lib/docs';
import type { CodeThemeId } from './CodeThemePicker';
import { CodeBlock } from './CodeBlock';
import { MermaidDiagram } from './MermaidDiagram';

interface MathAstNode {
  type?: string;
  value?: string;
  position?: {
    start?: { offset?: number };
    end?: { offset?: number };
  };
  data?: {
    hProperties?: { className?: string[] };
    hChildren?: Array<{ type?: string; value?: string }>;
  };
  children?: MathAstNode[];
}

function remarkMathNormalize() {
  const walk = (node: MathAstNode) => {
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

type RemarkPlugins = ComponentProps<typeof ReactMarkdown>['remarkPlugins'];
type RehypePlugins = ComponentProps<typeof ReactMarkdown>['rehypePlugins'];

const REMARK_PLUGINS: RemarkPlugins = [
  remarkGfm,
  remarkMath,
  remarkMathNormalize,
];
const REHYPE_PLUGINS: RehypePlugins = [
  [rehypeKatex, { strict: false }],
  [rehypeHighlight, { ignoreMissing: true }],
];

type CodeChildProps = { className?: string; children?: ReactNode };
type HeadingNode = { position?: { start?: { line?: number } } };
type HeadingProps = { node?: HeadingNode; children?: ReactNode };

const HEADING_CLASSES = {
  h1: 'text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight text-balance break-words mb-6 scroll-mt-5 sm:scroll-mt-6',
  h2: 'group text-xl sm:text-2xl font-bold mt-10 mb-4 border-b border-gray-200 dark:border-white/10 pb-2 text-gray-900 dark:text-white tracking-tight text-balance break-words scroll-mt-5 sm:scroll-mt-6',
  h3: 'group text-lg sm:text-xl font-bold mt-6 mb-3 text-gray-900 dark:text-white text-balance break-words scroll-mt-5 sm:scroll-mt-6',
  h4: 'group text-base sm:text-lg font-bold mt-4 mb-2 text-gray-900 dark:text-white text-balance break-words scroll-mt-5 sm:scroll-mt-6',
} as const;

const STYLED_TAGS = {
  p: 'mb-4 leading-relaxed text-[15px] text-gray-700 dark:text-gray-300 break-words',
  blockquote:
    'border-l-4 border-accent bg-accent/5 rounded-r-lg py-2 px-4 my-4 text-gray-700 dark:text-gray-300',
  ul: 'list-disc pl-5 sm:pl-6 mb-4 space-y-1 text-[15px]',
  ol: 'list-decimal pl-5 sm:pl-6 mb-4 space-y-1 text-[15px]',
  li: 'text-gray-700 dark:text-gray-300 marker:text-accent leading-relaxed break-words',
  strong: 'font-bold text-gray-900 dark:text-white',
  thead: 'bg-gray-100 dark:bg-white/5',
  th: 'px-3.5 sm:px-4 py-2.5 text-left text-[13px] font-bold text-gray-900 dark:text-white border-b-2 border-gray-200 dark:border-white/10 whitespace-nowrap',
  td: 'px-3.5 sm:px-4 py-2 text-[13px] text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-white/5',
} as const;

function ScrollableTable({ children }: { readonly children?: ReactNode }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateShadows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateShadows();
    const el = scrollerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateShadows);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateShadows]);

  return (
    <div className="relative my-5 rounded-lg border border-gray-200 dark:border-white/10 overflow-hidden">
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
        <table className="min-w-full border-collapse text-[13.5px]">
          {children}
        </table>
      </div>
    </div>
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
        setTimeout(() => setCopied(false), 1500);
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
      aria-label="Copy link to section"
      title="Copy link to this section"
      className={cn(
        'ml-2 inline-flex items-center align-middle p-1 rounded text-gray-400 hover:text-accent hover:bg-accent/10 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-opacity',
        copied
          ? 'opacity-100 text-emerald-500'
          : 'opacity-50 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100'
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

const STATIC_TAG_COMPONENTS: Partial<Components> = {
  ...Object.fromEntries(
    (Object.keys(STYLED_TAGS) as Array<keyof typeof STYLED_TAGS>).map((Tag) => [
      Tag,
      ({ children }: { children?: ReactNode }) => (
        <Tag className={STYLED_TAGS[Tag]}>{children}</Tag>
      ),
    ])
  ),
  code: ({ children, className }) =>
    className?.includes('hljs') || className?.includes('language-') ? (
      <code className={`${className} font-mono`}>{children}</code>
    ) : (
      <code className="bg-gray-100 dark:bg-white/10 px-1.5 py-0.5 rounded text-[13px] font-mono text-accent break-words [overflow-wrap:anywhere]">
        {children}
      </code>
    ),
  hr: () => <hr className="border-gray-200 dark:border-white/10 my-8" />,
  input: (props) => (
    <input {...props} className="mr-2 accent-[var(--accent)]" disabled />
  ),
  table: ({ children }) => <ScrollableTable>{children}</ScrollableTable>,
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
}

function createMarkdownComponents({
  headingIdMap,
  onFileSelect,
  onAnchorClick,
  onZoomImage,
  fileCategory,
  vaultName,
  knownVaults,
  codeWrap,
}: MarkdownComponentsConfig): Components {
  const headings = Object.fromEntries(
    (['h1', 'h2', 'h3', 'h4'] as const).map((Tag) => [
      Tag,
      ({ node, children }: HeadingProps) => {
        const line = node?.position?.start?.line;
        const fallback = md.slugify(md.getTextContent(children)) || 'heading';
        const id = (line ? headingIdMap.get(line) : undefined) ?? fallback;
        return (
          <Tag id={id} className={HEADING_CLASSES[Tag]}>
            <span>{children}</span>
            {Tag !== 'h1' && (
              <HeadingCopyAnchor id={id} onSelectHash={onAnchorClick} />
            )}
          </Tag>
        );
      },
    ])
  );

  return {
    ...STATIC_TAG_COMPONENTS,
    ...headings,
    pre: ({ children }) => {
      const child = Array.isArray(children) ? children[0] : children;
      const el = isValidElement<CodeChildProps>(child) ? child : null;
      const cls = el?.props.className || '';
      const rawCode = md.getTextContent(el ? el.props.children : children);
      if (/language-(mermaid|sequence|flowchart|graph)/.test(cls)) {
        return <MermaidDiagram chart={rawCode} />;
      }
      const language = /language-([\w-]+)/.exec(cls)?.[1] ?? '';
      return (
        <CodeBlock language={language} rawCode={rawCode} defaultWrap={codeWrap}>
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
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolvedSrc}
          alt={altText}
          onClick={() => {
            if (resolvedSrc) {
              onZoomImage?.({ src: resolvedSrc, alt: altText });
            }
          }}
          className="max-w-full h-auto rounded-lg my-4 border-2 border-gray-200 dark:border-white/10 cursor-zoom-in transition-opacity hover:opacity-95"
          loading="lazy"
        />
      );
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
            className="text-accent hover:underline underline-offset-2 cursor-pointer break-words [overflow-wrap:anywhere]"
          >
            {children}
          </a>
        );
      }

      if (resolved?.kind === 'doc' && onFileSelect) {
        return (
          <button
            type="button"
            onClick={() =>
              onFileSelect(resolved.slug, {
                vault: resolved.vault,
                hash: resolved.hash || undefined,
              })
            }
            className="text-accent hover:underline underline-offset-2 cursor-pointer text-left break-words [overflow-wrap:anywhere]"
          >
            {children}
          </button>
        );
      }

      return (
        <a
          href={href}
          className="text-accent hover:underline underline-offset-2 break-words [overflow-wrap:anywhere]"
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
  readonly vaultName?: string;
  readonly vaultLabel?: string;
  readonly categoryLabel?: string;
  readonly knownVaults?: readonly string[];
  readonly prevFile?: InterviewFileMeta | null;
  readonly nextFile?: InterviewFileMeta | null;
  readonly compactHeader?: boolean;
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
  vaultName = 'interviews',
  vaultLabel,
  categoryLabel,
  knownVaults,
  prevFile,
  nextFile,
  compactHeader = false,
}: MarkdownContentProps) {
  const [zoomedImage, setZoomedImage] = useState<{
    src: string;
    alt: string;
  } | null>(null);

  const rawMarkdown = contentProp ?? file.content ?? '';

  useEffect(() => {
    if (!zoomedImage) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomedImage(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [zoomedImage]);

  const normalizedContent = useMemo(
    () => (rawMarkdown ? md.normalizeMarkdownMath(rawMarkdown) : ''),
    [rawMarkdown]
  );

  const headingIdMap = useMemo(
    () => (rawMarkdown ? md.buildHeadingIdMap(rawMarkdown) : new Map()),
    [rawMarkdown]
  );

  const components = useMemo(
    () =>
      createMarkdownComponents({
        headingIdMap,
        onFileSelect,
        onAnchorClick: onNavigateHash,
        onZoomImage: setZoomedImage,
        fileCategory: file.category,
        vaultName,
        knownVaults,
        codeWrap,
      }),
    [
      headingIdMap,
      onFileSelect,
      onNavigateHash,
      file.category,
      vaultName,
      knownVaults,
      codeWrap,
    ]
  );

  const renderedMarkdown = useMemo(() => {
    if (!normalizedContent) return null;
    return (
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={REHYPE_PLUGINS}
        components={components}
      >
        {normalizedContent}
      </ReactMarkdown>
    );
  }, [normalizedContent, components]);

  const renderNavBtn = (item?: InterviewFileMeta | null, isNext = false) =>
    item ? (
      <button
        type="button"
        onClick={() => onFileSelect?.(item.slug)}
        onMouseEnter={() => md.prefetchDocContent(vaultName, item)}
        onTouchStart={() => md.prefetchDocContent(vaultName, item)}
        className={`group p-4 rounded-xl border border-gray-200 dark:border-white/10 hover:border-accent/60 hover:bg-accent/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-200 ${isNext ? 'text-right' : 'text-left'}`}
      >
        <span
          className={`flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 group-hover:text-accent mb-1 ${isNext ? 'justify-end' : ''}`}
        >
          {!isNext && (
            <HiChevronLeft aria-hidden="true" className="w-3.5 h-3.5" />
          )}
          {isNext ? 'Next' : 'Previous'}
          {isNext && (
            <HiChevronRight aria-hidden="true" className="w-3.5 h-3.5" />
          )}
        </span>
        <span className="block text-sm font-semibold text-gray-800 dark:text-gray-200 group-hover:text-accent truncate">
          {item.title}
        </span>
      </button>
    ) : (
      <div className="hidden sm:block" />
    );

  return (
    <>
      <article
        className="px-4 py-5 sm:px-8 sm:py-8 lg:px-12 lg:py-10 pb-[max(2.5rem,calc(env(safe-area-inset-bottom)+1.5rem))] max-w-none overflow-x-hidden"
        data-code-theme={codeTheme}
      >
        <div className="max-w-4xl mx-auto">
          {!compactHeader && (
            <div
              data-docs-ui="true"
              className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-gray-200/70 dark:border-white/10 text-[11px] font-mono text-gray-500 dark:text-gray-400"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {vaultLabel && (
                  <>
                    <span className="px-2 py-0.5 rounded-md bg-accent/10 text-accent font-semibold truncate max-w-[180px] sm:max-w-none">
                      {vaultLabel}
                    </span>
                    {categoryLabel && <span aria-hidden="true">/</span>}
                  </>
                )}
                {categoryLabel && (
                  <span className="truncate text-gray-600 dark:text-gray-300 font-medium">
                    {categoryLabel}
                  </span>
                )}
              </div>
              {file.readingMinutes > 0 && (
                <div className="inline-flex items-center gap-1.5 shrink-0 text-gray-400 dark:text-gray-500 tabular-nums">
                  <HiClock aria-hidden="true" className="w-3.5 h-3.5" />
                  <span>{file.readingMinutes} min read</span>
                  <span aria-hidden="true">·</span>
                  <span>{file.wordCount.toLocaleString()} words</span>
                </div>
              )}
            </div>
          )}

          {loadError ? (
            <div className="my-8 p-6 rounded-xl border-2 border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 text-center">
              <p className="text-sm font-semibold text-red-600 dark:text-red-400 mb-1.5">
                Failed to load document
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">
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
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-6">
                {file.title}
              </h1>
              <div className="h-4 bg-gray-200/80 dark:bg-white/10 rounded w-5/6" />
              <div className="h-4 bg-gray-200/80 dark:bg-white/10 rounded w-full" />
              <div className="h-4 bg-gray-200/80 dark:bg-white/10 rounded w-4/6" />
              <div className="h-28 bg-gray-100 dark:bg-white/5 rounded-lg border border-gray-200/60 dark:border-white/10 my-6" />
              <div className="h-4 bg-gray-200/80 dark:bg-white/10 rounded w-11/12" />
              <div className="h-4 bg-gray-200/80 dark:bg-white/10 rounded w-3/4" />
            </div>
          ) : (
            renderedMarkdown
          )}

          {(prevFile || nextFile) && onFileSelect && (
            <nav
              aria-label="Document navigation"
              className="mt-12 pt-6 border-t border-gray-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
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
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xs flex flex-col items-center justify-center p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] overscroll-contain"
          onClick={() => setZoomedImage(null)}
        >
          <button
            type="button"
            onClick={() => setZoomedImage(null)}
            aria-label="Close image preview"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
          >
            <HiXMark aria-hidden="true" className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zoomedImage.src}
            alt={zoomedImage.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85dvh] object-contain rounded-lg shadow-2xl"
          />
          {zoomedImage.alt && (
            <p className="mt-3 text-xs text-gray-200 text-center max-w-xl">
              {zoomedImage.alt}
            </p>
          )}
        </div>
      )}
    </>
  );
});
