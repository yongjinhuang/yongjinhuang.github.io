#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT_DIR = process.cwd();
const VAULTS_DIR = path.join(ROOT_DIR, 'public', 'vaults');
const LIFE_WELLNESS_DIR = path.join(VAULTS_DIR, 'life-wellness');
const EXPECTED_LIFE_OS_FOLDER_COUNT = 21;

const KEBAB_CASE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CJK_RE = /[一-鿿]/;
const IPA_SLASH_RE = /^\/.+\/$/;

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function normalizeGlossarySurface(surface) {
  return surface.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');
}

function escapeRegexToken(token) {
  return token
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/['’]/g, '[\\x27\\u2019]');
}

export function cleanSpeakableTerm(term) {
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

function buildEntryBoundaryRegex(entry) {
  const seen = new Set();
  const surfaces = [];

  if (Array.isArray(entry.forms)) {
    for (const rawForm of entry.forms) {
      if (!isNonEmptyString(rawForm)) continue;
      const normalized = normalizeGlossarySurface(rawForm);
      if (normalized && !seen.has(normalized)) {
        seen.add(normalized);
        surfaces.push(normalized);
      }
    }
  }

  if (isNonEmptyString(entry.term)) {
    const cleanedHeadword = normalizeGlossarySurface(
      cleanSpeakableTerm(entry.term)
    );
    if (cleanedHeadword && !seen.has(cleanedHeadword)) {
      seen.add(cleanedHeadword);
      surfaces.push(cleanedHeadword);
    }
  }

  if (surfaces.length === 0) return null;

  surfaces.sort((a, b) => b.length - a.length || a.localeCompare(b));
  const patterns = surfaces
    .map((surface) => surface.split(' ').map(escapeRegexToken).join('\\s+'))
    .filter(Boolean);

  if (patterns.length === 0) return null;

  return new RegExp(
    `(?<![A-Za-z0-9\\x27\\u2019-])(?:${patterns.join('|')})(?![A-Za-z0-9\\x27\\u2019-])`,
    'i'
  );
}

function parseCliArgs(argv) {
  let requireAllLifeOs = false;
  const onlyFolders = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--require-all-life-os') {
      requireAllLifeOs = true;
    } else if (arg === '--only') {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        onlyFolders.push(
          ...next
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        );
        i++;
      }
    } else if (arg.startsWith('--only=')) {
      const val = arg.slice('--only='.length);
      onlyFolders.push(
        ...val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
    }
  }

  return { requireAllLifeOs, onlyFolders };
}

function sortDirents(entries) {
  return [...entries].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  );
}

function discoverGlossaryFiles(vaultsDir) {
  const discovered = [];
  if (!fs.existsSync(vaultsDir)) return discovered;

  const vaultEntries = sortDirents(
    fs.readdirSync(vaultsDir, { withFileTypes: true })
  ).filter((e) => e.isDirectory());

  for (const vault of vaultEntries) {
    const vaultPath = path.join(vaultsDir, vault.name);
    const subEntries = sortDirents(
      fs.readdirSync(vaultPath, { withFileTypes: true })
    ).filter((e) => e.isDirectory() && e.name !== 'imgs');

    for (const sub of subEntries) {
      const subPath = path.join(vaultPath, sub.name);
      const subGlossaryPath = path.join(subPath, 'glossary.json');
      if (fs.existsSync(subGlossaryPath)) {
        discovered.push({
          vaultName: vault.name,
          dirPath: subPath,
          dirName: sub.name,
          relativeCategory: sub.name,
          folderLabel: `${vault.name}/${sub.name}`,
          filePath: subGlossaryPath,
        });
      }

      const nestedEntries = sortDirents(
        fs.readdirSync(subPath, { withFileTypes: true })
      ).filter((e) => e.isDirectory() && e.name !== 'imgs');

      for (const nested of nestedEntries) {
        const nestedPath = path.join(subPath, nested.name);
        const nestedGlossaryPath = path.join(nestedPath, 'glossary.json');
        if (fs.existsSync(nestedGlossaryPath)) {
          discovered.push({
            vaultName: vault.name,
            dirPath: nestedPath,
            dirName: nested.name,
            relativeCategory: `${sub.name}/${nested.name}`,
            folderLabel: `${vault.name}/${sub.name}/${nested.name}`,
            filePath: nestedGlossaryPath,
          });
        }
      }
    }
  }

  return discovered;
}

