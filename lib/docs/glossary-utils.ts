import type {
  FolderGlossary,
  GlossaryEntry,
  InterviewFileMeta,
  SearchHeadingItem,
} from '../../types/docs';

export interface GlossaryMatcher {
  readonly regex: RegExp;
  readonly formToEntryId: ReadonlyMap<string, string>;
  readonly entryMap: ReadonlyMap<string, GlossaryEntry>;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function normalizeGlossarySurface(surface: string): string {
  return surface.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');
}

function escapeRegexToken(token: string): string {
  return token
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/['’]/g, '[\\x27\\u2019]');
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

    seenIds.add(id);
    entries.push({
      id,
      term: raw.term.trim(),
      forms,
      pos: raw.pos.trim(),
      ...(isNonEmptyString(raw.cefr) ? { cefr: raw.cefr.trim() } : {}),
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

export function cleanSpeakableTerm(term: string): string {
  return term
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\bone['’]s\b/gi, 'your')
    .replace(/\bsb['’]s\b/gi, "somebody's")
    .replace(/\b(?:sb\/sth|sth\/sb)\b/gi, ' ')
    .replace(/\bsb\b/gi, 'somebody')
    .replace(/\bsth\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const matcherCache = new WeakMap<FolderGlossary, GlossaryMatcher>();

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

  const patterns = sortedSurfaces.map((surface) =>
    surface.split(' ').map(escapeRegexToken).join('\\s+')
  );

  const regex = new RegExp(
    `(?<![A-Za-z0-9\\x27\\u2019-])(?:${patterns.join('|')})(?![A-Za-z0-9\\x27\\u2019-])`,
    'gi'
  );

  const matcher: GlossaryMatcher = {
    regex,
    formToEntryId,
    entryMap,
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
      entry.pos,
      entry.domain,
      entry.enDef,
      entry.zhDef,
      entry.example,
      entry.docQuote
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
