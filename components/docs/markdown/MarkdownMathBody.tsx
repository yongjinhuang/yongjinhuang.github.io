'use client';

import { memo, useMemo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import 'katex/dist/katex.min.css';
import {
  DOCS_SANITIZE_SCHEMA,
  remarkMathAndCodeMeta,
  type RehypePlugins,
  type RemarkPlugins,
} from '@/lib/docs/markdown-pipeline';
import type { createRehypeFolderGlossary } from '@/lib/docs/rehype-folder-glossary';

const MATH_REMARK_PLUGINS: RemarkPlugins = [
  remarkGfm,
  remarkMath,
  remarkMathAndCodeMeta,
];

const MATH_REHYPE_PLUGINS: RehypePlugins = [
  rehypeRaw,
  [rehypeSanitize, DOCS_SANITIZE_SCHEMA],
  [rehypeKatex, { strict: false }],
  [rehypeHighlight, { ignoreMissing: true }],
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

export default MarkdownMathBody;
