import type {
  CefrLevel,
  FolderGlossary,
  GlossaryEntry,
  InterviewFileMeta,
  SearchHeadingItem,
} from '../../types/docs';
import {
  buildGlossaryBoundaryRegex,
  cleanSpeakableTerm,
  collectEntrySurfaces,
  escapeRegexToken,
  isValidCefrLevel,
  normalizeGlossarySurface,
} from './glossary-surface.mjs';

export { cleanSpeakableTerm, normalizeGlossarySurface };

export interface GlossaryMatcher {
  readonly regex: RegExp;
  readonly formToEntryId: ReadonlyMap<string, string>;
  readonly entryMap: ReadonlyMap<string, GlossaryEntry>;
  readonly minSurfaceLength: number;
  readonly requiresAsciiLetter: boolean;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function parseFolderGlossary(
  rawJson: string,
  fallbackCategory?: string
): FolderGlossary | null {
  if (!isNonEmptyString(rawJson)) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null) return null;
  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.entries) || record.entries.length === 0) {
    return null;
  }

  const entries: GlossaryEntry[] = [];
  const seenIds = new Set<string>();

  for (const item of record.entries) {
    if (typeof item !== 'object' || item === null) continue;
    const raw = item as Record<string, unknown>;

    if (
      !isNonEmptyString(raw.id) ||
      !isNonEmptyString(raw.term) ||
      !isNonEmptyString(raw.pos) ||
      !isNonEmptyString(raw.domain) ||
      !isNonEmptyString(raw.ukIpa) ||
      !isNonEmptyString(raw.usIpa) ||
      !isNonEmptyString(raw.enDef) ||
      !isNonEmptyString(raw.zhDef) ||
      !isNonEmptyString(raw.example) ||
      !isNonEmptyString(raw.docQuote) ||
      !isNonEmptyString(raw.sourceModule) ||
      !Array.isArray(raw.forms)
    ) {
      continue;
    }

    const id = raw.id.trim();
    if (seenIds.has(id)) continue;

    const forms = raw.forms.filter(isNonEmptyString).map((form) => form.trim());
    if (forms.length === 0) continue;

    const normalizedCefr = isNonEmptyString(raw.cefr)
      ? raw.cefr.trim().toUpperCase()
      : undefined;
    const cefr: CefrLevel | undefined =
      normalizedCefr && isValidCefrLevel(normalizedCefr)
        ? normalizedCefr
        : undefined;

    seenIds.add(id);
    entries.push({
      id,
      term: raw.term.trim(),
      forms,
      pos: raw.pos.trim(),
      ...(cefr ? { cefr } : {}),
      ...(isNonEmptyString(raw.register)
        ? { register: raw.register.trim() }
        : {}),
      domain: raw.domain.trim(),
      ukIpa: raw.ukIpa.trim(),
      usIpa: raw.usIpa.trim(),
      enDef: raw.enDef.trim(),
      zhDef: raw.zhDef.trim(),
      example: raw.example.trim(),
      docQuote: raw.docQuote.trim(),
      sourceModule: raw.sourceModule.trim(),
    });
  }

  if (entries.length === 0) return null;

  const category = isNonEmptyString(record.category)
    ? record.category.trim()
    : fallbackCategory?.trim() || 'general';
  const title = isNonEmptyString(record.title)
    ? record.title.trim()
    : 'Vocabulary, Idioms & Expressions';
  const description = isNonEmptyString(record.description)
    ? record.description.trim()
    : undefined;

  return {
    category,
    title,
    ...(description ? { description } : {}),
    entries,
  };
}

const matcherCache = new WeakMap<FolderGlossary, GlossaryMatcher>();

export function buildEntryHighlightRegex(entry: GlossaryEntry): RegExp | null {
  const surfaces = collectEntrySurfaces(entry);
  if (surfaces.length === 0) return null;

  surfaces.sort((a, b) => b.length - a.length || a.localeCompare(b));
  const patterns = surfaces
    .map((surface) =>
      surface.split(' ').filter(Boolean).map(escapeRegexToken).join('\\s+')
    )
    .filter(Boolean);
  if (patterns.length === 0) return null;

  try {
    return new RegExp(
      `(?<![A-Za-z0-9\\x27\\u2019-])(${patterns.join('|')})(?![A-Za-z0-9\\x27\\u2019-])`,
      'gi'
    );
  } catch {
    return null;
  }
}

export function compileGlossaryMatcher(
  glossary: FolderGlossary | null | undefined
): GlossaryMatcher | null {
  if (!glossary || glossary.entries.length === 0) return null;

  const cached = matcherCache.get(glossary);
  if (cached) return cached;

  const formToEntryId = new Map<string, string>();
  const entryMap = new Map<string, GlossaryEntry>();

  for (const entry of glossary.entries) {
    entryMap.set(entry.id, entry);
    for (const rawForm of entry.forms) {
      const normalized = normalizeGlossarySurface(rawForm);
      if (normalized && !formToEntryId.has(normalized)) {
        formToEntryId.set(normalized, entry.id);
      }
    }
  }

  for (const entry of glossary.entries) {
    const cleanedHeadword = normalizeGlossarySurface(
      cleanSpeakableTerm(entry.term)
    );
    if (cleanedHeadword && !formToEntryId.has(cleanedHeadword)) {
      formToEntryId.set(cleanedHeadword, entry.id);
    }
  }

  const sortedSurfaces = Array.from(formToEntryId.keys()).sort(
    (a, b) => b.length - a.length || a.localeCompare(b)
  );
  if (sortedSurfaces.length === 0) return null;

  const regex = buildGlossaryBoundaryRegex(sortedSurfaces, 'gi');
  if (!regex) return null;

  let minSurfaceLength = Infinity;
  for (let i = 0; i < sortedSurfaces.length; i++) {
    const len = sortedSurfaces[i].length;
    if (len < minSurfaceLength) minSurfaceLength = len;
  }
  const requiresAsciiLetter = sortedSurfaces.every((s) => /[a-z]/i.test(s));

  const matcher: GlossaryMatcher = {
    regex,
    formToEntryId,
    entryMap,
    minSurfaceLength,
    requiresAsciiLetter,
  };
  matcherCache.set(glossary, matcher);
  return matcher;
}

export function extractGlossarySearchData(glossary: FolderGlossary): {
  readonly headings: readonly SearchHeadingItem[];
  readonly text: string;
} {
  const headings: SearchHeadingItem[] = glossary.entries.map((entry) => ({
    level: 3,
    text: `${entry.term} — ${entry.zhDef}`,
    slug: `term-${entry.id}`,
  }));

  const textParts: string[] = [glossary.title];
  if (glossary.description) {
    textParts.push(glossary.description);
  }

  for (const entry of glossary.entries) {
    textParts.push(
      entry.term,
      entry.forms.join(' '),
      entry.domain,
      entry.enDef,
      entry.zhDef
    );
  }

  return {
    headings,
    text: textParts.join(' ').replace(/\s+/g, ' ').trim(),
  };
}

export function findFolderGlossaryMeta(
  files: readonly InterviewFileMeta[],
  category: string
): InterviewFileMeta | null {
  if (!category || !Array.isArray(files) || files.length === 0) return null;
  return (
    files.find((f) => f.category === category && f.kind === 'glossary') ?? null
  );
}
