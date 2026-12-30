# React Server Components

## Overview

React Server Components (RSC) represent the most fundamental shift in React's architecture since hooks. They introduce a new rendering model where components execute on the server, send serialized UI to the client, and never ship their JavaScript to the browser. This is not server-side rendering (SSR) -- it is a fundamentally different paradigm that changes how you think about data fetching, component boundaries, and bundle size.

Every major frontend interview in 2025-2026 includes RSC questions. Interviewers want to see that you understand the mental model -- not just the API. Why do server components exist? What problems do they solve that SSR could not? When should a component be a server component vs a client component? This guide covers all of it.

---

## Core Concepts

### The Server Component Mental Model

In traditional React, every component runs in the browser. Even with SSR, the component code is sent to the client and re-executed (hydration). Server Components break this assumption: some components run _only_ on the server and their JavaScript is never sent to the client.

Think of it as two React trees:

```html preview title="The Server Component Mental Model"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Server Component Mental Model</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      color-scheme: light;
      --color-paper: #f5f5f5;
      --color-paper-2: #ececec;
      --color-card: #ffffff;
      --color-ink: #2d3142;
      --color-muted: #4f5d75;
      --color-soft: #5a6580;
      --color-rule: rgba(45,49,66,0.12);
      --color-rule-solid: #bfc0c0;
      --color-accent: #bf4520;
      --color-accent-tint: rgba(191,69,32,0.08);
      --color-link: #2e5aa8;
      --font-sans: 'Geist', system-ui, sans-serif;
      --font-sans-cjk: 'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif;
      --font-serif: 'Instrument Serif', 'Noto Serif', 'Noto Serif KR', 'Noto Serif TC', 'PingFang SC', serif;
      --font-mono: 'Geist Mono', ui-monospace, monospace;
    }
    :root[data-theme="dark"] {
      color-scheme: dark;
      --color-paper: #2d3142;
      --color-paper-2: #393e53;
      --color-card: #393e53;
      --color-ink: #f5f5f5;
      --color-muted: #bfc0c0;
      --color-soft: #949eb2;
      --color-rule: rgba(245,245,245,0.12);
      --color-rule-solid: rgba(191,192,192,0.25);
      --color-accent: #f08a59;
      --color-accent-tint: rgba(240,138,89,0.12);
      --color-link: #739fdf;
    }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        color-scheme: dark;
        --color-paper: #2d3142;
        --color-paper-2: #393e53;
        --color-card: #393e53;
        --color-ink: #f5f5f5;
        --color-muted: #bfc0c0;
        --color-soft: #949eb2;
        --color-rule: rgba(245,245,245,0.12);
        --color-rule-solid: rgba(191,192,192,0.25);
        --color-accent: #f08a59;
        --color-accent-tint: rgba(240,138,89,0.12);
        --color-link: #739fdf;
      }
    }
    :root[data-theme="dark"] .dd-bg,
    :root[data-theme="dark"] .dd-mask { fill: #2d3142; }
    :root[data-theme="dark"] .dd-dot { fill: rgba(245,245,245,0.10); }
    :root[data-theme="dark"] .dd-zone { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.14); }
    :root[data-theme="dark"] .dd-box-focal { fill: rgba(240,138,89,0.12); stroke: #f08a59; }
    :root[data-theme="dark"] .dd-box-backend { fill: #393e53; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-box-store { fill: rgba(245,245,245,0.06); stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-box-external { fill: rgba(245,245,245,0.04); stroke: rgba(245,245,245,0.32); }
    :root[data-theme="dark"] .dd-box-input { fill: rgba(191,192,192,0.10); stroke: #949eb2; }
    :root[data-theme="dark"] .dd-box-optional { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.26); }
    :root[data-theme="dark"] .dd-box-security { fill: rgba(240,138,89,0.07); stroke: rgba(240,138,89,0.60); }
    :root[data-theme="dark"] .dd-tag-focal { stroke: rgba(240,138,89,0.55); }
    :root[data-theme="dark"] .dd-tag-ink { stroke: rgba(245,245,245,0.38); }
    :root[data-theme="dark"] .dd-tag-muted { stroke: rgba(191,192,192,0.45); }
    :root[data-theme="dark"] .dd-tag-soft { stroke: rgba(148,158,178,0.45); }
    :root[data-theme="dark"] .dd-txt-ink { fill: #f5f5f5; }
    :root[data-theme="dark"] .dd-txt-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-txt-soft { fill: #949eb2; }
    :root[data-theme="dark"] .dd-txt-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-txt-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-wm-ink { fill: rgba(245,245,245,0.06); }
    :root[data-theme="dark"] .dd-wm-accent { fill: rgba(240,138,89,0.10); }
    :root[data-theme="dark"] .dd-line-muted { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-line-soft { stroke: rgba(245,245,245,0.22); }
    :root[data-theme="dark"] .dd-line-accent { stroke: #f08a59; }
    :root[data-theme="dark"] .dd-line-link { stroke: #739fdf; }
    :root[data-theme="dark"] .dd-rule { stroke: rgba(245,245,245,0.12); }
    :root[data-theme="dark"] .dd-marker-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-marker-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-marker-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-marker-open { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-hollow-tri { fill: #2d3142; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-filled-dia { fill: #f5f5f5; stroke: #f5f5f5; }

    body {
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>The Server Component Mental Model</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-react-server-components-0-0-title 01-react-server-components-0-0-desc">
        <title id="01-react-server-components-0-0-title">The Server Component Mental Model</title>
        <desc id="01-react-server-components-0-0-desc">Architecture diagram for The Server Component Mental Model illustrating relationships across ServerLayout - ServerSidebar - ServerContent - ClientCommentForm, ClientNav (interactive) ClientSearchBar ClientCommentForm.</desc>
        <defs>
          <pattern id="01-react-server-components-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-react-server-components-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-react-server-components-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-react-server-components-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-react-server-components-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-react-server-components-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="56" y="164" width="264" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="68" y="168" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="132" y="177" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">SERVER TREE (RUNS ON…</text>
          <rect class="dd-mask" x="72" y="192" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="72" y="192" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="80" y="198" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="96" y="207" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="188" y="231" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ServerLayout</text>
          <text class="dd-txt-muted" x="188" y="249" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- ServerSidebar · - ServerContent · -</text>
          <text class="dd-txt-muted" x="188" y="262" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ClientCommentForm</text>
          <text class="dd-wm-accent" x="296" y="270" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="72" y="88" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="72" y="88" width="232" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="80" y="94" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="96" y="103" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="188" y="125" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ClientNav (interactive)</text>
          <text class="dd-txt-muted" x="188" y="143" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ClientSearchBar · ClientCommentForm</text>
        <line class="dd-rule" x1="40" y1="364" x2="920" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="380" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="160" y="392" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

Server components can:

- Access databases, file systems, and internal APIs directly
- Use `async/await` at the component level
- Import large libraries without affecting bundle size
- Read environment variables and secrets safely

Server components cannot:

- Use `useState`, `useEffect`, or any hooks that depend on browser APIs
- Attach event handlers (`onClick`, `onChange`, etc.)
- Access `window`, `document`, or other browser globals
- Use Context providers (but can read from them via client components)

### The "use client" Directive

The `"use client"` directive marks the boundary between the server and client worlds. It goes at the top of a file -- everything in that file and everything it imports becomes part of the client bundle.

```tsx
// components/SearchBar.tsx
'use client';

