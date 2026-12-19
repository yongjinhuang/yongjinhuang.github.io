import type {
  PreprocessedHeadingRecord,
  PreprocessedSearchRecord,
} from '../../types/docs';

export interface SearchResultMatch {
  readonly key: string;
  readonly vault: string;
  readonly vaultLabel: string;
  readonly categoryLabel: string;
  readonly slug: string;
  readonly title: string;
  readonly matchedHeadings: readonly PreprocessedHeadingRecord[];
  readonly snippet: string | null;
  readonly score: number;
}

interface ScoredSearchCandidate {
  readonly record: PreprocessedSearchRecord;
  readonly matchedHeadings: readonly PreprocessedHeadingRecord[];
  readonly firstBodyMatchIdx: number;
  readonly score: number;
}

const DEFAULT_MAX_SEARCH_RESULTS = 30;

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

export function extractMatchSnippet(
  fullText: string,
  firstIdx: number
): string | null {
  if (!fullText || firstIdx < 0) return null;

  const radius = 64;
  let start = Math.max(0, firstIdx - 42);
  let end = Math.min(fullText.length, firstIdx + radius + 42);
  if (start > 0) {
    const nextSpace = fullText.indexOf(' ', start);
    if (nextSpace > 0 && nextSpace - start < 14) start = nextSpace + 1;
  }
  if (end < fullText.length) {
    const prevSpace = fullText.lastIndexOf(' ', end);
    if (prevSpace > firstIdx && end - prevSpace < 14) end = prevSpace;
  }
  const slice = fullText.slice(start, end).trim();
  return `${start > 0 ? '…' : ''}${slice}${end < fullText.length ? '…' : ''}`;
}

export function scoreSearchRecord(
  record: PreprocessedSearchRecord,
  lowerTokens: readonly string[],
  joinedQuery?: string,
  currentVault?: string
): ScoredSearchCandidate | null {
  const tokenCount = lowerTokens.length;
  if (tokenCount === 0) return null;

  const { lowerTitle, lowerCategory, lowerVault, lowerText, headings } = record;
  let tokenScore = 0;
  let firstBodyMatchIdx = -1;

  for (let t = 0; t < tokenCount; t++) {
    const token = lowerTokens[t];
    const inTitle = lowerTitle.includes(token);
    const inCat = lowerCategory.includes(token);
    const inVault = !inCat && lowerVault.includes(token);

    if (inTitle) tokenScore += 35;
    if (inCat) tokenScore += 15;

    let bodyIdx = -1;
    if (lowerText.length > 0) {
      bodyIdx = lowerText.indexOf(token);
      if (
        bodyIdx >= 0 &&
        (firstBodyMatchIdx === -1 || bodyIdx < firstBodyMatchIdx)
      ) {
        firstBodyMatchIdx = bodyIdx;
      }
    }

    if (!inTitle && !inCat && !inVault && bodyIdx < 0) {
      let inHeading = false;
      for (let h = 0; h < headings.length; h++) {
        if (headings[h].lowerText.includes(token)) {
          inHeading = true;
          break;
        }
      }
      if (!inHeading) {
        return null;
      }
    }
  }

  const matchedHeadings: PreprocessedHeadingRecord[] = [];
  for (let h = 0; h < headings.length && matchedHeadings.length < 2; h++) {
    const heading = headings[h];
    for (let t = 0; t < tokenCount; t++) {
      if (heading.lowerText.includes(lowerTokens[t])) {
        matchedHeadings.push(heading);
        break;
      }
    }
  }

  const phrase = joinedQuery ?? lowerTokens.join(' ');
  let score =
    (currentVault && record.vault === currentVault ? 6 : 0) + tokenScore;
  if (lowerTitle === phrase) score += 150;
  else if (lowerTitle.startsWith(phrase)) score += 100;
  else if (lowerTitle.includes(phrase)) score += 70;

  if (matchedHeadings.length > 0) score += 28;
  if (firstBodyMatchIdx >= 0) score += 10;

  return {
    record,
    matchedHeadings,
    firstBodyMatchIdx,
    score,
  };
}

export function rankSearchRecords(
  records: readonly PreprocessedSearchRecord[],
  queryOrTokens: string | readonly string[],
  options?: {
    readonly currentVault?: string;
    readonly maxResults?: number;
  }
): readonly SearchResultMatch[] {
  const rawTokens =
    typeof queryOrTokens === 'string'
      ? tokenizeSearchQuery(queryOrTokens)
      : queryOrTokens;
  const lowerTokens: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const lower = rawTokens[i].trim().toLowerCase();
    if (lower) lowerTokens.push(lower);
  }
  if (lowerTokens.length === 0 || records.length === 0) return [];

  const joinedQuery = lowerTokens.join(' ');
  const currentVault = options?.currentVault;
  const maxResults = options?.maxResults ?? DEFAULT_MAX_SEARCH_RESULTS;
  const candidates: ScoredSearchCandidate[] = [];

  for (let i = 0; i < records.length; i++) {
    const scored = scoreSearchRecord(
      records[i],
      lowerTokens,
      joinedQuery,
      currentVault
    );
    if (scored) {
      candidates.push(scored);
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const top = candidates.slice(0, maxResults);

  return top.map(({ record, matchedHeadings, firstBodyMatchIdx, score }) => ({
    key: record.key,
    vault: record.vault,
    vaultLabel: record.vaultLabel,
    categoryLabel: record.categoryLabel,
    slug: record.slug,
    title: record.title,
    matchedHeadings,
    snippet:
      firstBodyMatchIdx >= 0
        ? extractMatchSnippet(record.text, firstBodyMatchIdx)
        : null,
    score,
  }));
}