function verifySingleGlossary(item, errors) {
  const { dirPath, dirName, relativeCategory, folderLabel, filePath } = item;

  let rawJson;
  try {
    rawJson = fs.readFileSync(filePath, 'utf-8');
  } catch (err) {
    errors.push(
      `${folderLabel} -> glossary.json -> failed to read file: ${err.message}`
    );
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    errors.push(
      `${folderLabel} -> glossary.json -> invalid JSON: ${err.message}`
    );
    return;
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    errors.push(
      `${folderLabel} -> glossary.json -> root value must be a JSON object`
    );
    return;
  }

  // Check 1: category matches directory name, non-empty title, entries.length >= 25
  const category = isNonEmptyString(parsed.category)
    ? parsed.category.trim()
    : '';
  if (category !== dirName && category !== relativeCategory) {
    errors.push(
      `${folderLabel} -> glossary.json -> category "${parsed.category ?? ''}" does not match directory name "${dirName}"`
    );
  }

  if (!isNonEmptyString(parsed.title)) {
    errors.push(`${folderLabel} -> glossary.json -> missing or empty "title"`);
  }

  if (!Array.isArray(parsed.entries)) {
    errors.push(
      `${folderLabel} -> glossary.json -> "entries" must be an array`
    );
    return;
  }

  if (parsed.entries.length < 25) {
    errors.push(
      `${folderLabel} -> glossary.json -> entries.length is ${parsed.entries.length} (expected >= 25)`
    );
  }

  // Load all sibling .md files in this folder
  const mdFilenames = fs
    .readdirSync(dirPath)
    .filter((f) => /\.md$/i.test(f))
    .sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
    );

  const mdContentByStem = new Map();
  const entryCountByStem = new Map();

  for (const mdFilename of mdFilenames) {
    const stem = mdFilename.replace(/\.md$/i, '');
    const content = fs.readFileSync(path.join(dirPath, mdFilename), 'utf-8');
    mdContentByStem.set(stem, content);
    entryCountByStem.set(stem, 0);
  }

  const seenIds = new Set();

  // Checks 2 & 3: Per-entry validation and word-boundary matching in <sourceModule>.md
  for (let i = 0; i < parsed.entries.length; i++) {
    const entry = parsed.entries[i];
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      errors.push(
        `${folderLabel} -> entry[${i}] -> entry must be a JSON object`
      );
      continue;
    }

    const entryId = isNonEmptyString(entry.id) ? entry.id.trim() : '';
    const entryLabel = entryId || `entry[${i}]`;

    if (!entryId) {
      errors.push(`${folderLabel} -> ${entryLabel} -> missing or empty "id"`);
    } else {
      if (!KEBAB_CASE_RE.test(entryId)) {
        errors.push(
          `${folderLabel} -> ${entryLabel} -> id "${entryId}" must be kebab-case (/^[a-z0-9]+(?:-[a-z0-9]+)*$/)`
        );
      }
      if (seenIds.has(entryId)) {
        errors.push(
          `${folderLabel} -> ${entryLabel} -> duplicate entry id "${entryId}"`
        );
      } else {
        seenIds.add(entryId);
      }
    }

    if (!isNonEmptyString(entry.term)) {
      errors.push(`${folderLabel} -> ${entryLabel} -> missing or empty "term"`);
    }

    if (!Array.isArray(entry.forms) || entry.forms.length < 1) {
      errors.push(
        `${folderLabel} -> ${entryLabel} -> "forms" must be a non-empty array (forms.length >= 1)`
      );
    } else if (!entry.forms.every(isNonEmptyString)) {
      errors.push(
        `${folderLabel} -> ${entryLabel} -> every item in "forms" must be a non-empty string`
      );
    }

    if (!isNonEmptyString(entry.pos)) {
      errors.push(`${folderLabel} -> ${entryLabel} -> missing or empty "pos"`);
    }

    if (!isNonEmptyString(entry.domain)) {
      errors.push(
        `${folderLabel} -> ${entryLabel} -> missing or empty "domain"`
      );
    }

    if (
      !isNonEmptyString(entry.ukIpa) ||
      !IPA_SLASH_RE.test(entry.ukIpa.trim())
    ) {
      errors.push(
        `${folderLabel} -> ${entryLabel} -> ukIpa "${entry.ukIpa ?? ''}" must start and end with "/"`
      );
    }

    if (
      !isNonEmptyString(entry.usIpa) ||
      !IPA_SLASH_RE.test(entry.usIpa.trim())
    ) {
      errors.push(
        `${folderLabel} -> ${entryLabel} -> usIpa "${entry.usIpa ?? ''}" must start and end with "/"`
      );
    }

    const enDefLen = isNonEmptyString(entry.enDef)
      ? entry.enDef.trim().length
      : 0;
    if (enDefLen < 12) {
      errors.push(
        `${folderLabel} -> ${entryLabel} -> enDef length is ${enDefLen} (expected >= 12)`
      );
    }

    if (!isNonEmptyString(entry.zhDef) || !CJK_RE.test(entry.zhDef)) {
      errors.push(
        `${folderLabel} -> ${entryLabel} -> zhDef "${entry.zhDef ?? ''}" must contain CJK characters (/[一-鿿]/)`
      );
    }

    const exampleLen = isNonEmptyString(entry.example)
      ? entry.example.trim().length
      : 0;
    if (exampleLen < 12) {
      errors.push(
        `${folderLabel} -> ${entryLabel} -> example length is ${exampleLen} (expected >= 12)`
      );
    }

    const docQuoteLen = isNonEmptyString(entry.docQuote)
      ? entry.docQuote.trim().length
      : 0;
    if (docQuoteLen < 8) {
      errors.push(
        `${folderLabel} -> ${entryLabel} -> docQuote length is ${docQuoteLen} (expected >= 8)`
      );
    }

    if (!isNonEmptyString(entry.sourceModule)) {
      errors.push(
        `${folderLabel} -> ${entryLabel} -> missing or empty "sourceModule"`
      );
    } else {
      const sourceModule = entry.sourceModule.trim();
      if (!mdContentByStem.has(sourceModule)) {
        const strippedStem = sourceModule.replace(/\.md$/i, '');
        if (
          sourceModule !== strippedStem &&
          mdContentByStem.has(strippedStem)
        ) {
          errors.push(
            `${folderLabel} -> ${entryLabel} -> sourceModule "${sourceModule}" must be the .md filename stem without ".md" (use "${strippedStem}")`
          );
        } else {
          errors.push(
            `${folderLabel} -> ${entryLabel} -> sourceModule "${sourceModule}" does not match any .md file in ${folderLabel} (available stems: ${Array.from(mdContentByStem.keys()).join(', ')})`
          );
        }
      } else {
        entryCountByStem.set(
          sourceModule,
          (entryCountByStem.get(sourceModule) ?? 0) + 1
        );

        const mdContent = mdContentByStem.get(sourceModule);
        const boundaryRegex = buildEntryBoundaryRegex(entry);
        if (!boundaryRegex || !boundaryRegex.test(mdContent)) {
          errors.push(
            `${folderLabel} -> ${entryLabel} -> none of forms ${JSON.stringify(entry.forms ?? [])} matched word-boundary regex inside ${sourceModule}.md`
          );
        }
      }
    }
  }

  // Check 4: Every .md file in that folder is represented by >= 3 entries (sourceModule)
  for (const [stem, count] of entryCountByStem.entries()) {
    if (count < 3) {
      errors.push(
        `${folderLabel} -> ${stem}.md -> represented by ${count} entries via sourceModule (expected >= 3)`
      );
    }
  }
}

