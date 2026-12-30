'use client';

import dynamic from 'next/dynamic';
import {
  memo,
  useMemo,
  useState,
  useCallback,
  isValidElement,
  type CSSProperties,
  type ReactNode,
} from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import { HiCheck } from 'react-icons/hi2';
import './hljs-themes.css';
import { cn } from '@/lib/utils';
import type { FolderGlossary, InterviewFileMeta } from '@/types';
import {
  buildHeadingIdMap,
  findHeadingBySlug,
  getPreferredScrollBehavior,
  nextCodeFenceState,
  normalizeMarkdownMath,
  resolveImageSrc,
  resolveRelativeDocLink,
  slugify,
} from '@/lib/docs/markdown-utils';
import { compileGlossaryMatcher } from '@/lib/docs/glossary-utils';
import { createRehypeFolderGlossary } from '@/lib/docs/rehype-folder-glossary';
import { DEFAULT_VAULT } from '@/lib/docs/vault-registry';
import {
  BASE_REHYPE_PLUGINS,
  BASE_REMARK_PLUGINS,
  getTextContent,
  hasMathSyntax,
  type AstPositionNode,
  type RehypePlugins,
} from '@/lib/docs/markdown-pipeline';
import type { CodeThemeId } from '@/lib/docs/code-themes';
import {
  DEFAULT_READER_APPEARANCE,
  FONT_SIZE_META,
  LINE_WIDTH_META,
  type ReaderAppearancePrefs,
} from '@/lib/docs/reader-appearance';
import { CodeBlock } from './CodeBlock';
import { CodeBlockPrefsProvider } from './CodeBlockPrefsContext';
import { MermaidDiagram } from './MermaidDiagram';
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
import { HeadingCopyAnchor } from './markdown/HeadingCopyAnchor';
import {
  ImageLightboxModal,
  type ZoomedImage,
} from './markdown/ImageLightboxModal';
import { ScrollableTable } from './markdown/ScrollableTable';
import { PROSE_MEASURE, SmartBlockquote } from './markdown/SmartBlockquote';
import { DocArticleHeader } from './doc-shell/DocArticleHeader';
import { DocLoadError } from './doc-shell/DocLoadError';
import { DocPrevNextNav } from './doc-shell/DocPrevNextNav';

const LazyMarkdownMathBody = dynamic(
  () => import('./markdown/MarkdownMathBody').then((m) => m.MarkdownMathBody),
  {
    loading: () => (
      <div
        role="status"
        aria-live="polite"
        aria-label="Loading math renderer"
        className="space-y-4 py-2 animate-pulse"
      >
        <div className="h-4 bg-black/10 dark:bg-white/10 rounded w-5/6" />
        <div className="h-4 bg-black/10 dark:bg-white/10 rounded w-full" />
        <div className="h-4 bg-black/10 dark:bg-white/10 rounded w-4/6" />
      </div>
    ),
  }
);

const LazyHtmlSandboxPreview = dynamic(
  () => import('./HtmlSandboxPreview').then((m) => m.HtmlSandboxPreview),
  { ssr: false }
);

type CodeChildProps = {
  className?: string;
  'data-meta'?: string;
  children?: ReactNode;
};
type HeadingProps = {
  node?: AstPositionNode;
  className?: string;
  children?: ReactNode;
};

