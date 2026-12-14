#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CEFR_LEVELS,
  isValidCefrLevel,
  normalizeGlossarySurface,
  cleanSpeakableTerm,
  collectEntrySurfaces,
  buildGlossaryBoundaryRegex,
} from '../lib/docs/glossary-surface.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const VAULTS_DIR = path.join(REPO_ROOT, 'public', 'vaults');
const DEFAULT_VAULT = 'life-wellness';

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IPA_RE = /^\/.+\/$/;
const CJK_RE = /[一-鿿]/;

function stripPlainMarkdown(text) {
  return String(text ?? '')
    .replace(/`/g, '')
    .replace(/\*+([^*]+)\*+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseCliArgs(argv) {
  let deleteInput = false;
  let vault = null;
  const positional = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--delete-input') {
      deleteInput = true;
    } else if (arg === '--vault') {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        vault = next.trim();
        i++;
      }
    } else if (arg.startsWith('--vault=')) {
      vault = arg.slice('--vault='.length).trim();
    } else if (!arg.startsWith('--')) {
      positional.push(arg);
    }
  }

  return { deleteInput, vault, positional };
}

function resolveFolderDir(folder, vault) {
  const normalizedFolder = folder.replace(/^\/+|\/+$/g, '');
  let targetDir;

  if (vault) {
    targetDir = path.resolve(VAULTS_DIR, vault, normalizedFolder);
  } else {
    const slashIdx = normalizedFolder.indexOf('/');
    const firstSeg = slashIdx !== -1 ? normalizedFolder.slice(0, slashIdx) : '';
    const candidateVault = firstSeg ? path.join(VAULTS_DIR, firstSeg) : '';
    if (
      candidateVault &&
      fs.existsSync(candidateVault) &&
      fs.statSync(candidateVault).isDirectory()
    ) {
      targetDir = path.resolve(VAULTS_DIR, normalizedFolder);
    } else {
      targetDir = path.resolve(VAULTS_DIR, DEFAULT_VAULT, normalizedFolder);
    }
  }

  const rel = path.relative(VAULTS_DIR, targetDir);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Folder resolves outside ${VAULTS_DIR}: ${folder}`);
  }
  return targetDir;
}

function main() {
  const { deleteInput, vault, positional } = parseCliArgs(
    process.argv.slice(2)
  );
  const [folder, inputFile] = positional;

  if (!folder || !inputFile) {
    console.error(
      'Usage: node scripts/merge-glossary-entries.mjs [--vault <vault>] <folder|vault/folder> <delta.json> [--delete-input]'
    );
    process.exit(2);
  }

  const folderDir = resolveFolderDir(folder, vault);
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
    glossary.entries.map((e) =>
      normalizeGlossarySurface(cleanSpeakableTerm(e.term))
    )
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
    const normHead = normalizeGlossarySurface(cleanSpeakableTerm(term));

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
    const rawCefr =
      raw.cefr !== undefined && raw.cefr !== null
        ? String(raw.cefr).trim()
        : '';

    if (rawCefr && !isValidCefrLevel(rawCefr)) {
      skipped.push({
        id,
        reason: `invalid cefr "${rawCefr}" (expected one of ${CEFR_LEVELS.join(', ')})`,
      });
      continue;
    }
    const cefr = rawCefr ? rawCefr.toUpperCase() : '';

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

    const re = buildGlossaryBoundaryRegex(
      collectEntrySurfaces({ term, forms }),
      'i'
    );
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
      ...(cefr ? { cefr } : {}),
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
      resolvedFolder: path
        .relative(VAULTS_DIR, folderDir)
        .split(path.sep)
        .join('/'),
      added,
      skippedCount: skipped.length,
      skipped: skipped.slice(0, 10),
      totalEntries: glossary.entries.length,
    })
  );
}

main();
