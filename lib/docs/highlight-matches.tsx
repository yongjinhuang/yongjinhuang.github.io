import type { ReactNode } from 'react';

export function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function tokenizeSearchQuery(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const part of trimmed.split(/\s+/)) {
    const lower = part.toLowerCase();
    if (part && !seen.has(lower)) {
      seen.add(lower);
      tokens.push(part);
    }
  }
  return tokens;
}

export interface HighlightMatchesOptions {
  readonly variant?: 'modal' | 'inline';
}

const MARK_CLASS_BY_VARIANT = {
  modal:
    'bg-accent/25 dark:bg-accent/30 text-[var(--docs-heading-fg)] font-semibold rounded-xs px-0.5 underline decoration-accent decoration-2 underline-offset-2',
  inline:
    'bg-accent/22 dark:bg-accent/28 text-[var(--docs-heading-fg)] font-semibold rounded-[2px] px-[1px]',
} as const;

export function highlightMatches(
  text: string,
  tokens: readonly string[],
  options?: HighlightMatchesOptions
): ReactNode {
  if (!text || tokens.length === 0) return text;
  const valid = tokens.filter((t) => t.length > 0);
  if (valid.length === 0) return text;

  const sorted = [...valid].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`(${sorted.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  if (parts.length <= 1) return text;

  const markClass = MARK_CLASS_BY_VARIANT[options?.variant ?? 'modal'];
  return parts.map((part, idx) =>
    idx % 2 === 1 && part.length > 0 ? (
      <mark key={idx} className={markClass}>
        {part}
      </mark>
    ) : (
      part
    )
  );
}