const HEADING_CLASSES = {
  h1: `${PROSE_MEASURE} text-2xl @sm:text-[1.95rem] @sm:leading-[1.22] font-bold text-[var(--docs-heading-fg)] tracking-tight text-balance break-words mb-6 scroll-mt-6`,
  h2: `group ${PROSE_MEASURE} text-xl @sm:text-[1.45rem] @sm:leading-[1.3] font-bold mt-11 mb-4 border-b border-[var(--docs-border)] pb-2.5 text-[var(--docs-heading-fg)] tracking-tight text-balance break-words scroll-mt-6`,
  h3: `group ${PROSE_MEASURE} text-lg @sm:text-[1.2rem] @sm:leading-[1.35] font-bold mt-7 mb-3 text-[var(--docs-heading-fg)] tracking-tight text-balance break-words scroll-mt-6`,
  h4: `group ${PROSE_MEASURE} text-base @sm:text-[1.05rem] font-bold mt-5 mb-2 text-[var(--docs-heading-fg)] text-balance break-words scroll-mt-6`,
  h5: `group ${PROSE_MEASURE} text-[0.95em] font-bold mt-4 mb-1.5 text-[var(--docs-heading-fg)] text-balance break-words scroll-mt-6`,
  h6: `group ${PROSE_MEASURE} text-[0.85em] font-bold uppercase tracking-wider mt-4 mb-1.5 text-[var(--docs-muted-fg)] text-balance break-words scroll-mt-6`,
} as const;

const STYLED_TAGS = {
  p: `${PROSE_MEASURE} mb-4 text-[length:var(--reader-font-size,16px)] leading-[var(--reader-leading,1.75)] text-[var(--docs-body-fg)] text-pretty break-words`,
  ul: `${PROSE_MEASURE} list-disc pl-5 @sm:pl-6 mb-4 space-y-1.5 text-[length:var(--reader-font-size,16px)] leading-[var(--reader-leading,1.75)] [&.contains-task-list]:list-none [&.contains-task-list]:pl-1 [&_ul]:my-1.5 [&_ul]:list-[circle] [&_ul_ul]:list-[square] [&_ol]:my-1.5`,
  ol: `${PROSE_MEASURE} list-decimal pl-5 @sm:pl-6 mb-4 space-y-1.5 text-[length:var(--reader-font-size,16px)] leading-[var(--reader-leading,1.75)] marker:font-semibold marker:tabular-nums [&_ol]:my-1.5 [&_ul]:my-1.5`,
  li: 'text-[var(--docs-body-fg)] marker:text-accent-text leading-[var(--reader-leading,1.75)] text-pretty break-words [&>p]:mb-1.5 [&>p:last-child]:mb-0 [&.task-list-item]:flex [&.task-list-item]:items-baseline [&.task-list-item]:gap-2',
  strong: 'font-bold text-[var(--docs-heading-fg)]',
  del: 'text-[var(--docs-muted-fg)] line-through decoration-current/60',
  kbd: 'px-1.5 py-0.5 text-[0.8em] font-sans font-semibold rounded-md bg-black/[0.05] dark:bg-white/[0.09] border border-[var(--docs-border)] shadow-2xs text-[var(--docs-heading-fg)]',
  thead: 'bg-black/[0.035] dark:bg-white/[0.045]',
  tr: 'even:bg-black/[0.015] dark:even:bg-white/[0.018] hover:bg-accent/[0.045] transition-colors',
} as const;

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
          'px-3.5 @sm:px-4 py-2.5 min-w-[6rem] align-bottom leading-snug text-[13px] font-bold text-[var(--docs-heading-fg)] border-b-2 border-[var(--docs-border)]',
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
          'px-3.5 @sm:px-4 py-2.5 align-top leading-relaxed text-[13.5px] text-[var(--docs-body-fg)] border-b border-[var(--docs-border)]',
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
    <hr className={cn(PROSE_MEASURE, 'border-[var(--docs-border)] my-8')} />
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
              ? 'bg-accent border-accent text-accent-foreground'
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

interface ExtractedLiveHtmlBlock {
  readonly html: string;
  readonly title?: string;
}

