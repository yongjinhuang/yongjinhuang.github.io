import {
  CEFR_LEVELS,
  isValidCefrLevel,
  collectEntrySurfaces,
  buildGlossaryBoundaryRegex,
} from '../lib/docs/glossary-surface.mjs';

export const KEBAB_CASE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const IPA_SLASH_RE = /^\/.+\/$/;
export const CJK_RE = /[\u4e00-\u9fff]/;

export const MIN_EN_DEF_LEN = 12;
export const MIN_EXAMPLE_LEN = 12;
export const MIN_DOC_QUOTE_LEN = 8;

export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateGlossaryEntrySchema(entry, ctx = {}) {
  const { folderLabel = '', entryLabel, index, mdContentByStem } = ctx;
  const fallbackLabel =
    entryLabel ??
    (entry && typeof entry === 'object' && isNonEmptyString(entry.id)
      ? entry.id.trim()
      : index !== undefined
        ? `entry[${index}]`
        : 'entry');
  const prefix = folderLabel ? `${folderLabel} -> ${fallbackLabel} -> ` : '';
  const errors = [];

  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
    errors.push(`${prefix}entry must be a JSON object`);
    return errors;
  }

  const entryId = isNonEmptyString(entry.id) ? entry.id.trim() : '';
  if (!entryId) {
    errors.push(`${prefix}missing or empty "id"`);
  } else if (!KEBAB_CASE_RE.test(entryId)) {
    errors.push(
      `${prefix}id "${entryId}" must be kebab-case (${KEBAB_CASE_RE})`
    );
  }

  if (!isNonEmptyString(entry.term)) {
    errors.push(`${prefix}missing or empty "term"`);
  }

  if (!Array.isArray(entry.forms) || entry.forms.length < 1) {
    errors.push(
      `${prefix}"forms" must be a non-empty array (forms.length >= 1)`
    );
  } else if (!entry.forms.every(isNonEmptyString)) {
    errors.push(`${prefix}every item in "forms" must be a non-empty string`);
  }

  if (!isNonEmptyString(entry.pos)) {
    errors.push(`${prefix}missing or empty "pos"`);
  }

  if (entry.cefr !== undefined && !isValidCefrLevel(entry.cefr)) {
    errors.push(
      `${prefix}cefr "${entry.cefr}" must be one of ${CEFR_LEVELS.join(', ')}`
    );
  }

  if (!isNonEmptyString(entry.domain)) {
    errors.push(`${prefix}missing or empty "domain"`);
  }

  if (
    !isNonEmptyString(entry.ukIpa) ||
    !IPA_SLASH_RE.test(entry.ukIpa.trim())
  ) {
    errors.push(
      `${prefix}ukIpa "${entry.ukIpa ?? ''}" must start and end with "/"`
    );
  }

  if (
    !isNonEmptyString(entry.usIpa) ||
    !IPA_SLASH_RE.test(entry.usIpa.trim())
  ) {
    errors.push(
      `${prefix}usIpa "${entry.usIpa ?? ''}" must start and end with "/"`
    );
  }

  const enDefLen = isNonEmptyString(entry.enDef)
    ? entry.enDef.trim().length
    : 0;
  if (enDefLen < MIN_EN_DEF_LEN) {
    errors.push(
      `${prefix}enDef length is ${enDefLen} (expected >= ${MIN_EN_DEF_LEN})`
    );
  }

  if (!isNonEmptyString(entry.zhDef) || !CJK_RE.test(entry.zhDef)) {
    errors.push(
      `${prefix}zhDef "${entry.zhDef ?? ''}" must contain CJK characters (${CJK_RE})`
    );
  }

  const exampleLen = isNonEmptyString(entry.example)
    ? entry.example.trim().length
    : 0;
  if (exampleLen < MIN_EXAMPLE_LEN) {
    errors.push(
      `${prefix}example length is ${exampleLen} (expected >= ${MIN_EXAMPLE_LEN})`
    );
  }

  const docQuoteLen = isNonEmptyString(entry.docQuote)
    ? entry.docQuote.trim().length
    : 0;
  if (docQuoteLen < MIN_DOC_QUOTE_LEN) {
    errors.push(
      `${prefix}docQuote length is ${docQuoteLen} (expected >= ${MIN_DOC_QUOTE_LEN})`
    );
  }

  if (!isNonEmptyString(entry.sourceModule)) {
    errors.push(`${prefix}missing or empty "sourceModule"`);
  } else if (mdContentByStem instanceof Map) {
    const sourceModule = entry.sourceModule.trim();
    if (!mdContentByStem.has(sourceModule)) {
      const strippedStem = sourceModule.replace(/\.md$/i, '');
      if (sourceModule !== strippedStem && mdContentByStem.has(strippedStem)) {
        errors.push(
          `${prefix}sourceModule "${sourceModule}" must be the .md filename stem without ".md" (use "${strippedStem}")`
        );
      } else {
        const locationSuffix = folderLabel ? ` in ${folderLabel}` : '';
        errors.push(
          `${prefix}sourceModule "${sourceModule}" does not match any .md file${locationSuffix} (available stems: ${Array.from(mdContentByStem.keys()).join(', ')})`
        );
      }
    } else {
      const mdContent = mdContentByStem.get(sourceModule);
      const boundaryRegex = buildGlossaryBoundaryRegex(
        collectEntrySurfaces(entry),
        'i'
      );
      if (!boundaryRegex || !boundaryRegex.test(mdContent)) {
        errors.push(
          `${prefix}none of term ${JSON.stringify(entry.term ?? '')} or forms ${JSON.stringify(entry.forms ?? [])} matched word-boundary regex inside ${sourceModule}.md`
        );
      }
    }
  }

  return errors;
}
