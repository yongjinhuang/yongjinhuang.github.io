import fs from 'fs';
import path from 'path';
import type {
  CompactCategoryWire,
  CompactFileWire,
  CompactSearchEntryWire,
  FolderGlossary,
  InterviewFileMeta,
  InterviewMetaCategory,
  SearchHeadingTuple,
  VaultInfo,
  VaultManifestPayload,
  VaultSearchShardPayload,
} from '@/types';
import {
  computeReadingStats,
  extractHeadings,
  extractSearchablePlainText,
  extractHtmlTitle,
  extractHtmlHeadings,
  extractHtmlPlainText,
  parseMarkdownHeadings,
  resolveCanonicalDocFilename,
  resolveCanonicalDocPublicPath,
} from './markdown-utils';
import {
  extractGlossarySearchData,
  parseFolderGlossary,
} from './glossary-utils';
import {
  CATEGORY_LABELS,
  VAULT_META,
  formatVaultSlugLabel,
} from './vault-registry';

const VAULTS_DIR = path.join(process.cwd(), 'public', 'vaults');

interface ServerVaultFile extends InterviewFileMeta {
  readonly content: string;
  readonly parsedGlossary?: FolderGlossary;
}

interface ServerVaultCategory {
  readonly name: string;
  readonly label: string;
  readonly files: readonly ServerVaultFile[];
}

const vaultFilesCache = new Map<string, readonly ServerVaultFile[]>();
const fileStatCache = new Map<
  string,
  {
    readonly mtimeMs: number;
    readonly size: number;
    readonly entry: ServerVaultFile;
  }
>();
const glossaryStatCache = new Map<
  string,
  {
    readonly mtimeMs: number;
    readonly size: number;
    readonly entry: ServerVaultFile | null;
  }
>();

function isBuildCacheEnabled(): boolean {
  return process.env.NODE_ENV !== 'development';
}

function extractTitle(
  content: string,
  filename: string,
  isHtml: boolean
): string {
  const fallback = formatVaultSlugLabel(filename.replace(/\.(md|html?)$/i, ''));
  if (isHtml) {
    return extractHtmlTitle(content, fallback);
  }
  const h1 = parseMarkdownHeadings(content).find(
    (heading) => heading.level === 1 && heading.text.length > 0
  );
  return h1?.text ?? fallback;
}

function readMarkdownFiles(
  dir: string,
  category: string,
  vaultName: string,
  isTopLevel = false
): readonly ServerVaultFile[] {
  try {
    const filenames = fs
      .readdirSync(dir)
      .filter((f) => /\.(md|html?)$/i.test(f))
      .sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
      );

    return filenames.map((filename) => {
      const isHtml = /\.html?$/i.test(filename);
      const filePath = path.join(dir, filename);
      const stat = fs.statSync(filePath);
      const slugBase = filename.replace(/\.(md|html?)$/i, '');
      const slug = `${category}/${slugBase}`;
      const cacheKey = `${vaultName}:${slug}:${filePath}`;
      const cached = fileStatCache.get(cacheKey);
      if (
        cached &&
        cached.mtimeMs === stat.mtimeMs &&
        cached.size === stat.size
      ) {
        return cached.entry;
      }

      const content = fs.readFileSync(filePath, 'utf-8');
      const title = extractTitle(content, filename, isHtml);
      const publicPath = isTopLevel
        ? `/vaults/${vaultName}/${filename}`
        : `/vaults/${vaultName}/${category}/${filename}`;
      const statsInput = isHtml ? extractHtmlPlainText(content) : content;
      const { wordCount, readingMinutes } = computeReadingStats(statsInput);

      const entry: ServerVaultFile = {
        slug,
        filename,
        title,
        content,
        category,
        publicPath,
        wordCount,
        readingMinutes,
        kind: isHtml ? 'html' : 'markdown',
      };
      fileStatCache.set(cacheKey, {
        mtimeMs: stat.mtimeMs,
        size: stat.size,
        entry,
      });
      return entry;
    });
  } catch {
    return [];
  }
}