function extractLiveHtmlBlocks(markdown: string): {
  readonly strippedMarkdown: string;
  readonly blocks: ReadonlyMap<string, ExtractedLiveHtmlBlock>;
} {
  if (!markdown.includes('```') && !markdown.includes('~~~')) {
    return { strippedMarkdown: markdown, blocks: new Map() };
  }

  const lines = markdown.split('\n');
  const outLines: string[] = [];
  const blocks = new Map<string, ExtractedLiveHtmlBlock>();
  let openFence: string | null = null;
  let activeLiveTitle: string | undefined;
  let activeLiveLines: string[] | null = null;
  let blockSeq = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const nextFence = nextCodeFenceState(openFence, line);

    if (openFence === null && nextFence !== null) {
      openFence = nextFence;
      const trimmed = line.trimStart();
      const rest = trimmed.slice(nextFence.length).trim();
      const spaceIdx = rest.search(/\s/);
      const lang = (
        spaceIdx === -1 ? rest : rest.slice(0, spaceIdx)
      ).toLowerCase();
      const meta = spaceIdx === -1 ? '' : rest.slice(spaceIdx + 1);
      const isLive =
        lang === 'html-preview' ||
        lang === 'html-live' ||
        (lang === 'html' && /\b(preview|live)\b/i.test(meta));

      if (isLive) {
        const titleMatch = /\btitle=(?:"([^"]+)"|'([^']+)')/.exec(meta);
        activeLiveTitle = titleMatch?.[1] ?? titleMatch?.[2];
        activeLiveLines = [];
        outLines.push(`${nextFence}html-preview`);
      } else {
        outLines.push(line);
      }
      continue;
    }

    if (openFence !== null && nextFence === null) {
      if (activeLiveLines !== null) {
        const token = `__DOCS_LIVE_HTML_${blockSeq++}__`;
        blocks.set(token, {
          html: `${activeLiveLines.join('\n')}\n`,
          title: activeLiveTitle,
        });
        outLines.push(token);
        for (let pad = 1; pad < activeLiveLines.length; pad++) {
          outLines.push('');
        }
        outLines.push(line);
        activeLiveLines = null;
        activeLiveTitle = undefined;
      } else {
        outLines.push(line);
      }
      openFence = null;
      continue;
    }

    if (activeLiveLines !== null) {
      activeLiveLines.push(line);
    } else {
      outLines.push(line);
    }
  }

  if (activeLiveLines !== null) {
    // Unclosed fence fallback: preserve original markdown untouched
    return { strippedMarkdown: markdown, blocks: new Map() };
  }

  if (blocks.size === 0) {
    return { strippedMarkdown: markdown, blocks };
  }
  return { strippedMarkdown: outLines.join('\n'), blocks };
}

interface MarkdownComponentsConfig {
  readonly headingIdMap: ReadonlyMap<number, string>;
  readonly liveHtmlBlocks: ReadonlyMap<string, ExtractedLiveHtmlBlock>;
  readonly onFileSelect?: (
    slug: string,
    options?: { vault?: string; hash?: string }
  ) => void;
  readonly onAnchorClick?: (hash: string) => void;
  readonly onZoomImage?: (img: ZoomedImage) => void;
  readonly fileCategory?: string;
  readonly vaultName: string;
  readonly knownVaults?: readonly string[];
}

const LINK_CLASSES =
  'text-accent-text underline decoration-current/35 underline-offset-[3px] decoration-[1.25px] hover:decoration-current cursor-pointer break-words [overflow-wrap:anywhere] transition-colors';

