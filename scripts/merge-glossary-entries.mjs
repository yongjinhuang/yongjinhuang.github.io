#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const LIFE_WELLNESS_DIR = path.join(
  REPO_ROOT,
  'public',
  'vaults',
  'life-wellness'
);

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IPA_RE = /^\/.+\/$/;
const CJK_RE = /[一-鿿]/;

function normalizeSurface(s) {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\s+/g, ' ');
}

function cleanSpeakableTerm(term) {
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
  return token
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/['’]/g, '[\\x27\\u2019]');
}

function buildBoundaryRegex(forms) {
  const surfaces = forms.map(normalizeSurface).filter(Boolean);
  if (surfaces.length === 0) return null;
  const patterns = surfaces
    .sort((a, b) => b.length - a.length)
    .map((s) => s.split(' ').map(escapeRegexToken).join('\\s+'));
  return new RegExp(
    `(?<![A-Za-z0-9\\x27\\u2019-])(?:${patterns.join('|')})(?![A-Za-z0-9\\x27\\u2019-])`,
    'i'
  );
}

function stripPlainMarkdown(text) {
  return String(text ?? '')
    .replace(/`/g, '')
    .replace(/\*+([^*]+)\*+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function main() {
  const args = process.argv.slice(2);
  const deleteInput = args.includes('--delete-input');
  const positional = args.filter((a) => !a.startsWith('--'));
  const [folder, inputFile] = positional;

  if (!folder || !inputFile) {
    console.error(
      'Usage: node scripts/merge-glossary-entries.mjs <life-wellness-folder> <delta.json> [--delete-input]'
    );
    process.exit(2);
  }

  const folderDir = path.join(LIFE_WELLNESS_DIR, folder);
  const glossaryPath = path.join(folderDir, 'glossary.json');
  if (!fs.existsSync(glossaryPath)) {
    console.error(`Missing glossary file: ${glossaryPath}`);
    process.exit(2);
  }

  const glossary = JSON.parse(fs.readFileSync(glossaryPath, 'utf8'));
  const rawDelta = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
  const candidates = Array.isArray(rawDelta)
    ? rawDelta
    : Array.isArray(rawDelta?.entries)
      ? rawDelta.entries
      : [];

  const mdByStem = new Map();
  for (const name of fs.readdirSync(folderDir)) {
    if (/\.md$/i.test(name)) {
      mdByStem.set(
        name.replace(/\.md$/i, ''),
        fs.readFileSync(path.join(folderDir, name), 'utf8')
      );
    }
  }

  const seenIds = new Set(glossary.entries.map((e) => e.id));
  const seenHeadwords = new Set(
    glossary.entries.map((e) => normalizeSurface(cleanSpeakableTerm(e.term)))
  );

  let added = 0;
  const skipped = [];

  for (const raw of candidates) {
    if (!raw || typeof raw !== 'object') continue;
    const id = String(raw.id ?? '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/-{2,}/g, '-');

    const term = String(raw.term ?? '').trim();
    const normHead = normalizeSurface(cleanSpeakableTerm(term));

    if (!id || !KEBAB_RE.test(id)) {
      skipped.push({ id: raw.id, reason: 'invalid id' });
      continue;
    }
    if (seenIds.has(id) || (normHead && seenHeadwords.has(normHead))) {
      skipped.push({ id, reason: 'already exists' });
      continue;
    }

    const forms = Array.isArray(raw.forms)
      ? raw.forms.map((f) => String(f ?? '').trim()).filter(Boolean)
      : [];
    const pos = String(raw.pos ?? '').trim();
    const domain = String(raw.domain ?? '').trim();
    const ukIpa = String(raw.ukIpa ?? '').trim();
    const usIpa = String(raw.usIpa ?? '').trim();
    const enDef = stripPlainMarkdown(raw.enDef);
    const zhDef = stripPlainMarkdown(raw.zhDef);
    const example = stripPlainMarkdown(raw.example);
    const docQuote = stripPlainMarkdown(raw.docQuote);
    const sourceModule = String(raw.sourceModule ?? '')
      .trim()
      .replace(/\.md$/i, '');

    if (
      !term ||
      forms.length === 0 ||
      !pos ||
      !domain ||
      !IPA_RE.test(ukIpa) ||
      !IPA_RE.test(usIpa) ||
      enDef.length < 12 ||
      !CJK_RE.test(zhDef) ||
      example.length < 12 ||
      docQuote.length < 8 ||
      !mdByStem.has(sourceModule)
    ) {
      skipped.push({
        id,
        reason: `schema/sourceModule check failed (sourceModule=${sourceModule})`,
      });
      continue;
    }

    const re = buildBoundaryRegex([
      ...forms,
      cleanSpeakableTerm(term),
    ]);
    const mdText = mdByStem.get(sourceModule);
    if (!re || !re.test(mdText)) {
      skipped.push({
        id,
        reason: `forms ${JSON.stringify(forms)} did not match in ${sourceModule}.md`,
      });
      continue;
    }

    const cleanEntry = {
      id,
      term,
      forms,
      pos,
      ...(raw.cefr ? { cefr: String(raw.cefr).trim() } : {}),
      ...(raw.register ? { register: String(raw.register).trim() } : {}),
      domain,
      ukIpa,
      usIpa,
      enDef,
      zhDef,
      example,
      docQuote,
      sourceModule,
    };

    glossary.entries.push(cleanEntry);
    seenIds.add(id);
    if (normHead) seenHeadwords.add(normHead);
    added += 1;
  }

  glossary.entries.sort((a, b) =>
    a.sourceModule.localeCompare(b.sourceModule, undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  );

  fs.writeFileSync(glossaryPath, `${JSON.stringify(glossary, null, 2)}\n`);
  if (deleteInput && fs.existsSync(inputFile)) {
    fs.unlinkSync(inputFile);
  }

  console.log(
    JSON.stringify({
      folder,
      added,
      skippedCount: skipped.length,
      skipped: skipped.slice(0, 10),
      totalEntries: glossary.entries.length,
    })
  );
}

main();
