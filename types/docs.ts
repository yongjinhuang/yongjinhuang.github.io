export type DocFileKind = 'markdown' | 'html' | 'glossary';

export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export interface GlossaryEntry {
  readonly id: string;
  readonly term: string;
  readonly forms: readonly string[];
  readonly pos: string;
  readonly cefr?: CefrLevel;
  readonly register?: string;
  readonly domain: string;
  readonly ukIpa: string;
  readonly usIpa: string;
  readonly enDef: string;
  readonly zhDef: string;
  readonly example: string;
  readonly docQuote: string;
  readonly sourceModule: string;
}

export interface FolderGlossary {
  readonly category: string;
  readonly title: string;
  readonly description?: string;
  readonly entries: readonly GlossaryEntry[];
}

export interface VaultInfo {
  readonly name: string;
  readonly label: string;
  readonly docCount: number;
}

export interface InterviewFileMeta {
  readonly slug: string;
  readonly filename: string;
  readonly title: string;
  readonly category: string;
  readonly publicPath: string;
  readonly wordCount: number;
  readonly readingMinutes: number;
  readonly kind: DocFileKind;
}

export interface InterviewFile extends InterviewFileMeta {
  readonly content: string;
}

export interface InterviewMetaCategory {
  readonly name: string;
  readonly label: string;
  readonly files: readonly InterviewFileMeta[];
}

export interface InterviewCategory {
  readonly name: string;
  readonly label: string;
  readonly files: readonly InterviewFile[];
}

export interface VaultMetaData {
  readonly categories: readonly InterviewMetaCategory[];
  readonly files: readonly InterviewFileMeta[];
}

export interface CompactFileWire {
  readonly s: string;
  readonly t: string;
  readonly w: number;
  readonly r: number;
  readonly k?: 'h' | 'g';
  readonly p?: string;
  readonly f?: string;
}

export interface CompactCategoryWire {
  readonly n: string;
  readonly l: string;
  readonly files: readonly CompactFileWire[];
}

export interface VaultManifestPayload {
  readonly vault: string;
  readonly categories: readonly CompactCategoryWire[];
}

export type SearchHeadingTuple = readonly [text: string, slug: string];

export interface CompactSearchEntryWire {
  readonly c: string;
  readonly s: string;
  readonly t: string;
  readonly k?: 'h' | 'g';
  readonly h: readonly SearchHeadingTuple[];
  readonly x: string;
}

export interface VaultSearchShardPayload {
  readonly vault: string;
  readonly vaultLabel: string;
  readonly categoryLabels: Readonly<Record<string, string>>;
  readonly entries: readonly CompactSearchEntryWire[];
}

export interface SearchHeadingItem {
  readonly level: number;
  readonly text: string;
  readonly slug: string;
}

export interface SearchIndexEntry {
  readonly vault: string;
  readonly vaultLabel: string;
  readonly category: string;
  readonly categoryLabel: string;
  readonly slug: string;
  readonly title: string;
  readonly publicPath: string;
  readonly kind?: DocFileKind;
  readonly headings: readonly SearchHeadingItem[];
  readonly text: string;
}

export interface PreprocessedHeadingRecord {
  readonly text: string;
  readonly lowerText: string;
  readonly slug: string;
}

export interface PreprocessedSearchRecord {
  readonly key: string;
  readonly vault: string;
  readonly vaultLabel: string;
  readonly lowerVault: string;
  readonly category: string;
  readonly categoryLabel: string;
  readonly lowerCategory: string;
  readonly slug: string;
  readonly title: string;
  readonly lowerTitle: string;
  readonly kind: DocFileKind;
  readonly headings: readonly PreprocessedHeadingRecord[];
  readonly text: string;
  readonly lowerText: string;
}

export interface RecentDocEntry {
  readonly vault: string;
  readonly vaultLabel: string;
  readonly categoryLabel: string;
  readonly slug: string;
  readonly title: string;
}
