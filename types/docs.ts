export type DocFileKind = 'markdown' | 'html' | 'glossary';

export interface GlossaryEntry {
  readonly id: string;
  readonly term: string;
  readonly forms: readonly string[];
  readonly pos: string;
  readonly cefr?: string;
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
}

export interface InterviewFileMeta {
  readonly slug: string;
  readonly filename: string;
  readonly title: string;
  readonly category: string;
  readonly publicPath: string;
  readonly wordCount: number;
  readonly readingMinutes: number;
  readonly kind?: DocFileKind;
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

export interface RecentDocEntry {
  readonly vault: string;
  readonly vaultLabel: string;
  readonly categoryLabel: string;
  readonly slug: string;
  readonly title: string;
}
