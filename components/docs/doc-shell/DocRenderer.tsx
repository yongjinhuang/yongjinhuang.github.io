'use client';

import { memo } from 'react';
import dynamic from 'next/dynamic';
import type { FolderGlossary, InterviewFileMeta } from '@/types';
import type { ReaderAppearancePrefs } from '../ReaderAppearancePicker';
import { MarkdownContent } from '../MarkdownContent';

function DocRendererLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="max-w-3xl mx-auto px-5 sm:px-8 lg:px-10 py-10 space-y-4 animate-pulse"
    >
      <div className="h-3 w-28 rounded bg-gray-200 dark:bg-white/10" />
      <div className="h-7 w-2/3 rounded-lg bg-gray-200 dark:bg-white/10" />
      <div className="space-y-2.5 pt-4">
        <div className="h-3.5 w-full rounded bg-gray-200/80 dark:bg-white/8" />
        <div className="h-3.5 w-11/12 rounded bg-gray-200/80 dark:bg-white/8" />
        <div className="h-3.5 w-4/5 rounded bg-gray-200/80 dark:bg-white/8" />
      </div>
      <span className="sr-only">Loading document view…</span>
    </div>
  );
}

const DynamicHtmlVaultDocument = dynamic(
  () => import('../HtmlSandboxPreview').then((m) => m.HtmlVaultDocument),
  {
    ssr: false,
    loading: () => <DocRendererLoadingFallback />,
  }
);

const DynamicGlossaryVaultDocument = dynamic(
  () => import('../GlossaryVaultDocument').then((m) => m.GlossaryVaultDocument),
  {
    ssr: false,
    loading: () => <DocRendererLoadingFallback />,
  }
);

export interface DocRendererProps {
  readonly file: InterviewFileMeta;
  readonly content?: string;
  readonly isLoading?: boolean;
  readonly loadError?: string | null;
  readonly onRetryLoad?: () => void;
  readonly activeHash?: string;
  readonly hashTrigger?: number;
  readonly files?: readonly InterviewFileMeta[];
  readonly onFileSelect?: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
  readonly onNavigateHash?: (hash: string) => void;
  readonly codeTheme?: string;
  readonly codeWrap?: boolean;
  readonly appearance?: ReaderAppearancePrefs;
  readonly audioOpen?: boolean;
  readonly categoryLabelMap?: ReadonlyMap<string, string>;
  readonly vaultName: string;
  readonly vaultLabel?: string;
  readonly categoryLabel?: string;
  readonly knownVaults?: readonly string[];
  readonly prevFile?: InterviewFileMeta | null;
  readonly nextFile?: InterviewFileMeta | null;
  readonly folderGlossary?: FolderGlossary | null;
  readonly glossaryFileMeta?: InterviewFileMeta | null;
  readonly onOpenGlossary?: () => void;
  readonly compactHeader?: boolean;
}

export const DocRenderer = memo(function DocRenderer({
  file,
  content,
  isLoading,
  loadError,
  onRetryLoad,
  activeHash,
  hashTrigger,
  files,
  onFileSelect,
  onNavigateHash,
  codeTheme,
  codeWrap,
  appearance,
  audioOpen,
  categoryLabelMap,
  vaultName,
  vaultLabel,
  categoryLabel,
  knownVaults,
  prevFile,
  nextFile,
  folderGlossary = null,
  glossaryFileMeta = null,
  onOpenGlossary,
  compactHeader = false,
}: DocRendererProps) {
  if (file.kind === 'html') {
    return (
      <DynamicHtmlVaultDocument
        file={file}
        content={content}
        isLoading={isLoading}
        loadError={loadError}
        onRetryLoad={onRetryLoad}
        onFileSelect={onFileSelect}
        audioOpen={audioOpen}
        categoryLabelMap={categoryLabelMap}
        vaultName={vaultName}
        vaultLabel={vaultLabel}
        categoryLabel={categoryLabel}
        knownVaults={knownVaults}
        prevFile={prevFile}
        nextFile={nextFile}
        compactHeader={compactHeader}
      />
    );
  }

  if (file.kind === 'glossary') {
    return (
      <DynamicGlossaryVaultDocument
        file={file}
        content={content}
        isLoading={isLoading}
        loadError={loadError}
        onRetryLoad={onRetryLoad}
        activeHash={activeHash}
        hashTrigger={hashTrigger}
        audioOpen={audioOpen}
        categoryLabelMap={categoryLabelMap}
        files={files}
        vaultName={vaultName}
        vaultLabel={vaultLabel}
        categoryLabel={categoryLabel}
        prevFile={prevFile}
        nextFile={nextFile}
        onFileSelect={onFileSelect}
        onNavigateHash={onNavigateHash}
        compactHeader={compactHeader}
      />
    );
  }

  return (
    <MarkdownContent
      file={file}
      content={content}
      isLoading={isLoading}
      loadError={loadError}
      onRetryLoad={onRetryLoad}
      onFileSelect={onFileSelect}
      onNavigateHash={onNavigateHash}
      codeTheme={codeTheme}
      codeWrap={codeWrap}
      appearance={appearance}
      audioOpen={audioOpen}
      categoryLabelMap={categoryLabelMap}
      vaultName={vaultName}
      vaultLabel={vaultLabel}
      categoryLabel={categoryLabel}
      knownVaults={knownVaults}
      prevFile={prevFile}
      nextFile={nextFile}
      folderGlossary={folderGlossary}
      glossaryFileMeta={glossaryFileMeta}
      onOpenGlossary={onOpenGlossary}
      compactHeader={compactHeader}
    />
  );
});
