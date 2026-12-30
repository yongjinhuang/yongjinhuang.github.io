# Real-Time Collaborative Workspaces & Document SaaS

## What Is It?

Real-Time Collaborative Workspace and Document SaaS platforms (Notion, Figma, Linear, Coda, Google Workspace, Miro) replace static local files with multiplayer, cloud-native **Block Trees** and **Scene-Graph Node Canvases**. Instead of emailing file attachments back and forth, dozens of teammates simultaneously edit the same living document, rearrange nested blocks, leave inline comment threads anchored to moving text ranges, share capability links across organizational boundaries, and organize knowledge inside deeply nested hierarchies (`Organization -> Teamspace -> Folder -> Page -> Sub-Block`).

Under the hood, a collaborative workspace is far more than a rich-text editor attached to a WebSocket. It is a tightly coupled system combining **distributed state synchronization (CRDTs / Operational Transformation)**, **graph-based hierarchical access control (ReBAC)**, and **viral seat-based monetization (Editor vs. Viewer vs. External Guest billing state machines)**.

## Why Should You Care?

Collaborative workspace patterns have become the default architecture for modern B2B SaaS — whether you are building a document wiki, a design tool, an AI-assisted canvas, a spreadsheet database, or a collaborative workflow builder. Engineers who treat these systems like standard CRUD apps quickly run into famous production failures:

- **The "Accidental Editor" Viral Bill-Shock Disaster**: A product manager shares a roadmap link set to *"Anyone in `@acme.com` with the link can edit"* in a company-wide `#general` Slack channel. 200 engineers click the link just to read it. If your billing system immediately converts every viewer who opens an edit-capable link into a $16/month Billable Editor seat, Acme Corp gets hit with a surprise $38,400 annual invoice and churns in fury.
- **Inline Comment Character-Offset Drift**: User A highlights characters `[40..55]` (`"$120,000 budget"`) and attaches a comment: *"Approve this number."* Five seconds later, User B types a 30-character sentence at the top of the paragraph (`offset 0`). If comments are anchored to static integer character offsets instead of **CRDT Relative Positions**, the yellow highlight shifts 30 characters left onto unrelated words.
- **CRDT Tombstone Memory Bloat**: Because Conflict-Free Replicated Data Types (Yjs, Automerge) never truly delete characters (marking deleted items as invisible **tombstones** so offline peers can merge edits deterministically), a heavily edited team roadmap accumulates millions of tombstones over a year, bloating to 60 MB in RAM and crashing browser tabs on load.
- **Filtered Database View Data Leaks**: A manager creates a Master Compensation Table in Notion/Airtable, embeds a "Filtered View (Department = Marketing)" on a separate page, and shares that page with Marketing. Because client-side rendering fetches the underlying row schema, any marketing user who opens DevTools can read the CEO's salary unless row-level permission boundaries are enforced server-side.

---

## How It Works (The Business Flow)

### 1. Everything-Is-a-Block / Scene-Graph Node Tree & Fractional Indexing

Modern workspaces do not store a document as a monolithic HTML string or Markdown blob. Instead, every paragraph, heading, checklist item, database row, embed, or Figma vector frame is an addressable **Block / Node record** in a tree:

```json
{
  "id": "blk_01HXYZ98",
  "workspace_id": "ws_acme",
  "type": "todo_item",
  "parent_id": "page_roadmap_q4",
  "sort_key": "a0V",
  "properties": {
    "title": [["Launch Enterprise SSO", [["b"]]], [" by Friday"]],
    "checked": false
  },
  "alive": true,
  "version": 42
}
```

#### Why Integer Array Positions Break & How Fractional Indexing Works

If a page contains 500 blocks and you store their order using an integer column (`position = 1, 2, 3...`), dragging Block 500 to Position 2 requires executing `UPDATE blocks SET position = position + 1 WHERE position >= 2` across 498 database rows — causing lock contention and merge conflicts when two users drag blocks simultaneously.