function readCategoryGlossary(
  dir: string,
  category: string,
  vaultName: string,
  isTopLevel = false
): ServerVaultFile | null {
  try {
    const filePath = path.join(dir, 'glossary.json');
    if (!fs.existsSync(filePath)) {
      return null;
    }
    const stat = fs.statSync(filePath);
    const cacheKey = `${vaultName}:${category}:${filePath}`;
    const cached = glossaryStatCache.get(cacheKey);
    if (
      cached &&
      cached.mtimeMs === stat.mtimeMs &&
      cached.size === stat.size
    ) {
      return cached.entry;
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const glossary = parseFolderGlossary(content, category);
    if (!glossary || glossary.entries.length === 0) {
      glossaryStatCache.set(cacheKey, {
        mtimeMs: stat.mtimeMs,
        size: stat.size,
        entry: null,
      });
      return null;
    }

    const publicPath = isTopLevel
      ? `/vaults/${vaultName}/glossary.json`
      : `/vaults/${vaultName}/${category}/glossary.json`;

    const entry: ServerVaultFile = {
      slug: `${category}/glossary`,
      filename: 'glossary.json',
      title: glossary.title,
      content,
      category,
      publicPath,
      wordCount: glossary.entries.length,
      readingMinutes: Math.max(1, Math.ceil(glossary.entries.length / 18)),
      kind: 'glossary',
      parsedGlossary: glossary,
    };
    glossaryStatCache.set(cacheKey, {
      mtimeMs: stat.mtimeMs,
      size: stat.size,
      entry,
    });
    return entry;
  } catch {
    return null;
  }
}

function resolveSafeVaultDir(vaultName: string): string | null {
  if (
    !vaultName ||
    vaultName.includes('..') ||
    vaultName.includes('/') ||
    vaultName.includes('\\')
  ) {
    return null;
  }
  const resolved = path.resolve(VAULTS_DIR, vaultName);
  if (!resolved.startsWith(`${VAULTS_DIR}${path.sep}`)) {
    return null;
  }
  return resolved;
}

function walkCategoryDir(
  dir: string,
  category: string,
  vaultName: string,
  out: ServerVaultFile[]
): void {
  const mdFiles = readMarkdownFiles(dir, category, vaultName, false);
  for (const file of mdFiles) {
    out.push(file);
  }

  const glossary = readCategoryGlossary(dir, category, vaultName, false);
  if (glossary) {
    out.push(glossary);
  }

  let entries: fs.Dirent[];
  try {
    entries = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && e.name !== 'imgs')
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, {
          numeric: true,
          sensitivity: 'base',
        })
      );
  } catch {
    return;
  }

  for (const entry of entries) {
    walkCategoryDir(
      path.join(dir, entry.name),
      `${category}/${entry.name}`,
      vaultName,
      out
    );
  }
}

function getServerVaultFiles(vaultName: string): readonly ServerVaultFile[] {
  const useCache = isBuildCacheEnabled();
  if (useCache) {
    const cached = vaultFilesCache.get(vaultName);
    if (cached) return cached;
  }

  const vaultDir = resolveSafeVaultDir(vaultName);
  if (!vaultDir) {
    return [];
  }

  try {
    const collected: ServerVaultFile[] = [];

    // Top-level files (flat vault structure or overview docs)
    const topLevelMdFiles = readMarkdownFiles(
      vaultDir,
      vaultName,
      vaultName,
      true
    );
    for (const file of topLevelMdFiles) {
      collected.push(file);
    }
    const topLevelGlossary = readCategoryGlossary(
      vaultDir,
      vaultName,
      vaultName,
      true
    );
    if (topLevelGlossary) {
      collected.push(topLevelGlossary);
    }

    const entries = fs
      .readdirSync(vaultDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name !== 'imgs')
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, {
          numeric: true,
          sensitivity: 'base',
        })
      );

    for (const entry of entries) {
      walkCategoryDir(
        path.join(vaultDir, entry.name),
        entry.name,
        vaultName,
        collected
      );
    }

    if (useCache) {
      vaultFilesCache.set(vaultName, collected);
    }
    return collected;
  } catch (error) {
    console.error(`Failed to read vault "${vaultName}":`, error);
    return [];
  }
}

function getServerVaultCategories(
  vaultName: string
): readonly ServerVaultCategory[] {
  const files = getServerVaultFiles(vaultName);
  const categoryMap = new Map<string, ServerVaultFile[]>();

  for (const file of files) {
    let existing = categoryMap.get(file.category);
    if (!existing) {
      existing = [];
      categoryMap.set(file.category, existing);
    }
    existing.push(file);
  }

  return Array.from(categoryMap.entries()).map(([name, catFiles]) => ({
    name,
    label:
      CATEGORY_LABELS[name] ??
      (name === vaultName && categoryMap.size > 1
        ? 'Overview & Interactive Maps'
        : formatVaultSlugLabel(name)),
    files: catFiles,
  }));
}

export function hasServerVault(vaultName: string): boolean {
  const resolved = resolveSafeVaultDir(vaultName);
  if (!resolved) return false;
  try {
    return fs.statSync(resolved).isDirectory();
  } catch {
    return false;
  }
}

export function getAvailableVaultNames(): readonly string[] {
  try {
    const entries = fs.readdirSync(VAULTS_DIR, { withFileTypes: true });
    return entries
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort((a, b) => {
        const orderA = VAULT_META[a]?.order ?? 999;
        const orderB = VAULT_META[b]?.order ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        const labelA = VAULT_META[a]?.label ?? formatVaultSlugLabel(a);
        const labelB = VAULT_META[b]?.label ?? formatVaultSlugLabel(b);
        return labelA.localeCompare(labelB);
      });
  } catch {
    return [];
  }
}

