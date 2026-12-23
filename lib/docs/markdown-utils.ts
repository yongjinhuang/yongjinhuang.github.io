import type {
  DocFileKind,
  InterviewFileMeta,
  InterviewMetaCategory,
  VaultManifestPayload,
  VaultMetaData,
} from '@/types';

export const ESCAPED_DOLLAR_TOKEN = 'KATEXESCAPEDDOLLAR';

const YAML_FRONTMATTER_RE = /^---\r?\n(?:[\s\S]*?\r?\n)?---(?:\r?\n|$)/;

const CODE_OR_MATH_RE =
  /((`{3,})[\s\S]*?\2|`[^`\n]+`)|(\$\$[\s\S]+?\$\$|(?<!\\)\$(?!\s)(?:\\.|[^$\\\n])+?(?<![\s(\[{])(?<!\\)\$(?![\d\\]))/g;

const LIVE_HTML_FENCE_RE =
  /(`{3,})(?:html-preview|html-live|html[ \t]+(?:preview|live)[^\n]*)\n([\s\S]*?)\1/gi;

export function stripYamlFrontmatter(markdown: string): {
  readonly body: string;
  readonly lineOffset: number;
} {
  const match = YAML_FRONTMATTER_RE.exec(markdown);
  if (!match) {
    return { body: markdown, lineOffset: 0 };
  }
  const matched = match[0];
  const lineOffset =
    matched.split('\n').length - (matched.endsWith('\n') ? 1 : 0);
  return {
    body: markdown.slice(matched.length),
    lineOffset,
  };
}

export function isHtmlDocument(content: string): boolean {
  return /^\s*<!doctype\s+html/i.test(content) || /<html[\s>]/i.test(content);
}

export function nextCodeFenceState(
  openFence: string | null,
  line: string
): string | null {
  const match = /^(`{3,}|~{3,})(.*)$/.exec(line.trimStart());
  if (!match) return openFence;
  const [, ticks, rest] = match;
  if (!openFence) return ticks;
  if (
    ticks[0] === openFence[0] &&
    ticks.length >= openFence.length &&
    rest.trim() === ''
  ) {
    return null;
  }
  return openFence;
}

/**
 * Escapes standalone currency `$` signs outside code and valid `$...$` / `$$...$$`
 * math expressions so `remark-math` does not pair two currency amounts as LaTeX,
 * and protects `\$` inside math spans so `micromark-extension-math` does not
 * prematurely close the math span at an inner escaped dollar sign.
 */
export function normalizeMarkdownMath(markdown: string): string {
  const placeholders: string[] = [];
  const masked = markdown.replace(
    CODE_OR_MATH_RE,
    (
      match,
      _code: string | undefined,
      _fence: string | undefined,
      math: string | undefined
    ) => {
      const idx = placeholders.length;
      if (math) {
        // Repair literal tab characters produced when JSON-unescaped `\t` corrupts LaTeX `\times` or `\text{`.
        const repaired = math
          .replace(/\u0009imes\b/g, '\\times')
          .replace(/\u0009ext\{/g, '\\text{')
          .replace(/\\\$/g, ESCAPED_DOLLAR_TOKEN);
        placeholders.push(repaired);
      } else {
        placeholders.push(match);
      }
      return `\x00MATH_OR_CODE_${idx}\x00`;
    }
  );

  const escaped = masked.replace(/(?<!\\)\$/g, '\\$');
  return escaped.replace(
    /\x00MATH_OR_CODE_(\d+)\x00/g,
    (_, idx) => placeholders[Number(idx)]
  );
}

export function stripMarkdownFormatting(text: string): string {
  return text
    .replace(
      /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|INFO|EXAMPLE|SUMMARY)\][+-]?\s*/i,
      '$1: '
    )
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\$\$([^$]+)\$\$/g, '$1')
    .replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .trim();
}

export function slugify(text: string): string {
  return stripMarkdownFormatting(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .trim();
}

interface ParsedMarkdownHeading {
  readonly line: number;
  readonly level: number;
  readonly text: string;
  readonly slug: string;
}

interface HeadingSummary {
  readonly level: number;
  readonly text: string;
  readonly slug: string;
}

export function parseMarkdownHeadings(
  markdown: string
): readonly ParsedMarkdownHeading[] {
  const { body, lineOffset } = stripYamlFrontmatter(markdown);
  const lines = body.split('\n');
  const counts = new Map<string, number>();
  const headings: ParsedMarkdownHeading[] = [];
  let openFence: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const nextFence = nextCodeFenceState(openFence, line);
    if (nextFence !== openFence || openFence !== null) {
      openFence = nextFence;
      continue;
    }

    const match = /^(#{1,6})\s+(.+)$/.exec(line);
    if (match) {
      const text = stripMarkdownFormatting(match[2]);
      const base = slugify(match[2]) || 'heading';
      const count = counts.get(base) ?? 0;
      counts.set(base, count + 1);
      headings.push({
        line: i + 1 + lineOffset,
        level: match[1].length,
        text,
        slug: count === 0 ? base : `${base}-${count}`,
      });
    }
  }

  return headings;
}

export function buildHeadingIdMap(
  markdown: string
): ReadonlyMap<number, string> {
  const lineToId = new Map<number, string>();
  for (const heading of parseMarkdownHeadings(markdown)) {
    lineToId.set(heading.line, heading.slug);
  }
  return lineToId;
}

export function resolveImageSrc(
  src: string | undefined,
  vaultName: string
): string {
  if (!src) return '';
  if (
    src.startsWith('http://') ||
    src.startsWith('https://') ||
    src.startsWith('/')
  ) {
    return src;
  }
  return `/vaults/${vaultName}/${src}`;
}

export function computeReadingStats(markdown: string): {
  readonly wordCount: number;
  readonly readingMinutes: number;
} {
  const withoutDiagrams = markdown
    .replace(
      LIVE_HTML_FENCE_RE,
      (_, _ticks: string, htmlBody: string) =>
        ` ${extractHtmlPlainText(htmlBody)} `
    )
    .replace(/(`{3,})(?:mermaid|sequence|flowchart|graph)[\s\S]*?\1/g, ' ');
  const cjkMatches = withoutDiagrams.match(/[一-鿿㐀-䶿]/g);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const nonCjk = withoutDiagrams.replace(/[一-鿿㐀-䶿]/g, ' ');
  const latinMatches = nonCjk.match(/[A-Za-z0-9_]+/g);
  const latinCount = latinMatches ? latinMatches.length : 0;

  const wordCount = cjkCount + latinCount;
  const readingMinutes = Math.max(
    1,
    Math.round(cjkCount / 380 + latinCount / 220)
  );
  return { wordCount, readingMinutes };
}

export function extractHeadings(markdown: string): readonly HeadingSummary[] {
  const headings: HeadingSummary[] = [];
  for (const heading of parseMarkdownHeadings(markdown)) {
    if (heading.text) {
      headings.push({
        level: heading.level,
        text: heading.text,
        slug: heading.slug,
      });
    }
  }
  return headings;
}

const MAX_CODE_BLOCK_SEARCH_TOKENS = 120;
const CODE_SEARCH_TOKEN_RE = /[A-Za-z_][A-Za-z0-9_.:/-]{2,}|[㐀-䶿一-鿿]{2,}/g;

function extractCodeBlockSearchTokens(code: string): string {
  const seen = new Set<string>();
  const tokens: string[] = [];
  CODE_SEARCH_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = CODE_SEARCH_TOKEN_RE.exec(code)) !== null) {
    const cleaned = match[0].replace(/[.:/-]+$/, '');
    if (cleaned.length < 2) continue;
    if (/^[A-Za-z_]/.test(cleaned) && cleaned.length < 3) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tokens.push(cleaned);
    if (tokens.length >= MAX_CODE_BLOCK_SEARCH_TOKENS) break;
  }

  return tokens.join(' ');
}

export function extractSearchablePlainText(markdown: string): string {
  return stripYamlFrontmatter(markdown)
    .body.replace(
      LIVE_HTML_FENCE_RE,
      (_, _ticks: string, htmlBody: string) =>
        ` ${extractHtmlPlainText(htmlBody)} `
    )
    .replace(/(`{3,})(?:mermaid|sequence|flowchart|graph)[\s\S]*?\1/g, ' ')
    .replace(
      /(`{3,})([^\n]*)\n([\s\S]*?)\1/g,
      (_, _ticks: string, info: string, codeBody: string) =>
        ` ${extractCodeBlockSearchTokens(`${info}\n${codeBody}`)} `
    )
    .replace(/^\|[\s:-]+\|$/gm, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1 ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1 ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[─│┌┐└┘├┤┬┴┼═║╔╗╚╝╠╣╦╩╬▲▼◄►|+\-*_`~>#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function decodeHashSlug(rawHash: string): string {
  const trimmed = rawHash.replace(/^#/, '').trim();
  if (!trimmed) return '';
  try {
    return decodeURIComponent(trimmed);
  } catch {
    return trimmed;
  }
}

export function findHeadingBySlug(
  root: ParentNode | null | undefined,
  rawSlug: string
): HTMLElement | null {
  const decoded = decodeHashSlug(rawSlug);
  if (!decoded) return null;

  const candidates = [decoded, slugify(decoded)].filter(Boolean);
  const scope: ParentNode = root ?? document;

  for (const candidate of candidates) {
    try {
      const escaped =
        typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
          ? CSS.escape(candidate)
          : candidate.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');
      const found = scope.querySelector<HTMLElement>(`#${escaped}`);
      if (found) return found;
    } catch {
      // Fallback below
    }
    if (typeof document !== 'undefined') {
      const byId = document.getElementById(candidate);
      if (byId && (!root || root.contains(byId))) return byId;
    }
  }

  return null;
}

export function getPreferredScrollBehavior(): ScrollBehavior {
  return typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
}

interface ResolvedDocLink {
  readonly kind: 'anchor' | 'doc';
  readonly vault: string;
  readonly slug: string;
  readonly hash: string;
}

function decodeBasicHtmlEntities(raw: string): string {
  return raw
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&bull;/gi, '•')
    .replace(/&rarr;/gi, '→')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

export function extractHtmlTitle(html: string, fallback: string): string {
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (titleMatch) {
    const cleaned = decodeBasicHtmlEntities(
      titleMatch[1].replace(/<[^>]+>/g, '')
    )
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned) return cleaned;
  }
  const h1Match = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  if (h1Match) {
    const cleaned = decodeBasicHtmlEntities(h1Match[1].replace(/<[^>]+>/g, ''))
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned) return cleaned;
  }
  return fallback;
}

export function extractHtmlHeadings(html: string): readonly HeadingSummary[] {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const headings: HeadingSummary[] = [];
  const counts = new Map<string, number>();
  const re = /<h([1-4])([^>]*)>([\s\S]*?)<\/h\1>/gi;
  let match: RegExpExecArray | null;

  while ((match = re.exec(withoutScripts)) !== null) {
    const level = Number(match[1]);
    const attrs = match[2] ?? '';
    const text = decodeBasicHtmlEntities(match[3].replace(/<[^>]+>/g, ''))
      .replace(/\s+/g, ' ')
      .trim();
    if (!text) continue;

    const idMatch = /\bid=["']([^"']+)["']/i.exec(attrs);
    const explicitId = idMatch?.[1]?.trim();
    const base = explicitId || slugify(text) || 'section';
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    headings.push({
      level,
      text,
      slug: explicitId ?? (seen === 0 ? base : `${base}-${seen}`),
    });
  }

  return headings;
}

export function extractHtmlPlainText(html: string): string {
  const withoutBlocks = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ');
  return decodeBasicHtmlEntities(withoutBlocks.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveRelativeDocLink(
  href: string | undefined,
  currentCategory: string | undefined,
  currentVault: string,
  knownVaults?: readonly string[]
): ResolvedDocLink | null {
  if (!href) return null;

  if (href.startsWith('#')) {
    return {
      kind: 'anchor',
      vault: currentVault,
      slug: '',
      hash: decodeHashSlug(href),
    };
  }

  if (
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:')
  ) {
    return null;
  }

  const hashIdx = href.indexOf('#');
  const rawPath = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  const rawHash = hashIdx >= 0 ? href.slice(hashIdx + 1) : '';

  let decodedPath = rawPath;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch {
    decodedPath = rawPath;
  }

  if (!/\.(md|html?)$/i.test(decodedPath)) {
    return null;
  }

  const withoutExt = decodedPath.replace(/\.(md|html?)$/i, '');
  const isTopLevelCategory = currentCategory === currentVault;
  const baseSegments = [
    currentVault,
    ...(currentCategory && !isTopLevelCategory
      ? currentCategory.split('/').filter(Boolean)
      : []),
  ];

  const relSegments = withoutExt.replace(/^\.\//, '').split('/');
  const stack = withoutExt.startsWith('/') ? [] : [...baseSegments];

  for (const part of relSegments) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (stack.length > 0) stack.pop();
    } else {
      stack.push(part);
    }
  }

  if (stack.length === 0) return null;

  if (stack.length >= 2 && (!knownVaults || knownVaults.includes(stack[0]))) {
    const targetVault = stack[0];
    const rest = stack.slice(1).join('/');
    const targetSlug = stack.length === 2 ? `${targetVault}/${rest}` : rest;
    return {
      kind: 'doc',
      vault: targetVault,
      slug: targetSlug,
      hash: decodeHashSlug(rawHash),
    };
  }

  return {
    kind: 'doc',
    vault: currentVault,
    slug: stack.join('/'),
    hash: decodeHashSlug(rawHash),
  };
}

export function resolveCanonicalDocFilename(
  category: string,
  slug: string,
  kind: DocFileKind
): string {
  const categoryPrefix = `${category}/`;
  const slugBase = slug.startsWith(categoryPrefix)
    ? slug.slice(categoryPrefix.length)
    : (slug.split('/').pop() ?? slug);
  if (kind === 'glossary') return 'glossary.json';
  return kind === 'html' ? `${slugBase}.html` : `${slugBase}.md`;
}

export function resolveCanonicalDocPublicPath(
  vault: string,
  category: string,
  filename: string
): string {
  return category === vault
    ? `/vaults/${vault}/${filename}`
    : `/vaults/${vault}/${category}/${filename}`;
}

export function hydrateVaultManifest(
  payload: VaultManifestPayload
): VaultMetaData {
  const { vault } = payload;
  const files: InterviewFileMeta[] = [];
  const categories: InterviewMetaCategory[] = payload.categories.map((cat) => {
    const catFiles: InterviewFileMeta[] = cat.files.map((wire) => {
      const kind: DocFileKind =
        wire.k === 'h' ? 'html' : wire.k === 'g' ? 'glossary' : 'markdown';
      const canonicalFilename = resolveCanonicalDocFilename(
        cat.n,
        wire.s,
        kind
      );
      const filename = wire.f ?? canonicalFilename;
      const publicPath =
        wire.p ?? resolveCanonicalDocPublicPath(vault, cat.n, filename);

      const meta: InterviewFileMeta = {
        slug: wire.s,
        filename,
        title: wire.t,
        category: cat.n,
        publicPath,
        wordCount: wire.w,
        readingMinutes: wire.r,
        kind,
      };
      files.push(meta);
      return meta;
    });

    return {
      name: cat.n,
      label: cat.l,
      files: catFiles,
    };
  });

  return { categories, files };
}
