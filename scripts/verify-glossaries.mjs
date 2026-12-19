#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import {
  isNonEmptyString,
  validateGlossaryEntrySchema,
} from './glossary-schema.mjs';

const ROOT_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);
const VAULTS_DIR = path.join(ROOT_DIR, 'public', 'vaults');
const LIFE_WELLNESS_DIR = path.join(VAULTS_DIR, 'life-wellness');

function parseCliArgs(argv) {
  let requireAllLifeOs = false;
  let strictCoverage = false;
  const onlyFolders = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--require-all-life-os') {
      requireAllLifeOs = true;
    } else if (arg === '--strict-coverage') {
      strictCoverage = true;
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

  return { requireAllLifeOs, strictCoverage, onlyFolders };
}

function sortDirents(entries) {
  return [...entries].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  );
}

function walkVaultSubdirs(vaultName, dirPath, relParts, discovered) {
  const glossaryPath = path.join(dirPath, 'glossary.json');
  if (fs.existsSync(glossaryPath)) {
    const isTopLevel = relParts.length === 0;
    const relativeCategory = isTopLevel ? vaultName : relParts.join('/');
    const dirName = isTopLevel ? vaultName : relParts[relParts.length - 1];
    const folderLabel = isTopLevel
      ? vaultName
      : `${vaultName}/${relativeCategory}`;
    discovered.push({
      vaultName,
      dirPath,
      dirName,
      relativeCategory,
      folderLabel,
      filePath: glossaryPath,
    });
  }

  const childEntries = sortDirents(
    fs.readdirSync(dirPath, { withFileTypes: true })
  ).filter((e) => e.isDirectory() && e.name !== 'imgs');

  for (const child of childEntries) {
    walkVaultSubdirs(
      vaultName,
      path.join(dirPath, child.name),
      [...relParts, child.name],
      discovered
    );
  }
}

function discoverGlossaryFiles(vaultsDir) {
  const discovered = [];
  if (!fs.existsSync(vaultsDir)) return discovered;

  const vaultEntries = sortDirents(
    fs.readdirSync(vaultsDir, { withFileTypes: true })
  ).filter((e) => e.isDirectory());

  for (const vault of vaultEntries) {
    walkVaultSubdirs(
      vault.name,
      path.join(vaultsDir, vault.name),
      [],
      discovered
    );
  }

  return discovered;
}

function verifySingleGlossary(item, errors, { strictCoverage = false } = {}) {
  const {
    vaultName,
    dirPath,
    dirName,
    relativeCategory,
    folderLabel,
    filePath,
  } = item;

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

    if (entryId) {
      if (seenIds.has(entryId)) {
        errors.push(
          `${folderLabel} -> ${entryLabel} -> duplicate entry id "${entryId}"`
        );
      } else {
        seenIds.add(entryId);
      }
    }

    const entryErrors = validateGlossaryEntrySchema(entry, {
      folderLabel,
      entryLabel,
      index: i,
      mdContentByStem,
    });
    errors.push(...entryErrors);

    if (isNonEmptyString(entry.sourceModule)) {
      const sourceModule = entry.sourceModule.trim();
      if (mdContentByStem.has(sourceModule)) {
        entryCountByStem.set(
          sourceModule,
          (entryCountByStem.get(sourceModule) ?? 0) + 1
        );
      }
    }
  }

  // Check 4: Every .md file in that folder is represented by >= 3 entries (sourceModule)
  // Enforced for life-wellness by default, or across all vaults with --strict-coverage
  if (strictCoverage || vaultName === 'life-wellness') {
    for (const [stem, count] of entryCountByStem.entries()) {
      if (count < 3) {
        errors.push(
          `${folderLabel} -> ${stem}.md -> represented by ${count} entries via sourceModule (expected >= 3)`
        );
      }
    }
  }
}

function main() {
  const { requireAllLifeOs, strictCoverage, onlyFolders } = parseCliArgs(
    process.argv.slice(2)
  );
  const errors = [];

  // Check 5: When --require-all-life-os is passed, assert every subdirectory of public/vaults/life-wellness/ has a passing glossary.json
  if (requireAllLifeOs) {
    if (!fs.existsSync(LIFE_WELLNESS_DIR)) {
      errors.push(`life-wellness -> directory -> missing ${LIFE_WELLNESS_DIR}`);
    } else {
      const lifeOsDirs = sortDirents(
        fs.readdirSync(LIFE_WELLNESS_DIR, { withFileTypes: true })
      ).filter((e) => e.isDirectory() && e.name !== 'imgs');

      if (lifeOsDirs.length === 0) {
        errors.push(
          `life-wellness -> directory -> found 0 subdirectories in ${LIFE_WELLNESS_DIR}`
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
    verifySingleGlossary(item, errors, { strictCoverage });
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