import { useState } from 'react';

export function SearchBar() {
  const [query, setQuery] = useState('');

  return (
    <input
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      placeholder="Search..."
    />
  );
}
```

**Critical mental model:** `"use client"` does not mean "this only runs on the client." It means "this is the entry point into the client bundle." The component still gets SSR'd to HTML -- but its JavaScript is shipped to the browser for hydration and interactivity.

### The "use server" Directive

The `"use server"` directive marks functions that can be called from the client but execute on the server. These are called **Server Actions**.

```tsx
// actions/comments.ts
'use server';

import { db } from '@/lib/database';
import { revalidatePath } from 'next/cache';

export async function addComment(formData: FormData) {
  const text = formData.get('text') as string;
  const postId = formData.get('postId') as string;

  await db.comments.create({
    data: { text, postId },
  });

  revalidatePath(`/posts/${postId}`);
}
```

```tsx
// components/CommentForm.tsx
'use client';

import { addComment } from '@/actions/comments';

export function CommentForm({ postId }: { postId: string }) {
  return (
    <form action={addComment}>
      <input type="hidden" name="postId" value={postId} />
      <textarea name="text" required />
      <button type="submit">Post Comment</button>
    </form>
  );
}
```

Server Actions work with native `<form>` elements, enabling progressive enhancement -- the form works even before JavaScript loads.

### Server vs Client Component Decision Tree

```html preview title="Server vs Client Component Decision Tree"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Server vs Client Component Decision Tree</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      color-scheme: light;
      --color-paper: #f5f5f5;
      --color-paper-2: #ececec;
      --color-card: #ffffff;
      --color-ink: #2d3142;
      --color-muted: #4f5d75;
      --color-soft: #5a6580;
      --color-rule: rgba(45,49,66,0.12);
      --color-rule-solid: #bfc0c0;
      --color-accent: #bf4520;
      --color-accent-tint: rgba(191,69,32,0.08);
      --color-link: #2e5aa8;
      --font-sans: 'Geist', system-ui, sans-serif;
      --font-sans-cjk: 'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif;
      --font-serif: 'Instrument Serif', 'Noto Serif', 'Noto Serif KR', 'Noto Serif TC', 'PingFang SC', serif;
      --font-mono: 'Geist Mono', ui-monospace, monospace;
      --motion-fast: 160ms;
      --motion-step: 420ms;
      --motion-hold: 560ms;
      --motion-total: 2800ms;
      --motion-ease: cubic-bezier(.2,.8,.2,1);
    }
    :root[data-theme="dark"] {
      color-scheme: dark;
      --color-paper: #2d3142;
      --color-paper-2: #393e53;
      --color-card: #393e53;
      --color-ink: #f5f5f5;
      --color-muted: #bfc0c0;
      --color-soft: #949eb2;
      --color-rule: rgba(245,245,245,0.12);
      --color-rule-solid: rgba(191,192,192,0.25);
      --color-accent: #f08a59;
      --color-accent-tint: rgba(240,138,89,0.12);
      --color-link: #739fdf;
    }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        color-scheme: dark;
        --color-paper: #2d3142;
        --color-paper-2: #393e53;
        --color-card: #393e53;
        --color-ink: #f5f5f5;
        --color-muted: #bfc0c0;
        --color-soft: #949eb2;
        --color-rule: rgba(245,245,245,0.12);
        --color-rule-solid: rgba(191,192,192,0.25);
        --color-accent: #f08a59;
        --color-accent-tint: rgba(240,138,89,0.12);
        --color-link: #739fdf;
      }
    }
    :root[data-theme="dark"] .dd-bg,
    :root[data-theme="dark"] .dd-mask { fill: #2d3142; }
    :root[data-theme="dark"] .dd-dot { fill: rgba(245,245,245,0.10); }
    :root[data-theme="dark"] .dd-zone { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.14); }
    :root[data-theme="dark"] .dd-box-focal { fill: rgba(240,138,89,0.12); stroke: #f08a59; }
    :root[data-theme="dark"] .dd-box-backend { fill: #393e53; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-box-store { fill: rgba(245,245,245,0.06); stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-box-external { fill: rgba(245,245,245,0.04); stroke: rgba(245,245,245,0.32); }
    :root[data-theme="dark"] .dd-box-input { fill: rgba(191,192,192,0.10); stroke: #949eb2; }
    :root[data-theme="dark"] .dd-box-optional { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.26); }
    :root[data-theme="dark"] .dd-box-security { fill: rgba(240,138,89,0.07); stroke: rgba(240,138,89,0.60); }
    :root[data-theme="dark"] .dd-tag-focal { stroke: rgba(240,138,89,0.55); }
    :root[data-theme="dark"] .dd-tag-ink { stroke: rgba(245,245,245,0.38); }
    :root[data-theme="dark"] .dd-tag-muted { stroke: rgba(191,192,192,0.45); }
    :root[data-theme="dark"] .dd-tag-soft { stroke: rgba(148,158,178,0.45); }
    :root[data-theme="dark"] .dd-txt-ink { fill: #f5f5f5; }
    :root[data-theme="dark"] .dd-txt-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-txt-soft { fill: #949eb2; }
    :root[data-theme="dark"] .dd-txt-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-txt-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-wm-ink { fill: rgba(245,245,245,0.06); }
    :root[data-theme="dark"] .dd-wm-accent { fill: rgba(240,138,89,0.10); }
    :root[data-theme="dark"] .dd-line-muted { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-line-soft { stroke: rgba(245,245,245,0.22); }
    :root[data-theme="dark"] .dd-line-accent { stroke: #f08a59; }
    :root[data-theme="dark"] .dd-line-link { stroke: #739fdf; }
    :root[data-theme="dark"] .dd-rule { stroke: rgba(245,245,245,0.12); }
    :root[data-theme="dark"] .dd-marker-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-marker-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-marker-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-marker-open { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-hollow-tri { fill: #2d3142; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-filled-dia { fill: #f5f5f5; stroke: #f5f5f5; }

    body {
      margin: 0;
      padding: 20px 24px 18px;
      color: var(--color-ink);
      background: var(--color-paper);
      font-family: var(--font-sans);
    }
    [data-motion-root] {
      width: 100%;
      max-width: 1732px;
      min-width: 0;
      margin: 0 auto;
    }
    .eyebrow {
      margin: 0 0 6px;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      margin: 0 0 16px;
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    svg { display: block; width: 100%; min-width: 1732px; }

    .motion-ready [data-motion-item] {
      opacity: .14;
      transform: translateY(6px);
      transform-box: fill-box;
      transform-origin: center;
      transition: opacity var(--motion-step) var(--motion-ease),
                  transform var(--motion-step) var(--motion-ease);
    }
    .motion-ready [data-motion-item].is-visible,
    .motion-ready[data-frame="end"] [data-motion-item],
    .motion-ready[data-frame="static"] [data-motion-item] {
      opacity: 1;
      transform: none;
    }
    .draw-path {
      fill: none;
      stroke: var(--color-accent);
      stroke-width: 2.4;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      pointer-events: none;
    }
    .motion-ready .draw-path.is-visible {
      animation: draw-path var(--motion-step) linear forwards;
    }
    @keyframes draw-path { to { stroke-dashoffset: 0; } }

    [data-motion-controls] {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--color-rule);
    }
    .motion-ready [data-motion-controls] { display: flex; }
    [data-motion-controls][hidden] { display: none !important; }
    [data-motion-controls] button {
      min-width: 44px;
      min-height: 44px;
      padding: 6px 11px;
      border: 1px solid var(--color-rule-solid);
      border-radius: 4px;
      color: var(--color-ink);
      background: var(--color-card);
      font: 600 11.5px/1 var(--font-sans);
      cursor: pointer;
    }
    [data-motion-controls] button:hover { border-color: var(--color-accent); }
    [data-motion-controls] button:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }
    [data-motion-controls] button:disabled { cursor: not-allowed; opacity: .42; }
    .keyboard-help {
      color: var(--color-soft);
      font: 400 10.5px/1.4 var(--font-mono);
      margin-left: 4px;
    }
    [data-motion-status-visible] {
      margin-left: auto;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0,0,0,0);
      white-space: nowrap;
      border: 0;
    }
    noscript p {
      margin: 10px 0 0;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    html[data-motion="static"] [data-motion-controls],
    html[data-motion="static"] [data-motion-decorative] { display: none !important; }
    html[data-motion="static"] [data-motion-item] {
      opacity: 1 !important;
      transform: none !important;
      animation: none !important;
      transition: none !important;
    }
    html[data-motion="step"] [data-motion-controls],
    html[data-motion="step"] [data-motion-decorative] { display: none !important; }
    html[data-motion="step"] [data-motion-item] {
      animation: none !important;
      transition: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: .001ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
        transition-duration: .001ms !important;
      }
      [data-motion-item] { opacity: 1 !important; transform: none !important; }
      [data-motion-decorative] { display: none !important; }
      [data-motion-controls] { display: none !important; }
    }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
      [data-motion-controls], [data-motion-decorative] { display: none !important; }
      [data-motion-item] {
        opacity: 1 !important;
        transform: none !important;
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
</head>
<body>
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Server vs Client Component Decision Tree</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1732 620" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-react-server-components-1-1-title 01-react-server-components-1-1-desc">
        <title id="01-react-server-components-1-1-title">Server vs Client Component Decision Tree</title>
        <desc id="01-react-server-components-1-1-desc">Architecture diagram for Server vs Client Component Decision Tree illustrating relationships across Does the component need..., useState, useEffect, useReducer?, onClick, onChange, onSubmit handlers?, Browser APIs (windo</desc>
        <defs>
          <pattern id="01-react-server-components-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-react-server-components-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-react-server-components-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-react-server-components-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-react-server-components-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-react-server-components-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 272,122 H 284 Q 292,122 292,114 V 90 Q 292,82 300,82 H 460" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-react-server-components-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 272,143 H 300 Q 308,143 308,151 V 182 Q 308,190 316,190 H 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 272,164 H 316 Q 324,164 324,172 V 282 Q 324,290 332,290 H 444" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 272,184 H 332 Q 340,184 340,192 V 336 Q 340,344 348,344 H 680 Q 688,344 688,336 V 94 Q 688,86 696,86 H 816" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 640,78 H 696 Q 704,78 704,86 V 352 Q 704,360 712,360 H 1372 Q 1380,360 1380,352 V 227 Q 1380,219 1388,219 H 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 668,194 H 682 a 6,6 0 0,1 12,0 H 712 Q 720,194 720,202 V 368 Q 720,376 728,376 H 1388 Q 1396,376 1396,368 V 248 Q 1396,240 1404,240 H 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 656,294 H 682 a 6,6 0 0,1 12,0 H 698 a 6,6 0 0,1 12,0 H 728 Q 736,294 736,302 V 384 Q 736,392 744,392 H 1404 Q 1412,392 1412,384 V 268 Q 1412,260 1420,260 H 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1048,90 H 1060 Q 1068,90 1068,98 V 400 Q 1068,408 1076,408 H 1420 Q 1428,408 1428,400 V 289 Q 1428,281 1436,281 H 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 272,204 H 318 a 6,6 0 0,1 12,0 H 348 Q 356,204 356,212 V 416 Q 356,424 364,424 H 744 Q 752,424 752,416 V 186 Q 752,178 760,178 H 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 272,225 H 318 a 6,6 0 0,1 12,0 H 334 a 6,6 0 0,1 12,0 H 364 Q 372,225 372,233 V 432 Q 372,440 380,440 H 760 Q 768,440 768,432 V 294 Q 768,286 776,286 H 816" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 272,246 H 318 a 6,6 0 0,1 12,0 H 334 a 6,6 0 0,1 12,0 H 350 a 6,6 0 0,1 12,0 H 380 Q 388,246 388,254 V 448 Q 388,456 396,456 H 1076 Q 1084,456 1084,448 V 206 Q 1084,198 1092,198 H 1164" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1028,174 H 1062 a 6,6 0 0,1 12,0 H 1092 Q 1100,174 1100,182 V 464 Q 1100,472 1108,472 H 1436 Q 1444,472 1444,464 V 124 Q 1444,116 1452,116 H 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1048,298 H 1062 a 6,6 0 0,1 12,0 H 1078 a 6,6 0 0,1 12,0 H 1108 Q 1116,298 1116,306 V 480 Q 1116,488 1124,488 H 1452 Q 1460,488 1460,480 V 145 Q 1460,137 1468,137 H 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1360,181 H 1438 a 6,6 0 0,1 12,0 H 1468 Q 1476,181 1476,173 V 103 Q 1476,95 1484,95 H 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-react-server-components-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 272,122 H 284 Q 292,122 292,114 V 90 Q 292,82 300,82 H 460"/>
        <rect class="dd-mask" x="1026" y="341" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1042" y="350" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="1042" y="357" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1058" y="366" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="1058" y="373" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1074" y="382" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="1232" y="389" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1248" y="398" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="1452" y="288" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1468" y="297" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="1468" y="306" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1484" y="315" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="1402" y="162" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1418" y="171" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Does the component need...">
          <rect class="dd-mask" x="48" y="96" width="224" height="176" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="48" y="96" width="224" height="176" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="56" y="102" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="72" y="111" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="160" y="195" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Does the component need...</text>
          <text class="dd-wm-accent" x="264" y="266" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: useState, useEffect, useReducer?, onClick, onChange, onSubmit handlers?">
          <rect class="dd-mask" x="460" y="48" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="460" y="48" width="180" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="468" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="484" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="550" y="86" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">useState, useEffect,</text>
          <text class="dd-txt-ink" x="550" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">useReducer?</text>
          <rect class="dd-mask" x="436" y="152" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="436" y="152" width="232" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="444" y="158" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="460" y="167" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="552" y="190" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">onClick, onChange, onSubmit</text>
          <text class="dd-txt-ink" x="552" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">handlers?</text>
          <rect class="dd-mask" x="444" y="256" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="444" y="256" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="452" y="262" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="468" y="271" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="550" y="294" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser APIs (window,</text>
          <text class="dd-txt-ink" x="550" y="309" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">document, localStorage)?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Third-party client libraries (date pickers, maps, rich t…, Direct datab">
          <rect class="dd-mask" x="816" y="48" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="816" y="48" width="232" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="824" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="840" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="932" y="86" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Third-party client libraries</text>
          <text class="dd-txt-ink" x="932" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(date pickers, maps, rich t…</text>
          <rect class="dd-mask" x="840" y="152" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="840" y="152" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="848" y="158" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="862" y="167" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="934" y="190" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Direct database / API</text>
          <text class="dd-txt-ink" x="934" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">access?</text>
          <rect class="dd-mask" x="816" y="256" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="816" y="256" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="824" y="262" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="838" y="271" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="932" y="294" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Heavy dependencies that</text>
          <text class="dd-txt-ink" x="932" y="309" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">don&#x27;t need to be in the bun…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Only renders static or async-fetched content?">
          <rect class="dd-mask" x="1164" y="152" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="1164" y="152" width="196" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="1172" y="158" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1190" y="167" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="1262" y="190" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Only renders static or</text>
          <text class="dd-txt-ink" x="1262" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">async-fetched content?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: &#x27;use client&#x27;, Server Component">
          <rect class="dd-mask" x="1524" y="196" width="152" height="116" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="1524" y="196" width="152" height="116" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="1532" y="202" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1548" y="211" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="1600" y="257" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">&#x27;use client&#x27;</text>
          <text class="dd-txt-muted" x="1600" y="275" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Client Component)</text>
          <rect class="dd-mask" x="1524" y="64" width="152" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1524" y="64" width="152" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1532" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1546" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="1600" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Server Component</text>
          <text class="dd-txt-muted" x="1600" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(default)</text>
        </g>
        <line class="dd-rule" x1="40" y1="568" x2="1692" y2="568" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="584" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="596" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="604" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="596" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="604" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-input" x="270" y="596" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="604" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="380" y="596" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="400" y="604" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-optional" x="495" y="596" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="515" y="604" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
    </div>
    <p class="sr-only" data-motion-status role="status" aria-live="polite" aria-atomic="true"></p>
    <noscript><p>Animation controls require JavaScript. The complete final diagram is shown above.</p></noscript>
  </main>
  <script data-diagram-controls>
    (() => {
      const params = new URLSearchParams(location.search);
      const staticOverride = params.get('motion') === 'static' || document.documentElement.dataset.motion === 'static';
      const requestedStep = params.get('step');
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      document.fonts.ready.then(() => { document.documentElement.dataset.fontsReady = 'true'; });

      document.querySelectorAll('[data-motion-root]').forEach((root) => {
        const count = Number(root.dataset.stepCount);
        const hold = parseFloat(getComputedStyle(root).getPropertyValue('--motion-hold')) || 720;
        const parsedStep = requestedStep !== null && /^\d+$/.test(requestedStep) ? Number(requestedStep) : null;
        const exactStep = params.get('motion') === 'step' && Number.isSafeInteger(parsedStep) && parsedStep >= 0 && parsedStep <= count ? parsedStep : null;
        const items = [...root.querySelectorAll('[data-motion-item]')];
        const labels = Array.from({ length: count + 1 }, (_, index) => index === 0
          ? 'Ready'
          : items.filter((item) => !item.hasAttribute('data-motion-decorative') && Number(item.dataset.step) === index)
              .map((item) => item.getAttribute('aria-label')).join('; '));
        const controls = root.querySelector('[data-motion-controls]');
        const status = root.querySelector('[data-motion-status]');
        const visibleStep = root.querySelector('[data-motion-step-label]');
        let step = count;
        let timer = 0;
        let playing = false;
        let stepBeforeReduce = 0;
        let resumeAfterReduce = root.dataset.motionMode === 'reveal';

        const buttons = (action) => controls.querySelector(`[data-motion-action="${action}"]`);
        const clearClock = () => { window.clearTimeout(timer); timer = 0; };
        const announce = () => { status.textContent = `Step ${step} of ${count}: ${labels[step] || 'Complete'}`; };
        const setControlsAvailable = (available) => {
          controls.hidden = !available;
          controls.setAttribute('aria-hidden', String(!available));
          controls.dataset.playbackDisabled = String(!available);
          controls.querySelectorAll('button').forEach((control) => { control.disabled = !available; });
        };

        function render(next, userInitiated = false) {
          step = Math.max(0, Math.min(count, next));
          root.dataset.stepCurrent = String(step);
          root.dataset.frame = step === count ? 'end' : step === 0 ? 'start' : 'step';
          items.forEach((item) => {
            const itemStep = Number(item.dataset.step);
            item.classList.toggle('is-visible', itemStep <= step);
            item.classList.toggle('is-current', itemStep === step);
          });
          if (visibleStep) visibleStep.textContent = String(step);
          const unavailable = controls.dataset.playbackDisabled === 'true';
          buttons('prev').disabled = unavailable || step === 0;
          buttons('next').disabled = unavailable || step === count;
          if (userInitiated) announce();
        }

        function pause(userInitiated = false) {
          clearClock();
          playing = false;
          root.classList.remove('is-playing');
          buttons('play').setAttribute('aria-pressed', 'false');
          buttons('pause').setAttribute('aria-pressed', 'true');
          if (userInitiated) status.textContent = `Paused at step ${step} of ${count}`;
        }

        function finish() {
          pause(false);
          root.dataset.frame = 'end';
          status.textContent = `Complete · step ${count} of ${count}`;
        }

        function tick() {
          if (!playing) return;
          if (step >= count) { finish(); return; }
          render(step + 1, false);
          if (step >= count) { finish(); return; }
          timer = window.setTimeout(tick, hold);
        }

        function play(fromStart = false, userInitiated = false) {
          clearClock();
          if (fromStart || step >= count) render(0, userInitiated);
          playing = true;
          root.classList.add('is-playing');
          buttons('play').setAttribute('aria-pressed', 'true');
          buttons('pause').setAttribute('aria-pressed', 'false');
          timer = window.setTimeout(tick, hold);
        }

        controls.addEventListener('click', (event) => {
          const button = event.target.closest('[data-motion-action]');
          if (!button) return;
          const action = button.dataset.motionAction;
          if (action === 'play') play(false, true);
          if (action === 'pause') pause(true);
          if (action === 'replay') play(true, true);
          if (action === 'prev') { pause(false); render(step - 1, true); }
          if (action === 'next') { pause(false); render(step + 1, true); }
        });

        root.addEventListener('keydown', (event) => {
          if (event.target.matches('input, textarea, select, a[href]')) return;
          const keys = { ArrowLeft: step - 1, ArrowRight: step + 1, Home: 0, End: count };
          if (event.code === 'Space' && !event.target.closest('button')) {
            event.preventDefault();
            playing ? pause(true) : play(false, true);
            return;
          }
          if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'r') {
            event.preventDefault();
            play(true, true);
            return;
          }
          if (!(event.key in keys)) return;
          event.preventDefault();
          pause(false);
          render(keys[event.key], true);
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && playing) pause(false);
        });
        reduce.addEventListener('change', (event) => {
          if (event.matches && root.dataset.motionState !== 'reduced') {
            stepBeforeReduce = step;
            resumeAfterReduce = playing;
          }
          pause(false);
          if (event.matches) {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'reduced';
            status.textContent = 'Reduced motion · complete static frame · playback controls unavailable';
          } else if (staticOverride || root.dataset.motionMode === 'none') {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'static';
            status.textContent = 'Static frame · complete diagram · playback controls unavailable';
          } else {
            delete root.dataset.motionState;
            if (exactStep !== null) {
              setControlsAvailable(false);
              render(exactStep, false);
              root.dataset.frame = 'step';
              root.dataset.motionState = 'test';
              status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
            } else {
              setControlsAvailable(true);
              render(stepBeforeReduce, false);
              status.textContent = `Ready · step ${step} of ${count}`;
              if (resumeAfterReduce && root.dataset.motionMode === 'reveal') {
                play(false, false);
              }
            }
            resumeAfterReduce = false;
          }
        });

        if (staticOverride) {
          document.documentElement.dataset.motion = 'static';
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = 'static';
          status.textContent = 'Static frame · complete diagram · playback controls unavailable';
        } else if (reduce.matches || root.dataset.motionMode === 'none') {
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = reduce.matches ? 'reduced' : 'static';
          status.textContent = reduce.matches
            ? 'Reduced motion · complete static frame · playback controls unavailable'
            : 'Static frame · complete diagram · playback controls unavailable';
        } else if (exactStep !== null) {
          document.documentElement.dataset.motion = 'step';
          pause(false);
          setControlsAvailable(false);
          render(exactStep, false);
          root.dataset.frame = 'step';
          root.dataset.motionState = 'test';
          status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
        } else if (root.dataset.motionMode === 'reveal') {
          setControlsAvailable(true);
          render(0, false);
          play(false, false);
        } else {
          pause(false);
          setControlsAvailable(true);
          render(0, false);
          status.textContent = `Ready · step 0 of ${count}`;
        }
        root.classList.add('motion-ready');
      });
    })();
  </script>
</body>
</html>
```

**The principle:** Start with server components by default. Only add `"use client"` when the component needs interactivity or browser APIs. Push the client boundary as far down the tree as possible.

### Composition Pattern: Server Wrapping Client

Server components can import and render client components. Client components **cannot** import server components -- but they can _accept_ server components as children or props.

```tsx
// ServerLayout.tsx (server component -- no directive needed)
import { ClientTabs } from './ClientTabs';
import { ServerExpensiveChart } from './ServerExpensiveChart';

export async function ServerLayout() {
  const data = await fetchDashboardData();

  return (
    <ClientTabs
      tabs={['Overview', 'Analytics']}
      // Server component passed as a prop
      analyticsPanel={<ServerExpensiveChart data={data} />}
    >
      {/* Server component passed as children */}
      <ServerOverview data={data} />
    </ClientTabs>
  );
}
```

```tsx
// ClientTabs.tsx
'use client';

import { useState, ReactNode } from 'react';

interface Props {
  tabs: string[];
  children: ReactNode;
  analyticsPanel: ReactNode;
}

export function ClientTabs({ tabs, children, analyticsPanel }: Props) {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <div>
      <nav>
        {tabs.map((tab, i) => (
          <button key={tab} onClick={() => setActiveTab(i)}>
            {tab}
          </button>
        ))}
      </nav>
      {activeTab === 0 ? children : analyticsPanel}
    </div>
  );
}
```

**Why this works:** The server components are rendered on the server and serialized into the RSC payload. The client component receives them as opaque React elements -- it does not need to re-execute their code.

### Data Fetching with Server Components

Server components make data fetching dramatically simpler. No `useEffect`, no loading state management, no data fetching libraries needed for the initial load.

```tsx
// app/posts/[id]/page.tsx (server component by default in Next.js App Router)
import { db } from '@/lib/database';
import { CommentForm } from '@/components/CommentForm';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function PostPage({ params }: Props) {
  const { id } = await params;

  // Direct database access -- no API layer needed
  const post = await db.posts.findUnique({
    where: { id },
    include: { author: true, comments: true },
  });

  if (!post) {
    notFound();
  }

  return (
    <article>
      <h1>{post.title}</h1>
      <p>By {post.author.name}</p>
      <div dangerouslySetInnerHTML={{ __html: post.htmlContent }} />

      <section>
        <h2>Comments ({post.comments.length})</h2>
        {post.comments.map((comment) => (
          <div key={comment.id}>
            <p>{comment.text}</p>
          </div>
        ))}
        <CommentForm postId={id} />
      </section>
    </article>
  );
}
```

### Streaming and Suspense

Server components integrate with React Suspense to enable streaming. Instead of waiting for all data before sending any HTML, the server streams chunks as they become ready.

```tsx
import { Suspense } from 'react';

export default async function DashboardPage() {
  return (
    <div>
      <h1>Dashboard</h1>

      {/* This renders immediately */}
      <Suspense fallback={<UserCardSkeleton />}>
        <UserCard />
      </Suspense>

      {/* This can stream in later, independently */}
      <Suspense fallback={<RevenueChartSkeleton />}>
        <RevenueChart />
      </Suspense>

      {/* And this can stream in whenever it's ready */}
      <Suspense fallback={<ActivityFeedSkeleton />}>
        <ActivityFeed />
      </Suspense>
    </div>
  );
}

async function RevenueChart() {
  // This might take 2 seconds -- it doesn't block the rest of the page
  const data = await fetchRevenueData();
  return <Chart data={data} />;
}

async function ActivityFeed() {
  // This might take 500ms -- it streams in before RevenueChart
  const feed = await fetchActivityFeed();
  return (
    <ul>
      {feed.map((item) => (
        <li key={item.id}>{item.message}</li>
      ))}
    </ul>
  );
}
```

**How streaming works under the hood:**

1. Server sends the initial HTML shell with skeleton fallbacks
2. As each async component resolves, the server sends an HTML chunk
3. A small inline `<script>` replaces the skeleton with the real content
4. No hydration needed for server-only components

### RSC vs SSR vs SSG vs ISR

| Aspect                 | SSG                 | ISR                              | SSR                  | RSC                               |
| ---------------------- | ------------------- | -------------------------------- | -------------------- | --------------------------------- |
| **When it runs**       | Build time          | Build + revalidation             | Every request        | Every request (server components) |
| **JavaScript shipped** | All component code  | All component code               | All component code   | Only client component code        |
| **Data freshness**     | Stale until rebuild | Stale within revalidation window | Always fresh         | Always fresh                      |
| **TTFB**               | Instant (CDN)       | Instant (CDN, may be stale)      | Slow (server render) | Can stream progressively          |
| **Interactivity**      | After hydration     | After hydration                  | After hydration      | Immediate for server parts        |
| **Database access**    | At build time only  | At revalidation time             | Via API routes       | Direct in components              |
| **Bundle size**        | Full app            | Full app                         | Full app             | Only client components            |
| **Caching**            | CDN-cacheable       | CDN-cacheable with TTL           | Per-request          | Per-component with cache()        |

**Key insight:** RSC is not a replacement for SSR -- they are complementary. RSC determines _what_ JavaScript ships to the client. SSR determines _when_ HTML is generated. You can have RSC with SSR (the common case in Next.js App Router), RSC with SSG, or RSC with ISR.

### Server Actions In Depth

Server Actions are the mutation counterpart to server component data fetching. They replace API routes for form submissions and data mutations.

```tsx
// app/settings/page.tsx
import { updateProfile } from '@/actions/profile';

export default async function SettingsPage() {
  const user = await getCurrentUser();

  return (
    <form action={updateProfile}>
      <input name="name" defaultValue={user.name} />
      <input name="email" defaultValue={user.email} />
      <SubmitButton />
    </form>
  );
}
```

```tsx
// components/SubmitButton.tsx
'use client';

import { useFormStatus } from 'react-dom';

export function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending}>
      {pending ? 'Saving...' : 'Save Changes'}
    </button>
  );
}
```

```tsx
// actions/profile.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

const ProfileSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
});

export async function updateProfile(formData: FormData) {
  const parsed = ProfileSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  await db.users.update({
    where: { id: getCurrentUserId() },
    data: parsed.data,
  });

  revalidatePath('/settings');
  redirect('/settings');
}
```

**Progressive enhancement:** This form works without JavaScript. The browser submits the form natively, the server action executes, and the page reloads with updated data. With JavaScript, React intercepts the submission, calls the action via fetch, and updates the UI without a full page reload.

### Next.js App Router Patterns

The App Router is the primary production implementation of RSC. Key patterns:

**Layout nesting:**

```
app/
  layout.tsx          # Root layout (server component)
  page.tsx            # Home page (server component)
  dashboard/
    layout.tsx        # Dashboard layout with sidebar (server component)
    page.tsx          # Dashboard index
    settings/
      page.tsx        # Settings page
```

**Route groups:**

```
app/
  (marketing)/        # Group without URL segment
    layout.tsx        # Marketing layout
    page.tsx          # Landing page
    pricing/page.tsx
  (app)/              # App group with different layout
    layout.tsx        # App layout with navigation
    dashboard/page.tsx
```

**Parallel routes:**

```tsx
// app/dashboard/layout.tsx
export default function DashboardLayout({
  children,
  analytics, // @analytics/page.tsx
  activity, // @activity/page.tsx
}: {
  children: React.ReactNode;
  analytics: React.ReactNode;
  activity: React.ReactNode;
}) {
  return (
    <div>
      {children}
      <div className="grid grid-cols-2">
        {analytics}
        {activity}
      </div>
    </div>
  );
}
```

**Intercepting routes (modals):**

```
app/
  feed/
    page.tsx                    # Feed page
    @modal/
      (.)photo/[id]/page.tsx   # Intercepts /photo/[id] and shows as modal
  photo/
    [id]/
      page.tsx                  # Full photo page (direct navigation)
```

---

## Common Interview Questions

### Q1: Explain the React Server Component architecture. How is it different from SSR?

**Answer:** React Server Components (RSC) and Server-Side Rendering (SSR) solve different problems and work at different levels.

SSR is a rendering strategy: the server generates HTML for the initial page load, then sends all the component JavaScript to the client for hydration. After hydration, the app behaves exactly like a client-side React app. The key problem: you still ship all the component code to the browser, even for components that will never be interactive.

RSC is a component architecture: it introduces a new type of component that executes exclusively on the server. The server serializes the component's output (not its code) into a special format called the RSC payload, which the client interprets to render the UI. Server component JavaScript is never sent to the browser.

In practice, RSC and SSR work together. In Next.js App Router, server components are SSR'd to HTML for the initial page load (fast first paint), and the RSC payload is sent alongside for client-side navigation. Client components are SSR'd and hydrated normally. The result: fast initial loads, smaller bundles, and direct server-side data access.

### Q2: How do you decide what should be a server component vs a client component?

**Answer:** The default should be server component. You only add `"use client"` when the component needs one of these things: state (`useState`, `useReducer`), effects (`useEffect`), event handlers (`onClick`, `onChange`), browser APIs (`window`, `document`, `localStorage`), or third-party libraries that depend on these features.

The goal is to push the client boundary as far down the component tree as possible. Instead of making an entire page a client component because the header has a dropdown, make only the dropdown a client component. The rest of the page stays on the server.

A practical heuristic: if you grep the component for `useState`, `useEffect`, `onClick`, or `onChange` and find nothing, it should probably be a server component. Presentational components that just render data are almost always server components.

### Q3: What happens when a client component tries to import a server component?

**Answer:** This is not supported and will cause a build error. Client components cannot import server components because client component code runs in the browser, which has no access to the server environment.

However, client components can _render_ server components if they receive them as children or props. The server component is rendered on the server and the result is passed as serialized React elements. The client component treats them as opaque nodes -- it does not need to execute their code.

This is the "donut pattern": a server component wraps a client component and passes other server components as children, creating a server-client-server sandwich.

### Q4: How do Server Actions work and how are they different from API routes?

**Answer:** Server Actions are functions marked with `"use server"` that execute on the server but can be called from the client. They are essentially RPC (Remote Procedure Call) endpoints that React manages for you.

When you pass a server action to a form's `action` prop, React handles the submission. Without JavaScript, the browser sends a standard POST request. With JavaScript, React intercepts the submission, serializes the form data, sends it via fetch, and updates the UI with the result.

Compared to API routes: Server Actions are colocated with your component code (better DX), they automatically handle serialization/deserialization, they integrate with React's transition system for optimistic updates, and they support progressive enhancement. API routes are still better for public APIs consumed by external clients, webhook endpoints, and non-form mutations triggered by complex client logic.

### Q5: Explain streaming with Suspense in the context of RSC.

**Answer:** Streaming allows the server to send HTML in chunks as data becomes available, rather than waiting for everything to resolve before sending anything.

When a server component is wrapped in `<Suspense>`, React can send the fallback HTML immediately while the async component is still resolving. Once the data is ready, the server sends an additional HTML chunk with a small inline script that replaces the fallback with the real content.

This means the user sees a meaningful page immediately (with skeletons for slow sections), and each section fills in independently as its data resolves. The order sections appear depends on which data resolves first, not the order in the component tree.

The benefit is a dramatically better user experience for pages with multiple data dependencies of varying latency. Instead of the page being as slow as the slowest query, most of the page loads fast and slow sections stream in progressively.

### Q6: What are the bundle size implications of RSC?

**Answer:** RSC can dramatically reduce client bundle size because server component code is never sent to the browser. In a traditional React app, every component, every utility function it imports, and every npm package it uses ends up in the bundle. With RSC, a server component that imports a 500KB markdown parsing library contributes zero bytes to the client bundle.

In practice, this means you can use heavy server-side libraries (database ORMs, image processing, PDF generation) in server components without any bundle size impact. Only client components and their dependencies are bundled for the browser.

However, there is a nuance: the RSC payload (serialized component output) is sent to the client for client-side navigation. If a server component renders a massive table with 10,000 rows, that HTML-like payload is still transmitted. The savings are in JavaScript execution and parsing, not necessarily in total transfer size for data-heavy pages.

---

## Gotchas & Edge Cases

1. **Serialization boundary.** Props passed from server to client components must be serializable (JSON-compatible). You cannot pass functions, classes, Date objects (use ISO strings), or Symbols across the boundary. Maps and Sets are not serializable either.

2. **Module-level side effects in client components.** If a file marked with `"use client"` has module-level side effects (like `window.addEventListener(...)` at the top level), those effects run on the server during SSR. Always guard browser-specific code with `typeof window !== 'undefined'` or `useEffect`.

3. **Context does not cross the server-client boundary.** A `<ThemeProvider>` in a server component layout does not provide context to server components -- only to client components. Server components cannot use `useContext`. If you need shared data in server components, pass it as props or use module-level caches.

4. **`async` client components are not supported.** Only server components can be async functions. If a client component needs data, it must receive it as props from a server component, use `useEffect` to fetch from an API, or use a data fetching library like TanStack Query.

5. **Revalidation gotchas.** `revalidatePath` and `revalidateTag` only work in server actions and route handlers. Calling them in a server component has no effect. Data cached with `fetch` uses time-based or on-demand revalidation, but direct database queries need `unstable_cache` or the `cache()` function for deduplication.

6. **Server components re-render on navigation.** When the user navigates between pages, server components re-execute on the server. React reconciles the new RSC payload with the existing client-side tree, preserving client component state when possible. But if the component tree structure changes significantly, client state may be lost.

7. **Third-party libraries.** Many npm packages do not have `"use client"` directives. If you import a library that uses `useState` internally in a server component, you get a build error. The fix is to create a wrapper file with `"use client"` that re-exports the library component.

8. **Server actions and closures.** Server actions can close over server-side variables, but those values are serialized and included in the action's reference. Sensitive data (like database connection strings) in the closure is encrypted, but be mindful of what you capture.

9. **TypeScript and RSC.** Async server components return `Promise<JSX.Element>`, which can cause type errors with some component patterns. Use `React.ReactNode` for children props and be aware that the return type differs from client components.

10. **Development vs production.** In development, server components re-execute on every file save and request. In production, caching behavior depends on your framework configuration. What works in dev may behave differently in production due to caching.

---

## Quick Reference

| Directive      | Meaning                      | Where It Goes                                                     |
| -------------- | ---------------------------- | ----------------------------------------------------------------- |
| (none)         | Server component (default)   | N/A -- this is the default in App Router                          |
| `"use client"` | Client component entry point | Top of the file, before imports                                   |
| `"use server"` | Server action                | Top of the file (all exports are actions) or inline in a function |

| Feature                         | Server Component     | Client Component               |
| ------------------------------- | -------------------- | ------------------------------ |
| `async/await`                   | Yes                  | No                             |
| `useState` / `useReducer`       | No                   | Yes                            |
| `useEffect` / `useLayoutEffect` | No                   | Yes                            |
| Event handlers                  | No                   | Yes                            |
| Browser APIs                    | No                   | Yes                            |
| Direct DB access                | Yes                  | No                             |
| Import server components        | Yes                  | No (receive as children/props) |
| Import client components        | Yes                  | Yes                            |
| `fetch` with caching            | Yes (extended fetch) | Yes (standard fetch)           |
| Bundle size impact              | Zero                 | Full                           |

| Pattern            | Description                                                   |
| ------------------ | ------------------------------------------------------------- |
| Default server     | Start everything as server components                         |
| Leaf client        | Push `"use client"` to leaf components only                   |
| Donut pattern      | Server > Client > Server (via children)                       |
| Parallel data      | Use `Promise.all` in server components for parallel fetches   |
| Streaming          | Wrap async components in `<Suspense>` for progressive loading |
| Server actions     | Use `"use server"` functions for mutations                    |
| Progressive forms  | `<form action={serverAction}>` works without JS               |
| Optimistic updates | `useOptimistic` hook in client components with server actions |

| Next.js App Router Feature | Purpose                                 |
| -------------------------- | --------------------------------------- |
| `page.tsx`                 | Route entry point                       |
| `layout.tsx`               | Persistent layout wrapping child routes |
| `loading.tsx`              | Automatic Suspense boundary             |
| `error.tsx`                | Error boundary with retry               |
| `not-found.tsx`            | 404 page                                |
| `route.ts`                 | API route handler                       |
| `(group)`                  | Route group without URL segment         |
| `@slot`                    | Parallel route slot                     |
| `(.)intercepted`           | Intercepting route                      |
| `[param]`                  | Dynamic segment                         |
| `[...params]`              | Catch-all segment                       |
