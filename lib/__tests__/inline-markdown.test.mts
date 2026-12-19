import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeInlineHref,
  tokenizeInlineMarkdown,
} from '../inline-markdown.ts';
import { cn, isCurrentExperience, splitTechStack } from '../utils.ts';

test('tokenizeInlineMarkdown parses bold, inline code, safe links, and downgrades unsafe schemes to plain text', () => {
  assert.deepEqual(tokenizeInlineMarkdown(''), []);

  const tokens = tokenizeInlineMarkdown(
    'Built **LLM gateways** with `TypeScript`, see [Docs](/docs), [Site](https://example.com), and [XSS](javascript:alert) plus [Proto](//evil.test).'
  );

  assert.deepEqual(tokens, [
    { type: 'text', value: 'Built ' },
    { type: 'bold', value: 'LLM gateways' },
    { type: 'text', value: ' with ' },
    { type: 'code', value: 'TypeScript' },
    { type: 'text', value: ', see ' },
    { type: 'link', label: 'Docs', href: '/docs' },
    { type: 'text', value: ', ' },
    { type: 'link', label: 'Site', href: 'https://example.com' },
    { type: 'text', value: ', and ' },
    { type: 'text', value: 'XSS' },
    { type: 'text', value: ' plus ' },
    { type: 'text', value: 'Proto' },
    { type: 'text', value: '.' },
  ]);

  assert.equal(isSafeInlineHref('https://yongjinhuang.github.io'), true);
  assert.equal(isSafeInlineHref('http://localhost:3000'), true);
  assert.equal(isSafeInlineHref('/en'), true);
  assert.equal(isSafeInlineHref('//evil.example/path'), false);
  assert.equal(isSafeInlineHref('javascript:void(0)'), false);
  assert.equal(isSafeInlineHref('data:text/html,<script>'), false);
});

test('isCurrentExperience detects English and Chinese ongoing tenure strings', () => {
  assert.equal(isCurrentExperience('2023 - Present'), true);
  assert.equal(isCurrentExperience('2023 - present'), true);
  assert.equal(isCurrentExperience('2023 - 至今'), true);
  assert.equal(isCurrentExperience('2020 - 2023'), false);
  assert.equal(isCurrentExperience(''), false);
});

test('splitTechStack trims tokens and filters empty segments', () => {
  assert.deepEqual(
    splitTechStack('TypeScript, Next.js ,  React, , Tailwind '),
    ['TypeScript', 'Next.js', 'React', 'Tailwind']
  );
  assert.deepEqual(splitTechStack(''), []);
  assert.deepEqual(splitTechStack(' , , '), []);
});

test('cn merges conditional classes and resolves Tailwind utility conflicts', () => {
  assert.equal(
    cn('px-2 py-1 text-sm', false && 'hidden', 'px-4', undefined, {
      'font-bold': true,
      italic: false,
    }),
    'py-1 text-sm px-4 font-bold'
  );
});