function countCategoryDocs(
  dir: string,
  category: string,
  vaultName: string,
  isTopLevel: boolean
): number {
  let count = 0;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && /\.(md|html?)$/i.test(entry.name)) {
        count += 1;
      }
    }
    if (readCategoryGlossary(dir, category, vaultName, isTopLevel)) {
      count += 1;
    }
    for (const entry of entries) {
      if (entry.isDirectory() && entry.name !== 'imgs') {
        count += countCategoryDocs(
          path.join(dir, entry.name),
          isTopLevel ? entry.name : `${category}/${entry.name}`,
          vaultName,
          false
        );
      }
    }
  } catch {
    return count;
  }
  return count;
}

function countServerVaultDocs(vaultName: string): number {
  const cached = vaultFilesCache.get(vaultName);
  if (cached) return cached.length;
  const vaultDir = resolveSafeVaultDir(vaultName);
  if (!vaultDir) return 0;
  return countCategoryDocs(vaultDir, vaultName, vaultName, true);
}

export function getAvailableVaults(): readonly VaultInfo[] {
  try {
    const entries = fs.readdirSync(VAULTS_DIR, { withFileTypes: true });
    return entries
      .filter((e) => e.isDirectory())
      .map((e) => ({
        name: e.name,
        label: VAULT_META[e.name]?.label ?? formatVaultSlugLabel(e.name),
        docCount: countServerVaultDocs(e.name),
      }))
      .sort((a, b) => {
        const orderA = VAULT_META[a.name]?.order ?? 999;
        const orderB = VAULT_META[b.name]?.order ?? 999;
        return orderA !== orderB
          ? orderA - orderB
          : a.label.localeCompare(b.label);
      });
  } catch {
    return [];
  }
}

export function getVaultMetadataCategories(
  vaultName: string
): readonly InterviewMetaCategory[] {
  return getServerVaultCategories(vaultName).map((cat) => ({
    name: cat.name,
    label: cat.label,
    files: cat.files.map((f): InterviewFileMeta => ({
      slug: f.slug,
      filename: f.filename,
      title: f.title,
      category: f.category,
      publicPath: f.publicPath,
      wordCount: f.wordCount,
      readingMinutes: f.readingMinutes,
      kind: f.kind,
    })),
  }));
}

export function getDocContent(vaultName: string, slug: string): string | null {
  const files = getServerVaultFiles(vaultName);
  return files.find((f) => f.slug === slug)?.content ?? null;
}

export function buildVaultManifest(vaultName: string): VaultManifestPayload {
  const categories = getServerVaultCategories(vaultName);
  return {
    vault: vaultName,
    categories: categories.map((cat): CompactCategoryWire => ({
      n: cat.name,
      l: cat.label,
      files: cat.files.map((f): CompactFileWire => {
        const kindCode =
          f.kind === 'html' ? 'h' : f.kind === 'glossary' ? 'g' : undefined;
        const canonicalFilename = resolveCanonicalDocFilename(
          cat.name,
          f.slug,
          f.kind
        );
        const filenameOverride =
          f.filename !== canonicalFilename ? f.filename : undefined;
        const canonicalPublicPath = resolveCanonicalDocPublicPath(
          vaultName,
          cat.name,
          f.filename
        );
        const publicPathOverride =
          f.publicPath !== canonicalPublicPath ? f.publicPath : undefined;

        return {
          s: f.slug,
          t: f.title,
          w: f.wordCount,
          r: f.readingMinutes,
          ...(kindCode ? { k: kindCode } : {}),
          ...(filenameOverride ? { f: filenameOverride } : {}),
          ...(publicPathOverride ? { p: publicPathOverride } : {}),
        };
      }),
    })),
  };
}

export function buildVaultSearchShard(
  vaultName: string
): VaultSearchShardPayload {
  const vaultLabel =
    VAULT_META[vaultName]?.label ?? formatVaultSlugLabel(vaultName);
  const categories = getServerVaultCategories(vaultName);
  const categoryLabels: Record<string, string> = {};
  const entries: CompactSearchEntryWire[] = [];

  for (const cat of categories) {
    categoryLabels[cat.name] = cat.label;
    for (const file of cat.files) {
      if (file.kind === 'glossary') {
        const parsedGlossary =
          file.parsedGlossary ?? parseFolderGlossary(file.content, cat.name);
        const glossarySearch = parsedGlossary
          ? extractGlossarySearchData(parsedGlossary)
          : { headings: [], text: '' };
        entries.push({
          c: cat.name,
          s: file.slug,
          t: file.title,
          k: 'g',
          h: glossarySearch.headings.map((h): SearchHeadingTuple => [
            h.text,
            h.slug,
          ]),
          x: glossarySearch.text,
        });
        continue;
      }

      const isHtml = file.kind === 'html';
      const headings = isHtml
        ? extractHtmlHeadings(file.content)
        : extractHeadings(file.content);
      const text = isHtml
        ? extractHtmlPlainText(file.content)
        : extractSearchablePlainText(file.content);

      entries.push({
        c: cat.name,
        s: file.slug,
        t: file.title,
        ...(isHtml ? { k: 'h' as const } : {}),
        h: headings.map((h): SearchHeadingTuple => [h.text, h.slug]),
        x: text,
      });
    }
  }

  return {
    vault: vaultName,
    vaultLabel,
    categoryLabels,
    entries,
  };
}