function createMarkdownComponents({
  headingIdMap,
  liveHtmlBlocks,
  onFileSelect,
  onAnchorClick,
  onZoomImage,
  fileCategory,
  vaultName,
  knownVaults,
}: MarkdownComponentsConfig): Components {
  const headings = Object.fromEntries(
    (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const).map((Tag) => [
      Tag,
      ({ node, className, children }: HeadingProps) => {
        const line = node?.position?.start?.line;
        const endLine = node?.position?.end?.line;
        const fallback = slugify(getTextContent(children)) || 'heading';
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
      const rawCode = getTextContent(el ? el.props.children : children);
      if (/language-(mermaid|sequence|flowchart|graph)/.test(cls)) {
        return <MermaidDiagram chart={rawCode} />;
      }
      const language = /language-([\w-]+)/.exec(cls)?.[1] ?? '';
      const lowerLang = language.toLowerCase();
      if (lowerLang === 'html-preview') {
        const extracted = liveHtmlBlocks.get(rawCode.trim());
        if (extracted) {
          return (
            <LazyHtmlSandboxPreview
              html={extracted.html}
              title={extracted.title}
              onNavigateRelativeHref={(href) => {
                const resolved = resolveRelativeDocLink(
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
      }
      const isLiveHtml =
        lowerLang === 'html-preview' ||
        lowerLang === 'html-live' ||
        (lowerLang === 'html' && /\b(preview|live)\b/i.test(meta));

      if (isLiveHtml) {
        const titleMatch = /\btitle=(?:"([^"]+)"|'([^']+)')/.exec(meta);
        const customTitle = titleMatch?.[1] ?? titleMatch?.[2];
        return (
          <LazyHtmlSandboxPreview
            html={rawCode}
            title={customTitle}
            onNavigateRelativeHref={(href) => {
              const resolved = resolveRelativeDocLink(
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
        <CodeBlock language={language} rawCode={rawCode}>
          {children}
        </CodeBlock>
      );
    },
    img: ({ src, alt }) => {
      const resolvedSrc = resolveImageSrc(
        typeof src === 'string' ? src : undefined,
        vaultName
      );
      const altText = alt || '';
      const hasCaption =
        altText.trim().length > 2 &&
        !/\.(png|jpe?g|gif|webp|svg)$/i.test(altText.trim());
      const imgButton = (
        <button
          type="button"
          disabled={!resolvedSrc}
          aria-label={altText ? `Zoom image: ${altText}` : 'Zoom image preview'}
          onClick={() => {
            if (resolvedSrc) {
              onZoomImage?.({ src: resolvedSrc, alt: altText });
            }
          }}
          className="group/img block max-w-full rounded-xl cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--docs-canvas-bg)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedSrc}
            alt={altText}
            className="block max-w-full h-auto rounded-xl border border-[var(--docs-border)] transition-opacity group-hover/img:opacity-95"
            loading="lazy"
          />
        </button>
      );
      if (hasCaption) {
        return (
          <figure className="my-5">
            {imgButton}
            <figcaption className="mt-2 text-xs font-sans text-[var(--docs-muted-fg)]">
              {altText}
            </figcaption>
          </figure>
        );
      }
      return <span className="block my-4">{imgButton}</span>;
    },
    a: ({ href, children }) => {
      const resolved = resolveRelativeDocLink(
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
              const el = findHeadingBySlug(root, resolved.hash);
              if (el) {
                el.scrollIntoView({
                  behavior: getPreferredScrollBehavior(),
                  block: 'start',
                });
              }
              onAnchorClick?.(resolved.hash);
            }}
            className={LINK_CLASSES}
          >
            {children}
          </a>
        );
      }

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
            className={LINK_CLASSES}
          >
            {children}
          </a>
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
  vaultName = DEFAULT_VAULT,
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
  const [zoomedImage, setZoomedImage] = useState<ZoomedImage | null>(null);

  const rawMarkdown = contentProp ?? file.content ?? '';

  const closeLightbox = useCallback(() => {
    setZoomedImage(null);
  }, []);

  const { strippedMarkdown, blocks: liveHtmlBlocks } = useMemo(
    () =>
      rawMarkdown
        ? extractLiveHtmlBlocks(rawMarkdown)
        : {
            strippedMarkdown: '',
            blocks: new Map<string, ExtractedLiveHtmlBlock>(),
          },
    [rawMarkdown]
  );

  const normalizedContent = useMemo(
    () => (strippedMarkdown ? normalizeMarkdownMath(strippedMarkdown) : ''),
    [strippedMarkdown]
  );

  const containsMath = useMemo(
    () => (normalizedContent ? hasMathSyntax(normalizedContent) : false),
    [normalizedContent]
  );

  const headingIdMap = useMemo(
    () => (strippedMarkdown ? buildHeadingIdMap(strippedMarkdown) : new Map()),
    [strippedMarkdown]
  );

  const handleOpenZoom = useCallback((img: ZoomedImage) => {
    setZoomedImage(img);
  }, []);

  const components = useMemo(
    () =>
      createMarkdownComponents({
        headingIdMap,
        liveHtmlBlocks,
        onFileSelect,
        onAnchorClick: onNavigateHash,
        onZoomImage: handleOpenZoom,
        fileCategory: file.category,
        vaultName,
        knownVaults,
      }),
    [
      headingIdMap,
      liveHtmlBlocks,
      onFileSelect,
      onNavigateHash,
      handleOpenZoom,
      file.category,
      vaultName,
      knownVaults,
    ]
  );

  const glossaryMatcher = useMemo(
    () =>
      appearance.glossaryHighlights && folderGlossary
        ? compileGlossaryMatcher(folderGlossary)
        : null,
    [appearance.glossaryHighlights, folderGlossary]
  );

  const rehypeFolderGlossaryPlugin = useMemo(
    () =>
      glossaryMatcher ? createRehypeFolderGlossary(glossaryMatcher) : null,
    [glossaryMatcher]
  );

  const activeRehypePlugins = useMemo<RehypePlugins>(() => {
    if (!rehypeFolderGlossaryPlugin) return BASE_REHYPE_PLUGINS;
    return [...(BASE_REHYPE_PLUGINS ?? []), rehypeFolderGlossaryPlugin];
  }, [rehypeFolderGlossaryPlugin]);

  const renderedMarkdown = useMemo(() => {
    if (!normalizedContent) return null;
    if (containsMath) {
      return (
        <LazyMarkdownMathBody
          content={normalizedContent}
          components={components}
          rehypeFolderGlossaryPlugin={rehypeFolderGlossaryPlugin}
        />
      );
    }
    return (
      <ReactMarkdown
        remarkPlugins={BASE_REMARK_PLUGINS}
        rehypePlugins={activeRehypePlugins}
        components={components}
      >
        {normalizedContent}
      </ReactMarkdown>
    );
  }, [
    normalizedContent,
    containsMath,
    activeRehypePlugins,
    rehypeFolderGlossaryPlugin,
    components,
  ]);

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
        <div className="max-w-[var(--reader-block-max,50rem)] mx-auto [&_hr:has(+h2)]:hidden">
          {!compactHeader && (
            <DocArticleHeader
              vaultLabel={vaultLabel}
              categoryLabel={categoryLabel}
              readingMinutes={file.readingMinutes}
              wordCount={file.wordCount}
              kind={file.kind}
              glossaryTermCount={glossaryTermCount}
              onOpenGlossary={onOpenGlossary}
            />
          )}

          {loadError ? (
            <DocLoadError message={loadError} onRetry={onRetryLoad} />
          ) : isLoading && !rawMarkdown ? (
            <div
              role="status"
              aria-live="polite"
              aria-label="Loading document"
              className="space-y-4 py-2 animate-pulse"
            >
              <h1 className="text-2xl @sm:text-[1.95rem] @sm:leading-[1.22] font-bold text-[var(--docs-heading-fg)] tracking-tight mb-6">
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
            <CodeBlockPrefsProvider
              codeWrap={codeWrap}
              codeLineNumbers={appearance.codeLineNumbers}
            >
              {renderedMarkdown}
            </CodeBlockPrefsProvider>
          )}

          <DocPrevNextNav
            currentCategory={file.category}
            prevFile={prevFile}
            nextFile={nextFile}
            vaultName={vaultName}
            categoryLabelMap={categoryLabelMap}
            onFileSelect={onFileSelect}
          />
        </div>
      </article>

      <ImageLightboxModal image={zoomedImage} onClose={closeLightbox} />
    </>
  );
});