function main() {
  const { requireAllLifeOs, onlyFolders } = parseCliArgs(
    process.argv.slice(2)
  );
  const errors = [];

  // Check 5: When --require-all-life-os is passed, assert all 21 subdirectories of public/vaults/life-wellness/ have a passing glossary.json
  if (requireAllLifeOs) {
    if (!fs.existsSync(LIFE_WELLNESS_DIR)) {
      errors.push(
        `life-wellness -> directory -> missing ${LIFE_WELLNESS_DIR}`
      );
    } else {
      const lifeOsDirs = sortDirents(
        fs.readdirSync(LIFE_WELLNESS_DIR, { withFileTypes: true })
      ).filter((e) => e.isDirectory() && e.name !== 'imgs');

      if (lifeOsDirs.length < EXPECTED_LIFE_OS_FOLDER_COUNT) {
        errors.push(
          `life-wellness -> directory -> found ${lifeOsDirs.length} subdirectories (expected ${EXPECTED_LIFE_OS_FOLDER_COUNT})`
        );
      }

      for (const sub of lifeOsDirs) {
        const glossaryPath = path.join(
          LIFE_WELLNESS_DIR,
          sub.name,
          'glossary.json'
        );
        if (!fs.existsSync(glossaryPath)) {
          errors.push(
            `life-wellness/${sub.name} -> glossary.json -> missing required Life OS glossary.json`
          );
        }
      }
    }
  }

  let discovered = discoverGlossaryFiles(VAULTS_DIR);

  if (onlyFolders.length > 0) {
    const onlySet = new Set(onlyFolders);
    for (const target of onlySet) {
      const found = discovered.some(
        (item) =>
          item.dirName === target ||
          item.relativeCategory === target ||
          item.folderLabel === target
      );
      if (!found) {
        errors.push(
          `${target} -> glossary.json -> missing glossary.json (requested via --only)`
        );
      }
    }
    discovered = discovered.filter(
      (item) =>
        onlySet.has(item.dirName) ||
        onlySet.has(item.relativeCategory) ||
        onlySet.has(item.folderLabel)
    );
  }

  for (const item of discovered) {
    verifySingleGlossary(item, errors);
  }

  if (errors.length > 0) {
    for (const err of errors) {
      console.error(`ERROR: ${err}`);
    }
    console.error(
      `FAIL (${discovered.length} glossary.json files verified, ${errors.length} error${errors.length === 1 ? '' : 's'})`
    );
    process.exit(1);
  }

  console.log(
    `PASS (${discovered.length} glossary.json files verified, 0 errors)`
  );
}

main();
