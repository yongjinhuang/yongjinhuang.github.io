import type { GlossaryMatcher } from './glossary-utils';

export interface HastNode {
  type?: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const SKIP_TAGS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'code',
  'pre',
  'a',
  'button',
  'script',
  'style',
  'svg',
  'math',
  'kbd',
  'samp',
  'var',
  'label',
  'input',
  'textarea',
  'select',
  'option',
]);

const BLOCK_TAGS = new Set(['p', 'li', 'td', 'blockquote', 'dd']);

const SKIP_CLASSES = new Set([
  'katex',
  'math-inline',
  'math-display',
  'docs-glossary-term',
]);

function extractClassTokens(className: unknown): string[] {
  if (typeof className === 'string') {
    return className.split(/\s+/).filter(Boolean);
  }
  if (Array.isArray(className)) {
    const tokens: string[] = [];
    for (const item of className) {
      if (typeof item === 'string') {
        tokens.push(...item.split(/\s+/).filter(Boolean));
      }
    }
    return tokens;
  }
  return [];
}

function shouldSkipElement(node: HastNode): boolean {
  const tag = node.tagName?.toLowerCase();
  if (tag && SKIP_TAGS.has(tag)) return true;

  const props = node.properties;
  if (!props) return false;

  if (
    props['data-docs-ui'] !== undefined ||
    props.dataDocsUi !== undefined ||
    props['data-glossary-id'] !== undefined ||
    props.dataGlossaryId !== undefined
  ) {
    return true;
  }

  const classTokens = extractClassTokens(props.className);
  for (const token of classTokens) {
    if (SKIP_CLASSES.has(token)) return true;
  }

  return false;
}

function normalizeMatchedSurface(value: string): string {
  return value.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');
}

function splitTextNode(
  text: string,
  matcher: GlossaryMatcher,
  seenInBlock: Set<string>
): HastNode[] | null {
  const re = new RegExp(matcher.regex.source, matcher.regex.flags);
  let match: RegExpExecArray | null;
  let lastIndex = 0;
  let nodes: HastNode[] | null = null;

  while ((match = re.exec(text)) !== null) {
    const matchedText = match[0];
    const normalized = normalizeMatchedSurface(matchedText);
    const entryId = matcher.formToEntryId.get(normalized);
    if (!entryId || seenInBlock.has(entryId)) {
      continue;
    }

    seenInBlock.add(entryId);
    nodes ??= [];

    if (match.index > lastIndex) {
      nodes.push({
        type: 'text',
        value: text.slice(lastIndex, match.index),
      });
    }

    nodes.push({
      type: 'element',
      tagName: 'span',
      properties: {
        className: ['docs-glossary-term'],
        'data-glossary-id': entryId,
        tabIndex: 0,
        role: 'button',
      },
      children: [{ type: 'text', value: matchedText }],
    });

    lastIndex = match.index + matchedText.length;
  }

  if (!nodes) return null;

  if (lastIndex < text.length) {
    nodes.push({
      type: 'text',
      value: text.slice(lastIndex),
    });
  }

  return nodes;
}

export function createRehypeFolderGlossary(matcher: GlossaryMatcher | null) {
  const transformTree = (tree: HastNode): void => {
    if (!matcher || !tree) return;

    const walk = (node: HastNode, activeSeen: Set<string>): void => {
      if (node.type === 'element' && shouldSkipElement(node)) {
        return;
      }

      const tag = node.tagName?.toLowerCase();
      const seenInBlock =
        node.type === 'element' && tag && BLOCK_TAGS.has(tag)
          ? new Set<string>()
          : activeSeen;

      const children = node.children;
      if (!Array.isArray(children) || children.length === 0) return;

      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if (
          child.type === 'text' &&
          typeof child.value === 'string' &&
          child.value.length > 0
        ) {
          const replacement = splitTextNode(child.value, matcher, seenInBlock);
          if (replacement) {
            children.splice(i, 1, ...replacement);
            i += replacement.length - 1;
          }
        } else {
          walk(child, seenInBlock);
        }
      }
    };

    walk(tree, new Set<string>());
  };

  function rehypeFolderGlossaryPlugin(): (tree: HastNode) => void;
  function rehypeFolderGlossaryPlugin(tree: HastNode): void;
  function rehypeFolderGlossaryPlugin(
    maybeTree?: HastNode
  ): ((tree: HastNode) => void) | void {
    if (
      maybeTree &&
      typeof maybeTree === 'object' &&
      ('type' in maybeTree || Array.isArray(maybeTree.children))
    ) {
      transformTree(maybeTree);
      return;
    }
    return transformTree;
  }

  return rehypeFolderGlossaryPlugin;
}
