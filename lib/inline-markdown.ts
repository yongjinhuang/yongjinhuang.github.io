export type InlineMarkdownToken =
  | { readonly type: 'text'; readonly value: string }
  | { readonly type: 'bold'; readonly value: string }
  | { readonly type: 'code'; readonly value: string }
  | { readonly type: 'link'; readonly label: string; readonly href: string };

const INLINE_TOKEN_RE = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g;

export function isSafeInlineHref(href: string): boolean {
  const trimmed = href.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  );
}

export function tokenizeInlineMarkdown(
  text: string
): readonly InlineMarkdownToken[] {
  if (!text) return [];
  const parts = text.split(INLINE_TOKEN_RE);
  const tokens: InlineMarkdownToken[] = [];

  for (const part of parts) {
    if (!part) continue;

    const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2].trim();
      if (isSafeInlineHref(href)) {
        tokens.push({ type: 'link', label, href });
      } else {
        tokens.push({ type: 'text', value: label });
      }
      continue;
    }

    const boldMatch = /^\*\*([^*]+)\*\*$/.exec(part);
    if (boldMatch) {
      tokens.push({ type: 'bold', value: boldMatch[1] });
      continue;
    }

    const codeMatch = /^`([^`]+)`$/.exec(part);
    if (codeMatch) {
      tokens.push({ type: 'code', value: codeMatch[1] });
      continue;
    }

    tokens.push({ type: 'text', value: part });
  }

  return tokens;
}
