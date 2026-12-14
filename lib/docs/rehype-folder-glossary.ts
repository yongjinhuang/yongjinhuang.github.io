import type { GlossaryMatcher } from './glossary-utils';
import { normalizeGlossarySurface } from './glossary-surface.mjs';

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

function stringHasSkipClass(value: string): boolean {
  const len = value.length;
  let i = 0;
  while (i < len) {
    while (i < len && value.charCodeAt(i) <= 32) i++;
    if (i >= len) break;
    let j = i;
    while (j < len && value.charCodeAt(j) > 32) j++;
    const token = i === 0 && j === len ? value : value.slice(i, j);
    if (SKIP_CLASSES.has(token)) return true;
    i = j;
  }
  return false;
}

function hasSkipClass(className: unknown): boolean {
  if (typeof className === 'string') {
    return stringHasSkipClass(className);
  }
  if (Array.isArray(className)) {
    for (let i = 0; i < className.length; i++) {
      const item = className[i];
      if (typeof item === 'string' && stringHasSkipClass(item)) {
        return true;
      }
    }
  }
  return false;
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

  return hasSkipClass(props.className);
}

function splitTextNode(
  text: string,
  matcher: GlossaryMatcher,
  seenInBlock: Set<string>
): HastNode[] | null {
  if (
    text.length < matcher.minSurfaceLength ||
    (matcher.requiresAsciiLetter && !/[A-Za-z]/.test(text))
  ) {
    return null;
  }

  const re = matcher.regex;
  re.lastIndex = 0;
  let match: RegExpExecArray | null;
  let lastIndex = 0;
  let nodes: HastNode[] | null = null;

  while ((match = re.exec(text)) !== null) {
    const matchedText = match[0];
    if (matchedText.length === 0) {
      re.lastIndex += 1;
      continue;
    }

    const normalized = normalizeGlossarySurface(matchedText);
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

      let nextChildren: HastNode[] | null = null;

      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if (
          child.type === 'text' &&
          typeof child.value === 'string' &&
          child.value.length > 0
        ) {
          const replacement = splitTextNode(child.value, matcher, seenInBlock);
          if (replacement) {
            if (!nextChildren) {
              nextChildren = children.slice(0, i);
            }
            for (let r = 0; r < replacement.length; r++) {
              nextChildren.push(replacement[r]);
            }
            continue;
          }
        } else {
          walk(child, seenInBlock);
        }

        if (nextChildren) {
          nextChildren.push(child);
        }
      }

      if (nextChildren) {
        node.children = nextChildren;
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
