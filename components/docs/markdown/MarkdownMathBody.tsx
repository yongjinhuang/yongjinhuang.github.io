'use client';

import { memo, useMemo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import {
  BASE_REHYPE_PLUGINS,
  BASE_REMARK_PLUGINS,
  type RehypePlugins,
  type RemarkPlugins,
} from '@/lib/docs/markdown-pipeline';
import type { createRehypeFolderGlossary } from '@/lib/docs/rehype-folder-glossary';

const baseRemarkPlugins = BASE_REMARK_PLUGINS ?? [];
const MATH_REMARK_PLUGINS: RemarkPlugins = [
  ...baseRemarkPlugins.slice(0, -1),
  remarkMath,
  ...baseRemarkPlugins.slice(-1),
];

const baseRehypePlugins = BASE_REHYPE_PLUGINS ?? [];
const MATH_REHYPE_PLUGINS: RehypePlugins = [
  ...baseRehypePlugins.slice(0, -1),
  [rehypeKatex, { strict: false }],
  ...baseRehypePlugins.slice(-1),
];

export interface MarkdownMathBodyProps {
  readonly content: string;
  readonly components: Components;
  readonly rehypeFolderGlossaryPlugin?: ReturnType<
    typeof createRehypeFolderGlossary
  > | null;
}

export const MarkdownMathBody = memo(function MarkdownMathBody({
  content,
  components,
  rehypeFolderGlossaryPlugin = null,
}: MarkdownMathBodyProps) {
  const rehypePlugins = useMemo<RehypePlugins>(() => {
    if (!rehypeFolderGlossaryPlugin) return MATH_REHYPE_PLUGINS;
    return [...(MATH_REHYPE_PLUGINS ?? []), rehypeFolderGlossaryPlugin];
  }, [rehypeFolderGlossaryPlugin]);

  return (
    <ReactMarkdown
      remarkPlugins={MATH_REMARK_PLUGINS}
      rehypePlugins={rehypePlugins}
      components={components}
    >
      {content}
    </ReactMarkdown>
  );
});