Instead, production engines (Figma, Linear, Notion-style sync engines) use **Lexicographical Fractional Indexing**:
- Each block stores a base-62 string `sort_key` (`"a0"`, `"a1"`, `"a2"`).
- To insert a block between `"a0"` and `"a1"`, the client computes the lexicographical midpoint `"a0V"` and writes **only a single block mutation** ($O(1)$ database writes).
- **Concurrent Midpoint Collision Guard**: If User A and User B offline both insert a block between `"a0"` and `"a1"` simultaneously, both would compute `"a0V"`. Production fractional indexers append a 2-to-4 character deterministic **client jitter suffix** (`"a0V_c1"` vs. `"a0V_c2"`) or replica ID so sort order remains strictly total across all peers.
- **Tree Reparenting Cycle Guard**: When moving `Folder A` inside `Folder B`, concurrent moves (`User 1 moves A into B` while `User 2 moves B into A`) can create a detached cyclic ring (`A <-> B`) that disappears from the root sidebar. Server-side tree transactions must acquire an ancestor-path lock or run cycle-detection before committing `parent_id` mutations (or use Kleppmann's **Tree CRDT** move-operation log).

---

### 2. Multiplayer Presence & Ephemeral Cursor Channels

A collaborative workspace maintains two strictly separated real-time data planes over WebSockets:

| Data Plane | Payload Examples | Persistence & Reliability | Update Cadence & Fan-Out Strategy |
| :--- | :--- | :--- | :--- |
| **1. Durable Document State Channel (CRDT / OT)** | Text insertions/deletions, block property changes, node moves, comment anchors | **100% Durable**: Appended to WAL / object storage, guaranteed causal delivery, offline queue replay | Event-driven on mutation; merged via Yjs / Automerge / central OT sequencer |
| **2. Ephemeral Awareness Channel (Presence)** | Live mouse `(x, y)` coordinates, text selection range, active block focus ring, "Typing..." indicator | **Zero Database Persistence**: Stored only in-memory on the room gateway; dropped if network lags | Client throttles outbound emits to `15–20 Hz` (every 50–66ms); receivers apply **cubic spline / spring interpolation** to render `60–120 fps` cursor motion |

#### The "All-Hands 500-Viewer Room Storm" & Spectator Overflow Mode

If 500 employees open the company All-Hands document simultaneously and every client broadcasts cursor movements at 20 Hz to all 499 peers, the room server must fan out $500 \times 499 \times 20 \approx 5,000,000$ messages per second — melting both the WebSocket gateway and every user's browser main thread.

1. Limit full bidirectional cursor/presence broadcasting to the **first $K$ active editors** (e.g., $K = 50$ users who have typed or moved their cursor in the last 60 seconds).
2. Place viewers beyond $K$ into **Spectator Mode**: they receive durable document mutations in real time (batched every 250ms), while their individual cursor movements are suppressed and aggregated into a single header counter (`"+450 others viewing"`).

---

### 3. Hierarchical ACL Permission Inheritance & Breaking Inheritance

Workspaces organize content into deep directed graphs: `Organization -> Teamspace -> Folder -> Page -> Sub-Page -> Block`. Determining whether `user_88` can `read`, `comment`, `edit`, or `manage_permissions` on `Block_99` requires walking the authorization graph (modeled after Google Zanzibar / **ReBAC**).

```html preview title="Hierarchical ACL Permission Inheritance & Breaking Inhe"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Hierarchical ACL Permission Inheritance &amp; Breaking Inhe</title>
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
      --motion-total: 3360ms;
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
      max-width: 1000px;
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
    svg { display: block; width: 100%; min-width: 960px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Hierarchical ACL Permission Inheritance &amp; Breaking Inhe</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1204" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-collaborative-workspace-saas-0-0-title 43-collaborative-workspace-saas-0-0-desc">
        <title id="43-collaborative-workspace-saas-0-0-title">Hierarchical ACL Permission Inheritance &amp; Breaking Inhe</title>
        <desc id="43-collaborative-workspace-saas-0-0-desc">Architecture diagram for 3. Hierarchical ACL Permission Inheritance &amp; Breaking Inhe illustrating relationships across Workspace: Acme Corp Default: All Members = Viewer, Teamspace: Product Eng Group Grant: eng_team = Edi</desc>
        <defs>
          <pattern id="43-collaborative-workspace-saas-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-collaborative-workspace-saas-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-collaborative-workspace-saas-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 604,136 V 167 Q 604,172 609,172 H 609 Q 614,172 614,177 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 618,316 V 344 Q 618,352 610,352 H 480 Q 472,352 472,360 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 476,496 V 528 Q 476,532 472,532 H 472 Q 468,532 468,536 V 600" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 509,688 V 716 Q 509,724 517,724 H 580 Q 588,724 588,732 V 824" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 435,688 V 732 Q 435,740 427,740 H 314 Q 306,740 306,748 V 832" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 346,132 V 185 Q 346,188 343,188 H 343 Q 340,188 340,191 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 352,312 V 360 Q 352,368 360,368 H 466 a 6,6 0 0,1 12,0 H 728 Q 736,368 736,376 V 748 Q 736,756 728,756 H 594 a 6,6 0 0,0 -12,0 H 370 Q 362,756 362,764 V 832" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 310,900 V 940 Q 310,948 318,948 H 348 Q 356,948 356,956 V 1040" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 366,900 V 956 Q 366,964 374,964 H 602 Q 610,964 610,972 V 1032" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 352,312 V 360 Q 352,368 360,368 H 466 a 6,6 0 0,1 12,0 H 728 Q 736,368 736,376 V 748 Q 736,756 728,756 H 594 a 6,6 0 0,0 -12,0 H 370 Q 362,756 362,764 V 832"/>
        <rect class="dd-mask" x="364" y="988" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="414" y="997" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES (PRIVATE SU…</text>
        <rect class="dd-mask" x="438" y="945" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="488" y="954" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (STANDARD IN…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Workspace: Acme Corp, 1. Check Explicit Deny / Org Suspension first">
          <rect class="dd-mask" x="504" y="76" width="200" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="76" width="200" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="604" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Workspace: Acme Corp</text>
          <text class="dd-txt-muted" x="604" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Default: All Members = Viewer</text>
          <rect class="dd-mask" x="240" y="76" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="76" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="346" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Check Explicit Deny /</text>
          <text class="dd-txt-ink" x="346" y="116" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Org Suspension first</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Teamspace: Product Eng, 2. Collect Direct Grants on Target Node">
          <rect class="dd-mask" x="512" y="256" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="512" y="256" width="204" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="614" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Teamspace: Product Eng</text>
          <text class="dd-txt-muted" x="614" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Group Grant: eng_team = Editor</text>
          <rect class="dd-mask" x="228" y="256" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="228" y="256" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="344" y="281" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Collect Direct Grants on</text>
          <text class="dd-txt-ink" x="344" y="296" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Target Node</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Page: Q4 Architecture Spec">
          <rect class="dd-mask" x="360" y="436" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="436" width="224" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="462" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Page: Q4 Architecture Spec</text>
          <text class="dd-txt-muted" x="472" y="480" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Inherits: eng_team = Editor</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Sub-Page: M&amp;A Target Evaluation">
          <rect class="dd-mask" x="356" y="600" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="600" width="232" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="626" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sub-Page: M&amp;A Target</text>
          <text class="dd-txt-ink" x="472" y="641" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Evaluation</text>
          <text class="dd-txt-muted" x="472" y="659" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">🔒 BREAK INHERITANCE = TRUE ·</text>
          <text class="dd-txt-muted" x="472" y="672" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Explicit Override: alice, cfo = Edit…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Sub-Sub-Page: Valuation Model, Is break_inheritance">
          <rect class="dd-mask" x="476" y="824" width="224" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="476" y="824" width="224" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="588" y="850" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sub-Sub-Page: Valuation</text>
          <text class="dd-txt-ink" x="588" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Model</text>
          <text class="dd-txt-muted" x="588" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Inherits from P2 + Guest Grant: ·</text>
          <text class="dd-txt-muted" x="588" y="896" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">banker@advisor.io = Commenter</text>
          <rect class="dd-mask" x="244" y="832" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="244" y="832" width="180" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="252" y="838" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="272" y="847" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="334" y="869" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is break_inheritance</text>
          <text class="dd-txt-muted" x="334" y="887" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">enabled on Node?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 3a. Stop upward traversal!, 3b. Traverse parent_id upward;">
          <rect class="dd-mask" x="232" y="1040" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="232" y="1040" width="232" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="348" y="1066" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3a. Stop upward traversal!</text>
          <text class="dd-txt-muted" x="348" y="1084" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ignore ancestor Teamspace/Workspace</text>
          <text class="dd-txt-muted" x="348" y="1097" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">grants</text>
          <rect class="dd-mask" x="516" y="1032" width="196" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="1032" width="196" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="614" y="1058" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3b. Traverse parent_id</text>
          <text class="dd-txt-ink" x="614" y="1073" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">upward;</text>
          <text class="dd-txt-muted" x="614" y="1091" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">compute MAX(direct_role,</text>
          <text class="dd-txt-muted" x="614" y="1104" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">parent_effective_role)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1152" x2="920" y2="1152" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1168" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1180" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1188" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1180" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1188" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

#### Subtle Permission Edge Cases You Must Handle

1. **The "Shared Child Under Private Parent" Breadcrumb Leak**: Suppose `Page_Parent` is private to the Executive Team (`break_inheritance = true`), has the title `"Project Layoff Plan"`, and contains a child page `Page_Child` titled `"Severance FAQ"` shared directly with an HR contractor. If the top navigation breadcrumb renders `Executive Space / Project Layoff Plan / Severance FAQ`, the parent title leaks confidential M&A or layoff plans!
   - **Rule**: If a user has permission on `Node C` but `NONE` on `Parent P`, the API must **redact the parent's title, icon, and metadata** in the breadcrumb payload (`Private Page / Severance FAQ`) and mount `Node C` under the user's `"Shared with Me"` sidebar root.
2. **Moving a Page Across Permission Boundaries**: When a user drags `Page X` from a private folder into a public Teamspace folder, `Page X`'s effective audience expands instantly. Detect whenever `effective_principals(new_parent) != effective_principals(old_parent)` and prompt a confirmation modal (*"Moving this page grants Edit access to 140 members of Product Eng"*).
3. **Filtered Linked Database Views Are Not Security Boundaries**: In Notion/Coda-style block databases, embedding a "Linked View of Database X where `Assignee = current_user()`" inside a shared page only filters the UI query. To secure underlying rows, either require read permission on the entire source database (with an explicit warning to the sharer) or enforce **Row-Level ACLs / View-Scoped Server Queries** so clients cannot fetch unfiltered rows.

---

### 4. Inline Comments Anchored to CRDT Relative Positions

When a user highlights a phrase inside a collaborative paragraph and clicks **"Add Comment"**, how do you store where that highlight lives?

- **The Naive Mistake (Absolute Integer Offsets)**: Storing `{ block_id: "b1", start_index: 24, end_index: 39 }` breaks immediately in a multiplayer document. If another user inserts 12 characters at `index 0`, characters `24..39` are no longer the words the commenter highlighted.
- **The Production Solution (CRDT Relative Positions / Logical Item Anchors)**: In a sequence CRDT (Yjs YATA or Automerge RGA), every character ever inserted has a globally unique, immutable **Item Identifier `(client_id, lamport_clock)`**.
  - Instead of array indices `24..39`, the comment anchor stores `{ start_item_id: (client_7, clock_104), end_item_id: (client_7, clock_119), assoc: 0 }`.
  - No matter how many paragraphs are inserted or deleted above or below the phrase by concurrent peers, the client resolves `(client_7, clock_104)..(client_7, clock_119)` back to the exact surviving characters in $O(\log N)$ time.
  - **Deletion of the Anchored Text**: If a collaborator deletes the entire sentence containing `(client_7, clock_104)..(client_7, clock_119)`, the CRDT items become tombstones (`deleted = true`). The UI detects that the resolved range length is now `0`, displays the **cached snapshot quote string** stored on the comment record at creation time (`quoted_text_snapshot: "Q4 revenue target"`), and moves the thread into a **"Resolved / Context Deleted"** drawer so discussion history is preserved.

---

## Key Terms You'll Hear

| Term | What It Means |
| :--- | :--- |
| **Block Tree / Scene Graph** | Representing a document or canvas as a hierarchical tree of typed nodes (`paragraph`, `table_row`, `frame`) rather than a single blob |
| **Fractional Indexing** | Ordering sibling blocks using lexicographical strings (`"a0"`, `"a0V"`, `"a1"`) so inserting or reordering a block updates only 1 row |
| **CRDT (Conflict-Free Replicated Data Type)** | A data structure (Yjs, Automerge, Loro) where concurrent edits across offline/online peers merge deterministically without a central lock |
| **Operational Transformation (OT)** | An alternative sync model (Google Docs) where a central server serializes operations and transforms positional indices against prior ops |
| **Tombstone** | A metadata marker kept inside a CRDT when text or nodes are deleted so out-of-order/offline edits near that position still merge cleanly |
| **Relative Position Anchor** | Binding an inline comment or cursor selection to immutable CRDT character IDs `(client_id, clock)` instead of shifting integer array offsets |
| **Awareness / Ephemeral Channel** | A non-persisted, lossy pub/sub stream used for high-frequency cursor positions, viewport bounds, and active user avatars |
| **ReBAC (Relationship-Based Access Control)** | Resolving permissions by traversing graph relationships (`user -> member_of -> teamspace -> parent_of -> folder -> parent_of -> page`) |
| **Breaking Inheritance** | Toggling a child folder or page to ignore broader ancestor permissions (`Workspace`/`Teamspace`) and allow only explicitly listed principals |
| **Capability Link** | A cryptographic share URL granting anyone (or any domain member) holding the token a specific role (`view`, `comment`, `edit`) |
| **Provisional Editor / True-Up Grace Window** | Allowing a user to edit immediately for zero friction while giving the Workspace Admin a 7-to-14-day window before billing to approve or downgrade |
| **External Guest vs. Workspace Member** | Distinguishing outside contractors invited to specific pages (often free up to a ratio cap) from internal employees holding full workspace access |

---

## Common Patterns

### Pattern 1: Dual-Layer Storage — Hot Operation Log + Compacted Snapshot Blob

Loading a document by replaying 250,000 individual keystroke operations takes seconds of CPU parsing, whereas rewriting a 5 MB document snapshot to PostgreSQL/S3 on every keystroke destroys write throughput.
1. **Hot Incremental Op-Log (WAL)**: While users actively edit a room, the WebSocket server appends small binary CRDT update deltas (`100–500 bytes`) to a fast append-only store (Redis Streams / DynamoDB / Postgres WAL) every few hundred milliseconds.
2. **Compacted Base Snapshot**: When a room goes idle (all WebSockets disconnect for 60s) or incremental deltas exceed `500 ops`, a worker merges the deltas into the base CRDT state, writes `snapshot_vN.bin` to Object Storage (S3/R2), and truncates consumed WAL entries.
3. **Fast Cold Start**: On page open, the client fetches `snapshot_vN.bin` from CDN plus only the few uncompacted WAL rows where `seq > N`.

### Pattern 2: Intelligent Version History Coalescing ("Session Checkpoints")

Showing 40,000 individual character-level CRDT updates in a "Version History" sidebar is useless to humans. Group continuous edits into **Coalesced Editing Sessions** within a **10-minute sliding inactivity window** (up to a 30-minute hard boundary), and force an explicit checkpoint on high-signal events: **Named Version Save**, **permission change**, **bulk deletion (>20% of blocks removed)**, or **external guest join**.

---

## Gotchas & Edge Cases

- **Copy-Paste Block ID Collisions**: When a user copies 10 blocks and pastes them into the same page, the client must recursively regenerate fresh UUIDs for every pasted block and rewrite internal cross-block references before emitting the CRDT transaction.
- **Undo/Redo Stack Scope in Multiplayer (`Ctrl+Z` Trap)**: If Alice types a sentence, Bob types a heading at the top of the page, and Alice presses `Ctrl+Z`, a naive global undo stack undoes **Bob's** heading! Always use a **Local-Origin Undo Manager** (`Y.UndoManager` scoped strictly to `origin == local_user`), which inverts only Alice's operations while preserving Bob's concurrent changes.
- **Offline Permission Revocation Race**: Eve opens a sensitive M&A document, puts her laptop in Airplane Mode, and edits locally for 3 hours while the Admin revokes her access at hour 1. When Eve reconnects, the sync gateway must re-verify ACL permissions on **every incoming sync frame**, reject her queued deltas, and wipe her local IndexedDB cache with `403 Access Revoked`.
- **The Personal-Email Guest Billing Loophole**: To avoid paying $20/seat/month for 50 employees, a startup buys 1 Admin seat (`founder@startup.io`) and invites all 49 employees as "Free External Guests" via personal `@gmail.com` addresses onto the root folder. Combat this by capping Free Guests per Paid Seat (`5 guests per 1 paid seat`), blocking Guests from Teamspace roots, and flagging accounts where $>10$ "guests" log in from the same office IP/device cluster.

---

## Industry War Stories & Non-Obvious Best Practices

### 1. Link-Sharing Capabilities vs. The "Accidental Editor" Viral Bill-Shock Problem

In product-led growth (PLG) collaboration tools (Figma, Notion, Miro), a user clicks **"Share"**, sets the link capability to **"Anyone at `@acme.com` with the link can edit"**, and pastes the URL into Slack.

1. 120 coworkers click the Slack link solely to **read** the spec.
2. Because the URL token carries `capability = edit`, a naive backend inserts `{ user_id, role: "editor", billable: true }` upon page load and increments Stripe seat quantity by `+120`.
3. At month-end, Acme Corp receives a surprise $23,000 invoice for 120 "Editors" who never typed a character, causing immediate chargebacks and enterprise churn.

**Production Best Practice — View-First Entry + Provisional Seat True-Up State Machine:**

```html preview title="Link-Sharing Capabilities vs. The 'Accidental Editor' V"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Link-Sharing Capabilities vs. The &#x27;Accidental Editor&#x27; V</title>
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
      --motion-total: 2240ms;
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
      max-width: 1000px;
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
    svg { display: block; width: 100%; min-width: 960px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">State Machine · Product Growth</p>
    <h1>Link-Sharing Capabilities vs. The &#x27;Accidental Editor&#x27; V</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 596" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-collaborative-workspace-saas-1-1-title 43-collaborative-workspace-saas-1-1-desc">
        <title id="43-collaborative-workspace-saas-1-1-title">Link-Sharing Capabilities vs. The &#x27;Accidental Editor&#x27; V</title>
        <desc id="43-collaborative-workspace-saas-1-1-desc">State Machine diagram for 1. Link-Sharing Capabilities vs. The &quot;Accidental Editor&quot; V illustrating relationships across [start], ViewerSeat, ProvisionalEditor, BillableEditor.</desc>
        <defs>
          <pattern id="43-collaborative-workspace-saas-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-collaborative-workspace-saas-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-collaborative-workspace-saas-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 496,64 V 76 Q 496,84 504,84 H 527 Q 535,84 535,92 V 160" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-collaborative-workspace-saas-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 504,224 V 236 Q 504,244 512,244 H 513 Q 521,244 521,252 V 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 496,368 V 380 Q 496,388 504,388 H 519 Q 527,388 527,396 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 471,304 V 268 Q 471,260 463,260 H 404 Q 396,260 396,252 V 108 Q 396,100 404,100 H 457 Q 465,100 465,108 V 160" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 481,448 V 412 Q 481,404 473,404 H 388 Q 380,404 380,396 V 124 Q 380,116 388,116 H 390 a 6,6 0 0,1 12,0 H 459 a 6,6 0 0,1 12,0 H 492 Q 500,116 500,124 V 160" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 496,64 V 76 Q 496,84 504,84 H 527 Q 535,84 535,92 V 160"/>
        <rect class="dd-mask" x="543" y="116" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="593" y="125" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">USER OPENS &quot;ANY…</text>
        <rect class="dd-mask" x="529" y="268" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="579" y="277" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">USER CLICKS &quot;ED…</text>
        <rect class="dd-mask" x="535" y="412" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="583" y="421" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ADMIN APPROVES…</text>
        <rect class="dd-mask" x="288" y="174" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="338" y="183" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ADMIN CLICKS &quot;D…</text>
        <rect class="dd-mask" x="388" y="254" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="438" y="263" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ADMIN DEPROVISI…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="496" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ViewerSeat">
          <rect class="dd-mask" x="424" y="160" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="424" y="160" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="432" y="166" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="450" y="175" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="203" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ViewerSeat</text>
          <text class="dd-wm-accent" x="568" y="218" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: ProvisionalEditor">
          <rect class="dd-mask" x="416" y="304" width="160" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="304" width="160" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="424" y="310" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="442" y="319" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="496" y="347" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ProvisionalEditor</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: BillableEditor">
          <rect class="dd-mask" x="424" y="448" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="448" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="454" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BillableEditor</text>
        </g>
        <line class="dd-rule" x1="40" y1="544" x2="920" y2="544" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="560" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="572" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="572" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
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

1. **View-First Lazy Upgrade**: Opening a document via an edit-capable link **never** mutates the user's billing role. Only when the user performs an actual write mutation (or clicks `"Edit Document"`) does a seat transition trigger.
2. **Provisional Grace Window & Seat Governance**: Users who edit upgrade to a **Provisional Editor** state. Admins receive a weekly digest and a 7-day pre-invoice review window to downgrade accidental editors back to `$0 Viewer` with zero charge, or enforce **Hard Seat Caps / Admin Approval Required** before any paid seat is added.

---

### 2. CRDT Tombstone Compaction & Safe Epoch Watermarking

Consider a 2-page weekly engineering status doc (`4 KB` of visible text). Every Monday for two years, 15 engineers delete last week's bullets and type this week's updates. In a sequence CRDT, deleting a character only flips `deleted = true` (creating a **tombstone**) so offline peers can still resolve relative insertion origins. After 100 weeks, that `4 KB` doc contains **1.8 million tombstones**, weighing `35 MB` and freezing the browser tab for `4.2 seconds` on load.

**How to Compact Tombstones Without Corrupting Offline Peers:**
1. **Track a Document Compaction Epoch**: Every compacted base snapshot increments a monotonic `compaction_epoch` (`epoch = 12 -> 13`).
2. **Garbage-Collect Cold Tombstones During Idle Windows**: When a document has zero active connections for $>24$ hours and its tombstone-to-live ratio exceeds `10:1`, strip tombstones older than a **Safe Retention Window** (`14 days`) into fresh `epoch = 13` while archiving `epoch = 12` to cold storage for Version History playback.
3. **Fork Stale-Epoch Offline Clients Safely**: If a laptop offline for 21 days reconnects with unmerged edits against `epoch = 12` (`client.epoch < doc.min_supported_epoch`), reject the binary CRDT merge (which would corrupt the compacted tree), save the offline delta as a **Forked Recovery Sub-Page** (`"Recovered Offline Edits — Oct 12"`), and reload the live `epoch = 13` document cleanly.

---

## Quick Reference

| Architectural Challenge | Production Solution |
| :--- | :--- |
| **Ordering sibling blocks/nodes** | **Lexicographical Fractional Indexing** (`"a0"`, `"a0V"`, `"a1"`) with deterministic client jitter suffixes; $O(1)$ single-row updates |
| **Multiplayer cursors & presence** | Separate **Ephemeral Awareness Channel** (15–20 Hz throttled emit + client-side 60fps cubic interpolation); cap at 50 active broadcasters, put 51+ into **Spectator Mode** |
| **Undo / Redo in multiplayer** | **Local-Origin Undo Manager** (`origin == local_client_id`) so `Ctrl+Z` never undoes a teammate's concurrent edits |
| **Inline comment anchoring** | Anchor start/end pointers to immutable **CRDT Item IDs `(client_id, clock)`** (Relative Positions), plus store a `quoted_text_snapshot` fallback for deleted text |
| **Hierarchical permissions** | Zanzibar-style **ReBAC** traversal with explicit `break_inheritance` flag; redact unauthorized parent titles in breadcrumbs (`Private Page / Child`) |
| **Preventing viral "Accidental Editor" bill shock** | **View-First Entry** on edit links + **Provisional Editor Grace Window** (7–14 days for Admin to downgrade before invoice charges) + Hard Seat Caps |
| **CRDT tombstone bloat** | Dual-layer WAL + S3 Snapshot storage; run **Epoch-Watermarked Tombstone Compaction** during idle windows and fork stale offline clients into a recovery sub-page |
