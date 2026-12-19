export const CEFR_LEVELS = Object.freeze(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

const CEFR_SET = new Set(CEFR_LEVELS);

export function isValidCefrLevel(value) {
  return typeof value === 'string' && CEFR_SET.has(value.trim().toUpperCase());
}

export function normalizeGlossarySurface(surface) {
  return String(surface ?? '')
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\s+/g, ' ');
}

export function cleanSpeakableTerm(term) {
  return String(term ?? '')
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

function escapeRegexToken(token) {
  return String(token ?? '')
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/['’]/g, '[\\x27\\u2019]');
}

export function collectEntrySurfaces(entry) {
  const seen = new Set();
  const surfaces = [];
  const rawForms = Array.isArray(entry?.forms) ? entry.forms : [];

  for (const rawForm of rawForms) {
    if (typeof rawForm !== 'string') continue;
    const normalized = normalizeGlossarySurface(rawForm);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      surfaces.push(normalized);
    }
  }

  if (typeof entry?.term === 'string') {
    const cleaned = normalizeGlossarySurface(cleanSpeakableTerm(entry.term));
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      surfaces.push(cleaned);
    }
  }

  return surfaces;
}

export function buildGlossaryBoundaryRegex(surfaces, flagsOrOptions = 'gi') {
  const isOptionsObject =
    typeof flagsOrOptions === 'object' && flagsOrOptions !== null;
  const flags = isOptionsObject
    ? (flagsOrOptions.flags ?? 'gi')
    : typeof flagsOrOptions === 'string'
      ? flagsOrOptions
      : 'gi';
  const capture = isOptionsObject && Boolean(flagsOrOptions.capture);

  const unique = Array.from(
    new Set(
      Array.from(surfaces ?? [])
        .map((s) => normalizeGlossarySurface(s))
        .filter((s) => s.length > 0)
    )
  ).sort((a, b) => b.length - a.length || a.localeCompare(b));

  if (unique.length === 0) return null;

  const patterns = unique.map((surface) =>
    surface.split(' ').map(escapeRegexToken).join('\\s+')
  );
  const group = capture
    ? `(${patterns.join('|')})`
    : `(?:${patterns.join('|')})`;

  return new RegExp(
    `(?<![A-Za-z0-9\\x27\\u2019-])${group}(?![A-Za-z0-9\\x27\\u2019-])`,
    flags
  );
}
