'use client';

import { memo } from 'react';
import dynamic from 'next/dynamic';
import type { FolderGlossary, InterviewFileMeta } from '@/types';
import type { ReaderAppearancePrefs } from '@/lib/docs/reader-appearance';
import { MarkdownContent } from '../MarkdownContent';
import { DocLoadingSkeleton } from './DocLoadError';

const DynamicHtmlVaultDocument = dynamic(
  () => import('../HtmlSandboxPreview').then((m) => m.HtmlVaultDocument),
  {
    ssr: false,
    loading: () => <DocLoadingSkeleton label="Loading document view…" />,
  }
);

const DynamicGlossaryVaultDocument = dynamic(
  () => import('../GlossaryVaultDocument').then((m) => m.GlossaryVaultDocument),
  {
    ssr: false,
    loading: () => <DocLoadingSkeleton label="Loading document view…" />,
  }
);

export interface DocReaderContext {
  readonly vaultName: string;
  readonly vaultLabel?: string;
  readonly files?: readonly InterviewFileMeta[];
  readonly categoryLabelMap?: ReadonlyMap<string, string>;
  readonly knownVaults?: readonly string[];
  readonly codeTheme?: string;
  readonly codeWrap?: boolean;
  readonly appearance?: ReaderAppearancePrefs;
  readonly audioOpen?: boolean;
  readonly onNavigateHash?: (hash: string) => void;
}

export interface DocPaneData {
  readonly file: InterviewFileMeta;
  readonly content?: string;
  readonly isLoading?: boolean;
  readonly loadError?: string | null;
  readonly onRetryLoad?: () => void;
  readonly categoryLabel?: string;
  readonly prevFile?: InterviewFileMeta | null;
  readonly nextFile?: InterviewFileMeta | null;
  readonly folderGlossary?: FolderGlossary | null;
  readonly glossaryFileMeta?: InterviewFileMeta | null;
  readonly onOpenGlossary?: () => void;
  readonly onFileSelect?: (
    slug: string,
    options?: { vault?: string; hash?: string; split?: boolean }
  ) => void;
}

interface DocRendererProps {
  readonly pane: DocPaneData;
  readonly readerContext: DocReaderContext;
  readonly activeHash?: string;
  readonly hashTrigger?: number;
  readonly compactHeader?: boolean;
}

export const DocRenderer = memo(function DocRenderer({
  pane,
  readerContext,
  activeHash,
  hashTrigger,
  compactHeader = false,
}: DocRendererProps) {
  const {
    file,
    content,
    isLoading,
    loadError,
    onRetryLoad,
    categoryLabel,
    prevFile,
    nextFile,
    folderGlossary = null,
    glossaryFileMeta = null,
    onOpenGlossary,
    onFileSelect,
  } = pane;

  const {
    vaultName,
    vaultLabel,
    files,
    categoryLabelMap,
    knownVaults,
    codeTheme,
    codeWrap,
    appearance,
    audioOpen,
    onNavigateHash,
  } = readerContext;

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
        parsedGlossary={folderGlossary}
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
