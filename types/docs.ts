export type DocFileKind = 'markdown' | 'html';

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
