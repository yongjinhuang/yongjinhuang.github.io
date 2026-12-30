# Push vs Pull: Event Buses, Streams & the Physics of Backpressure

> [!IMPORTANT] Mental Model Thesis
> Every data pipeline obeys an unforgiving conservation law: when an upstream producer emits faster than a downstream consumer drains, the surplus **must** accumulate in RAM, drop on the floor, or propagate a throttle signal upstream. Event buses, RxJS Observables, AsyncIterators, and Unix pipes **boil down to** one architectural question: **who owns the clock—the producer (Push) or the consumer (Pull)?**

---

## 1. The Four Quadrants of Data Delivery

Engineers often treat `Promise`, `Generator`, `EventEmitter`, and `ReadableStream` as unrelated inventions. **Peel back** their surface syntax and they form a symmetric $2 \times 2$ matrix across two orthogonal axes: **Cardinality** (one item vs many) and **Control Inversion** (caller pulls vs producer pushes).

```html preview title="The Four Quadrants of Data Delivery"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Four Quadrants of Data Delivery</title>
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
    <p class="eyebrow">UML Class · Mental Model</p>
    <h1>The Four Quadrants of Data Delivery</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-pubsub-observables-streams-and-ba-0-title 04-pubsub-observables-streams-and-ba-0-desc">
        <title id="04-pubsub-observables-streams-and-ba-0-title">The Four Quadrants of Data Delivery</title>
        <desc id="04-pubsub-observables-streams-and-ba-0-desc">UML Class diagram for 1. The Four Quadrants of Data Delivery illustrating relationships across SyncSingle_Value, SyncMulti_Iterable, AsyncSingle_Promise, AsyncMulti_Stream.</desc>
        <defs>
          <pattern id="04-pubsub-observables-streams-and-ba-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-pubsub-observables-streams-and-ba-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-pubsub-observables-streams-and-ba-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-pubsub-observables-streams-and-ba-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-pubsub-observables-streams-and-ba-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
          <marker id="04-pubsub-observables-streams-and-ba-0-uml-tri" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-hollow-tri" points="0 0, 14 5, 0 10" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
          </marker>
          <marker id="04-pubsub-observables-streams-and-ba-0-uml-dia" markerWidth="14" markerHeight="10" refX="13" refY="5" orient="auto" markerUnits="userSpaceOnUse">
            <polygon class="dd-filled-dia" points="0 5, 7 0, 14 5, 7 10" fill="#2d3142"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-pubsub-observables-streams-and-ba-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 240,170 H 252 Q 260,170 260,162 V 116 Q 260,108 268,108 H 336" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#04-pubsub-observables-streams-and-ba-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 240,206 H 268 Q 276,206 276,214 V 256 Q 276,264 284,264 H 332" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#04-pubsub-observables-streams-and-ba-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 540,112 H 556 Q 564,112 564,120 V 166 Q 564,174 572,174 H 636" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#04-pubsub-observables-streams-and-ba-0-arrow-open)"/>
        <path class="dd-line-muted" d="M 544,268 H 572 Q 580,268 580,260 V 218 Q 580,210 588,210 H 636" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#04-pubsub-observables-streams-and-ba-0-arrow-open)"/>
        <rect class="dd-mask" x="48" y="128" width="192" height="120" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="48" y="128" width="192" height="120" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="48" y1="172" x2="240" y2="172" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="144" y="143" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«Sync Single - Pull»</text>
        <text class="dd-txt-ink" x="144" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SyncSingle_Value</text>
        <text class="dd-txt-ink" x="60" y="188" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Caller demands 1 value now</text>
        <text class="dd-txt-ink" x="60" y="206" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Thread blocks until return</text>
        <line class="dd-rule" x1="48" y1="216" x2="240" y2="216" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="60" y="232" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+read() T</text>
        <rect class="dd-mask" x="336" y="48" width="204" height="120" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="336" y="48" width="204" height="120" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="336" y1="92" x2="540" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="438" y="63" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«Sync Multi - Pull»</text>
        <text class="dd-txt-ink" x="438" y="81" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SyncMulti_Iterable</text>
        <text class="dd-txt-ink" x="348" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Consumer paces every step</text>
        <line class="dd-rule" x1="336" y1="118" x2="540" y2="118" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="348" y="134" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Symbol_iterator() Iterator&lt;T&gt;</text>
        <text class="dd-txt-ink" x="348" y="152" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+next() IteratorResult&lt;T&gt;</text>
        <rect class="dd-mask" x="332" y="204" width="212" height="120" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="332" y="204" width="212" height="120" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="332" y1="248" x2="544" y2="248" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="438" y="219" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«Async Single - Push»</text>
        <text class="dd-txt-ink" x="438" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AsyncSingle_Promise</text>
        <text class="dd-txt-ink" x="344" y="264" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Producer resolves 1 value later</text>
        <text class="dd-txt-ink" x="344" y="282" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">One-shot state transition</text>
        <line class="dd-rule" x1="332" y1="292" x2="544" y2="292" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="344" y="308" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+then(onFulfilled, onRejected)</text>
        <rect class="dd-mask" x="636" y="128" width="228" height="120" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="636" y="128" width="228" height="120" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="636" y1="172" x2="864" y2="172" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="750" y="143" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">«Async Multi - Hybrid»</text>
        <text class="dd-txt-ink" x="750" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AsyncMulti_Stream</text>
        <text class="dd-txt-ink" x="648" y="188" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Needs backpressure or bounded drop</text>
        <line class="dd-rule" x1="636" y1="198" x2="864" y2="198" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="648" y="214" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+Observable_subscribe(v) Pure_Push</text>
        <text class="dd-txt-ink" x="648" y="232" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">+AsyncIterable_next() Pull_Promise</text>
        <line class="dd-rule" x1="40" y1="388" x2="920" y2="388" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="404" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="414" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="422" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal classifier</text>
        <rect class="dd-box-backend" x="196" y="414" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="422" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Class / interface</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

Pure **Push** (`EventEmitter`, raw WebSocket callbacks) hands **inversion of control** to the producer and offers zero native way for a slow database or LLM sink to say *"wait."* Hybrid **Pull-Credit** (`AsyncIterable`, Web `ReadableStream`, TCP `rwnd`) restores equilibrium by forcing the producer to pause once its credit window empties.

<tabs>
<tab title="Surface Syntax Illusion (Unbounded EventEmitter)">

```ts
// Trap: .emit('row') is synchronous fire-and-forget!
// It ignores the returned Promise and spawns 100,000 concurrent DB writes -> OOM.
bus.on('row', async (row) => {
  await slowPostgresInsert(row); // 15 rows/sec capacity
});
socket.on('data', (chunk) => parseRows(chunk).forEach((r) => bus.emit('row', r))); // 60 rows/sec!
```

</tab>
<tab title="Underlying Invariant Reality (Pull-Credit Stream)">

```ts
// Reality: `for await` pulls the next chunk ONLY after Postgres settles.
// Socket read buffer fills -> TCP window shrinks -> upstream sender slows down!
for await (const row of readableRowStream) {
  await slowPostgresInsert(row); // Consumer clock governs producer rate!
}
```

</tab>
</tabs>

---

## 2. Live 60fps Physics Pipe: Producer (60/s) $\to$ Buffer $\to$ Consumer (15/s)

Watch what happens **under the hood** when a **60 items/sec** producer feeds a **15 items/sec** DB/LLM consumer. Switch across the three canonical regimes—or fire a **2× Traffic Surge**—to observe heap detonation, bounded load shedding, and smooth pull-credit valve throttling in real time.

```html preview title="60fps Producer-Buffer-Consumer Backpressure Pipe Simulator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root {
    --bg: #f8fafc;
    --panel: #ffffff;
    --panel-alt: #f1f5f9;
    --ink: #0f172a;
    --muted: #475569;
    --border: #cbd5e1;
    --cyan: #0284c7;
    --emerald: #059669;
    --amber: #d97706;
    --rose: #e11d48;
    --violet: #7c3aed;
    --pipe-bg: #e2e8f0;
    --pipe-stroke: #94a3b8;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120;
      --panel: #111827;
      --panel-alt: #1e293b;
      --ink: #f1f5f9;
      --muted: #94a3b8;
      --border: #334155;
      --cyan: #38bdf8;
      --emerald: #34d399;
      --amber: #fbbf24;
      --rose: #fb7185;
      --violet: #a78bfa;
      --pipe-bg: #0f172a;
      --pipe-stroke: #475569;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120;
    --panel: #111827;
    --panel-alt: #1e293b;
    --ink: #f1f5f9;
    --muted: #94a3b8;
    --border: #334155;
    --cyan: #38bdf8;
    --emerald: #34d399;
    --amber: #fbbf24;
    --rose: #fb7185;
    --violet: #a78bfa;
    --pipe-bg: #0f172a;
    --pipe-stroke: #475569;
  }

  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 8px;
    background: transparent;
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
    font-size: 12.5px;
  }

  .card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 12px;
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.06);
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
  }
  .modes, .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .btn {
    border: 1px solid var(--border);
    background: var(--panel-alt);
    color: var(--muted);
    padding: 5px 10px;
    border-radius: 8px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .btn:hover {
    color: var(--ink);
    border-color: var(--cyan);
  }
  .btn.active-oom {
    background: rgba(225, 29, 72, 0.14);
    color: var(--rose);
    border-color: var(--rose);
  }
  .btn.active-drop {
    background: rgba(217, 119, 6, 0.15);
    color: var(--amber);
    border-color: var(--amber);
  }
  .btn.active-pull {
    background: rgba(5, 150, 105, 0.15);
    color: var(--emerald);
    border-color: var(--emerald);
  }
  .btn.surge {
    border-color: var(--violet);
    color: var(--violet);
    background: rgba(124, 58, 237, 0.12);
  }

  .hud {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 6px;
    margin-bottom: 10px;
  }
  @media (max-width: 640px) {
    .hud { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  .metric {
    background: var(--panel-alt);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 5px 8px;
  }
  .m-label {
    font-size: 9.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
  }
  .m-val {
    font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
    font-size: 12.5px;
    font-weight: 700;
    margin-top: 1px;
    color: var(--ink);
    white-space: nowrap;
  }

  .canvas-wrap {
    position: relative;
    border: 1px solid var(--border);
    border-radius: 10px;
    overflow: hidden;
    background: var(--pipe-bg);
  }
  canvas {
    display: block;
    width: 100%;
    height: 256px;
  }

  .oom-banner {
    position: absolute;
    inset: 0;
    background: rgba(15, 23, 42, 0.78);
    backdrop-filter: blur(3px);
    display: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    text-align: center;
    padding: 16px;
  }
  .oom-banner.show { display: flex; }
  .oom-title {
    color: #fb7185;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-weight: 800;
    font-size: 14px;
    letter-spacing: 0.03em;
  }
  .oom-sub {
    color: #e2e8f0;
    font-size: 12px;
    max-width: 440px;
  }
  .oom-reboot {
    background: #e11d48;
    color: #ffffff;
    border: none;
    border-radius: 8px;
    padding: 6px 14px;
    font-weight: 700;
    font-size: 12px;
    cursor: pointer;
  }

  .status-bar {
    margin-top: 9px;
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--panel-alt);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 11.5px;
  }
  .status-pill {
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-weight: 700;
    font-size: 10.5px;
    padding: 2px 7px;
    border-radius: 99px;
    white-space: nowrap;
  }
</style>
</head>
<body>
<div class="card">
  <div class="controls">
    <div class="modes" id="modeBtns">
      <button type="button" class="btn" data-mode="oom">1. Unbounded Push (OOM!)</button>
      <button type="button" class="btn" data-mode="drop">2. Bounded Drop / Sample</button>
      <button type="button" class="btn active-pull" data-mode="pull">3. Pull-Credit Backpressure</button>
    </div>
    <div class="actions">
      <button type="button" class="btn surge" id="surgeBtn">Surge 2x Burst</button>
      <button type="button" class="btn" id="pauseBtn">Pause</button>
      <button type="button" class="btn" id="resetBtn">Reset</button>
    </div>
  </div>

  <div class="hud">
    <div class="metric">
      <div class="m-label">Producer Emit</div>
      <div class="m-val" id="mProd">60 / sec</div>
    </div>
    <div class="metric">
      <div class="m-label">RAM Buffer</div>
      <div class="m-val" id="mBuf">0 / &infin;</div>
    </div>
    <div class="metric">
      <div class="m-label">Consumer Drain</div>
      <div class="m-val" id="mCons">15 / sec</div>
    </div>
    <div class="metric">
      <div class="m-label">Dropped / Shed</div>
      <div class="m-val" id="mDrop">0 / sec</div>
    </div>
    <div class="metric">
      <div class="m-label">Queue Wait (W=L/&mu;)</div>
      <div class="m-val" id="mLat">0.00 s</div>
    </div>
  </div>

  <div class="canvas-wrap">
    <canvas id="pipeCanvas"></canvas>
    <div class="oom-banner" id="oomBanner">
      <div class="oom-title">FATAL ERROR: V8 Heap Exhausted (OOMKilled)</div>
      <div class="oom-sub">Producer pushed 60 items/sec into an async listener draining 15 items/sec. Unbounded in-flight Promises filled 100% of RAM.</div>
      <button type="button" class="oom-reboot" id="rebootBtn">Reboot Process</button>
    </div>
  </div>

  <div class="status-bar">
    <span id="statusText"><strong>Pull-Credit Backpressure:</strong> Consumer grants 1 credit per drain; upstream valve throttles Producer smoothly to 15/s.</span>
    <span class="status-pill" id="statusPill">FLOW-CONTROLLED</span>
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById('pipeCanvas');
  var ctx = canvas.getContext('2d');

  var mode = 'pull'; // 'oom' | 'drop' | 'pull'
  var paused = false;
  var crashed = false;
  var surgeUntil = 0;

  var OOM_LIMIT = 300;
  var BOUNDED_CAP = 24;
  var CONSUMER_RATE = 15;
  var BASE_PRODUCER_RATE = 60;

  var queueCount = 0;
  var emitAccum = 0;
  var consAccum = 0;
  var dropWindowCount = 0;
  var emittedWindowCount = 0;
  var rateTimer = 0;
  var measuredEmitRate = 60;
  var measuredDropRate = 0;
  var valveAperture = 1.0;

  var inPipePackets = [];
  var outPipePackets = [];
  var droppedPackets = [];
  var creditTokens = [];

  var palette = {};
  function syncPalette() {
    var s = getComputedStyle(document.documentElement);
    palette = {
      panel: s.getPropertyValue('--panel').trim() || '#111827',
      panelAlt: s.getPropertyValue('--panel-alt').trim() || '#1e293b',
      ink: s.getPropertyValue('--ink').trim() || '#f1f5f9',
      muted: s.getPropertyValue('--muted').trim() || '#94a3b8',
      border: s.getPropertyValue('--border').trim() || '#334155',
      cyan: s.getPropertyValue('--cyan').trim() || '#38bdf8',
      emerald: s.getPropertyValue('--emerald').trim() || '#34d399',
      amber: s.getPropertyValue('--amber').trim() || '#fbbf24',
      rose: s.getPropertyValue('--rose').trim() || '#fb7185',
      violet: s.getPropertyValue('--violet').trim() || '#a78bfa',
      pipeBg: s.getPropertyValue('--pipe-bg').trim() || '#0f172a',
      pipeStroke: s.getPropertyValue('--pipe-stroke').trim() || '#475569'
    };
  }

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(320, Math.floor(rect.width * dpr));
    canvas.height = Math.floor(256 * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resetState() {
    queueCount = mode === 'pull' ? 12 : 4;
    emitAccum = 0;
    consAccum = 0;
    dropWindowCount = 0;
    emittedWindowCount = 0;
    rateTimer = 0;
    measuredEmitRate = mode === 'pull' ? 15 : 60;
    measuredDropRate = 0;
    valveAperture = mode === 'pull' ? 0.26 : 1.0;
    crashed = false;
    inPipePackets = [];
    outPipePackets = [];
    droppedPackets = [];
    creditTokens = [];
    document.getElementById('oomBanner').classList.remove('show');
    updateCopy();
  }

  function updateCopy() {
    var st = document.getElementById('statusText');
    var pill = document.getElementById('statusPill');
    if (mode === 'oom') {
      st.innerHTML = '<strong>Unbounded Push (EventEmitter):</strong> Producer fires 60/s blindly; +45 surplus items/s bloat V8 heap until OOM.';
      pill.textContent = crashed ? 'OOM CRASHED' : 'UNBOUNDED GROWTH';
      pill.style.background = 'rgba(225,29,72,0.16)';
      pill.style.color = palette.rose;
    } else if (mode === 'drop') {
      st.innerHTML = '<strong>Bounded Drop / Sample:</strong> Ring buffer caps RAM at 24 slots; surplus 45/s shed cleanly over the spillway.';
      pill.textContent = 'LOAD SHEDDING';
      pill.style.background = 'rgba(217,119,6,0.16)';
      pill.style.color = palette.amber;
    } else {
      st.innerHTML = '<strong>Pull-Credit Backpressure:</strong> Consumer grants 1 credit per drain; upstream valve throttles Producer smoothly to 15/s.';
      pill.textContent = 'FLOW-CONTROLLED';
      pill.style.background = 'rgba(5,150,105,0.16)';
      pill.style.color = palette.emerald;
    }
  }

  function stepPhysics(dt, now) {
    if (paused || crashed) return;

    var targetProd = now < surgeUntil ? BASE_PRODUCER_RATE * 2 : BASE_PRODUCER_RATE;

    if (mode === 'pull') {
      var freeCredits = Math.max(0, BOUNDED_CAP - queueCount - inPipePackets.length);
      var desiredAperture = freeCredits > 4 ? Math.min(1, freeCredits / BOUNDED_CAP + 0.15) : (CONSUMER_RATE / targetProd);
      valveAperture += (desiredAperture - valveAperture) * Math.min(1, dt * 8);
      var allowedRate = freeCredits <= 0 ? 0 : Math.min(targetProd, CONSUMER_RATE + freeCredits * 2.5);
      emitAccum += allowedRate * dt;
    } else {
      valveAperture += (1.0 - valveAperture) * Math.min(1, dt * 10);
      emitAccum += targetProd * dt;
    }

    while (emitAccum >= 1) {
      emitAccum -= 1;
      if (mode === 'pull' && (queueCount + inPipePackets.length) >= BOUNDED_CAP) {
        break;
      }
      emittedWindowCount += 1;
      if (inPipePackets.length < 34) {
        inPipePackets.push({ p: 0, yOff: (Math.random() - 0.5) * 14, surge: now < surgeUntil });
      } else {
        arriveAtBuffer();
      }
    }

    for (var i = inPipePackets.length - 1; i >= 0; i--) {
      inPipePackets[i].p += dt * 3.1;
      if (inPipePackets[i].p >= 1) {
        inPipePackets.splice(i, 1);
        arriveAtBuffer();
      }
    }

    if (queueCount > 0 && !crashed) {
      consAccum += CONSUMER_RATE * dt;
      while (consAccum >= 1 && queueCount > 0) {
        consAccum -= 1;
        queueCount -= 1;
        outPipePackets.push({ p: 0 });
        if (mode === 'pull' && creditTokens.length < 18) {
          creditTokens.push({ p: 0 });
        }
      }
    }

    for (var j = outPipePackets.length - 1; j >= 0; j--) {
      outPipePackets[j].p += dt * 2.5;
      if (outPipePackets[j].p >= 1) outPipePackets.splice(j, 1);
    }

    for (var k = droppedPackets.length - 1; k >= 0; k--) {
      var dp = droppedPackets[k];
      dp.x += dp.vx * dt;
      dp.y += dp.vy * dt;
      dp.vy += 210 * dt;
      dp.alpha -= dt * 1.25;
      if (dp.alpha <= 0) droppedPackets.splice(k, 1);
    }

    for (var c = creditTokens.length - 1; c >= 0; c--) {
      creditTokens[c].p += dt * 1.9;
      if (creditTokens[c].p >= 1) creditTokens.splice(c, 1);
    }

    rateTimer += dt;
    if (rateTimer >= 0.35) {
      measuredEmitRate = Math.round(emittedWindowCount / rateTimer);
      measuredDropRate = Math.round(dropWindowCount / rateTimer);
      emittedWindowCount = 0;
      dropWindowCount = 0;
      rateTimer = 0;
      updateHud(now);
    }
  }

  function arriveAtBuffer() {
    if (mode === 'oom') {
      queueCount += 1;
      if (queueCount >= OOM_LIMIT) {
        queueCount = OOM_LIMIT;
        crashed = true;
        document.getElementById('oomBanner').classList.add('show');
        updateCopy();
        updateHud(performance.now());
      }
    } else if (mode === 'drop') {
      if (queueCount >= BOUNDED_CAP) {
        dropWindowCount += 1;
        if (droppedPackets.length < 40) {
          droppedPackets.push({
            x: 0,
            y: 0,
            vx: (Math.random() - 0.5) * 55,
            vy: 35 + Math.random() * 45,
            alpha: 1
          });
        }
      } else {
        queueCount += 1;
      }
    } else {
      queueCount = Math.min(BOUNDED_CAP, queueCount + 1);
    }
  }

  function updateHud(now) {
    var surging = now < surgeUntil;
    document.getElementById('mProd').textContent = (crashed ? 0 : measuredEmitRate) + ' / sec' + (surging ? ' !' : '');
    if (mode === 'oom') {
      var mb = Math.round((queueCount / OOM_LIMIT) * 2048);
      document.getElementById('mBuf').textContent = mb + ' / 2048 MB';
    } else {
      document.getElementById('mBuf').textContent = queueCount + ' / ' + BOUNDED_CAP + ' slots';
    }
    document.getElementById('mCons').textContent = (crashed ? 0 : CONSUMER_RATE) + ' / sec';
    document.getElementById('mDrop').textContent = (mode === 'drop' ? measuredDropRate : 0) + ' / sec';
    var waitSec = crashed ? 99.9 : (queueCount / CONSUMER_RATE);
    document.getElementById('mLat').textContent = waitSec.toFixed(2) + ' s';
  }

  function drawScene(now) {
    var w = canvas.getBoundingClientRect().width;
    var h = 256;
    ctx.clearRect(0, 0, w, h);

    var prodX = 22;
    var prodW = Math.min(118, w * 0.18);
    var consW = Math.min(124, w * 0.19);
    var consX = w - consW - 22;
    var bufW = Math.min(156, w * 0.24);
    var bufX = (w - bufW) / 2;
    var pipeY = 128;

    // 1. Pull-credit feedback line on top (Mode 3)
    if (mode === 'pull') {
      ctx.save();
      ctx.strokeStyle = palette.emerald;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(consX + 20, 68);
      ctx.lineTo(consX + 20, 34);
      ctx.lineTo(prodX + prodW - 10, 34);
      ctx.lineTo(prodX + prodW - 10, 88);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = palette.emerald;
      ctx.font = '700 10.5px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('<- PULL DEMAND CREDITS (highWaterMark = 24)', w / 2, 24);

      for (var i = 0; i < creditTokens.length; i++) {
        var t = creditTokens[i].p;
        var tx = (consX + 20) + ((prodX + prodW - 10) - (consX + 20)) * t;
        ctx.beginPath();
        ctx.arc(tx, 34, 5, 0, Math.PI * 2);
        ctx.fillStyle = palette.emerald;
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Pipes connecting Producer -> Buffer -> Consumer
    var pipeH = 32;
    ctx.fillStyle = palette.panel;
    ctx.strokeStyle = palette.pipeStroke;
    ctx.lineWidth = 1.6;

    // Left pipe
    ctx.fillRect(prodX + prodW, pipeY - pipeH / 2, bufX - (prodX + prodW), pipeH);
    ctx.strokeRect(prodX + prodW, pipeY - pipeH / 2, bufX - (prodX + prodW), pipeH);

    // Right pipe
    ctx.fillRect(bufX + bufW, pipeY - pipeH / 2, consX - (bufX + bufW), pipeH);
    ctx.strokeRect(bufX + bufW, pipeY - pipeH / 2, consX - (bufX + bufW), pipeH);

    // 3. Throttle Gate Valve at Producer Nozzle
    var gateX = prodX + prodW + 6;
    var closedFrac = 1 - Math.max(0.14, Math.min(1, valveAperture));
    var gateDrop = closedFrac * (pipeH - 6);
    ctx.fillStyle = mode === 'pull' ? palette.emerald : palette.muted;
    ctx.fillRect(gateX, pipeY - pipeH / 2, 7, gateDrop);
    if (mode === 'pull') {
      ctx.font = '700 9.5px ui-monospace, monospace';
      ctx.fillStyle = palette.emerald;
      ctx.textAlign = 'left';
      ctx.fillText('Valve ' + Math.round(valveAperture * 100) + '%', gateX - 4, pipeY - pipeH / 2 - 6);
    }

    // 4. In-flight packets (Producer -> Buffer)
    var pStart = gateX + 10;
    var pEnd = bufX - 6;
    for (var pIdx = 0; pIdx < inPipePackets.length; pIdx++) {
      var pkt = inPipePackets[pIdx];
      var px = pStart + (pEnd - pStart) * pkt.p;
      var py = pipeY + pkt.yOff * 0.55;
      ctx.beginPath();
      ctx.arc(px, py, 4.3, 0, Math.PI * 2);
      ctx.fillStyle = pkt.surge ? palette.violet : palette.cyan;
      ctx.fill();
    }

    // Out-flight packets (Buffer -> Consumer)
    var oStart = bufX + bufW + 6;
    var oEnd = consX - 6;
    for (var oIdx = 0; oIdx < outPipePackets.length; oIdx++) {
      var op = outPipePackets[oIdx];
      var ox = oStart + (oEnd - oStart) * op.p;
      ctx.beginPath();
      ctx.arc(ox, pipeY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = palette.emerald;
      ctx.fill();
    }

    // 5. Producer Box
    roundBox(prodX, 78, prodW, 100, 10, palette.panelAlt, palette.cyan);
    ctx.fillStyle = palette.ink;
    ctx.font = '700 11.5px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Fast Producer', prodX + prodW / 2, 104);
    ctx.fillStyle = palette.cyan;
    ctx.font = '700 12px ui-monospace, monospace';
    var targetLabel = (now < surgeUntil ? '120/s SURGE' : '60 items/s');
    ctx.fillText(mode === 'pull' ? (measuredEmitRate + ' items/s') : targetLabel, prodX + prodW / 2, 126);
    ctx.fillStyle = palette.muted;
    ctx.font = '500 10px -apple-system, sans-serif';
    ctx.fillText(mode === 'pull' ? 'Paced by credits' : 'Socket / Event Loop', prodX + prodW / 2, 148);

    // 6. Center RAM Buffer Tank
    var shakeX = 0;
    var fillRatio = mode === 'oom' ? (queueCount / OOM_LIMIT) : (queueCount / BOUNDED_CAP);
    fillRatio = Math.max(0, Math.min(1, fillRatio));
    if (mode === 'oom' && fillRatio > 0.7 && !crashed) {
      shakeX = Math.sin(now * 0.055) * 2.5;
    }

    var tankY = 58;
    var tankH = 136;
    var tankColor = palette.emerald;
    if (mode === 'oom') {
      tankColor = fillRatio > 0.75 ? palette.rose : (fillRatio > 0.4 ? palette.amber : palette.cyan);
    } else if (mode === 'drop') {
      tankColor = fillRatio >= 0.95 ? palette.amber : palette.cyan;
    }

    roundBox(bufX + shakeX, tankY, bufW, tankH, 10, palette.panelAlt, tankColor);

    // Liquid fill inside buffer tank
    var innerPad = 6;
    var maxBarH = tankH - 38;
    var curBarH = Math.round(maxBarH * fillRatio);
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = tankColor;
    ctx.fillRect(bufX + shakeX + innerPad, tankY + tankH - innerPad - curBarH, bufW - innerPad * 2, curBarH);
    ctx.restore();

    // Draw discrete slot grid dots inside buffer
    var displayDots = mode === 'oom' ? Math.min(48, Math.ceil(fillRatio * 48)) : queueCount;
    var cols = 8;
    var cellW = (bufW - 24) / cols;
    for (var d = 0; d < displayDots; d++) {
      var r = Math.floor(d / cols);
      var cIdx = d % cols;
      var dx = bufX + shakeX + 12 + cIdx * cellW + cellW / 2;
      var dy = tankY + tankH - 14 - r * 13;
      if (dy > tankY + 28) {
        ctx.beginPath();
        ctx.arc(dx, dy, 3.3, 0, Math.PI * 2);
        ctx.fillStyle = tankColor;
        ctx.fill();
      }
    }

    ctx.fillStyle = palette.ink;
    ctx.font = '700 11px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mode === 'oom' ? 'Unbounded Heap' : 'Bounded Ring (24)', bufX + shakeX + bufW / 2, tankY + 18);

    // Spillway chute & falling droplets in Mode 2
    if (mode === 'drop') {
      ctx.fillStyle = palette.amber;
      ctx.font = '700 10px -apple-system, sans-serif';
      ctx.fillText('Spillway Shedding (45/s)', bufX + bufW / 2, tankY + tankH + 46);
      for (var dr = 0; dr < droppedPackets.length; dr++) {
        var drop = droppedPackets[dr];
        ctx.save();
        ctx.globalAlpha = Math.max(0, drop.alpha);
        ctx.beginPath();
        ctx.arc(bufX + bufW / 2 + drop.x, tankY + tankH + 4 + drop.y * 0.45, 4, 0, Math.PI * 2);
        ctx.fillStyle = palette.amber;
        ctx.fill();
        ctx.restore();
      }
    }

    // 7. Slow Consumer Box
    roundBox(consX, 78, consW, 100, 10, palette.panelAlt, palette.emerald);
    ctx.fillStyle = palette.ink;
    ctx.font = '700 11.5px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Slow Consumer', consX + consW / 2, 104);
    ctx.fillStyle = palette.emerald;
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('15 items/s', consX + consW / 2, 126);
    ctx.fillStyle = palette.muted;
    ctx.font = '500 10px -apple-system, sans-serif';
    ctx.fillText('Postgres / LLM Sink', consX + consW / 2, 146);

    // Spinning worker indicator inside consumer
    if (!crashed && !paused && queueCount > 0) {
      var ang = (now * 0.006) % (Math.PI * 2);
      ctx.beginPath();
      ctx.arc(consX + consW / 2, 163, 6, ang, ang + Math.PI * 1.35);
      ctx.strokeStyle = palette.emerald;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function roundBox(x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  var lastTs = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    stepPhysics(dt, now);
    drawScene(now);
    requestAnimationFrame(loop);
  }

  document.getElementById('modeBtns').addEventListener('click', function(e) {
    var btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    mode = btn.dataset.mode;
    document.querySelectorAll('#modeBtns .btn').forEach(function(b) {
      b.className = 'btn';
    });
    btn.classList.add(mode === 'oom' ? 'active-oom' : (mode === 'drop' ? 'active-drop' : 'active-pull'));
    resetState();
    updateHud(performance.now());
  });

  document.getElementById('surgeBtn').addEventListener('click', function() {
    surgeUntil = performance.now() + 2600;
  });

  document.getElementById('pauseBtn').addEventListener('click', function() {
    paused = !paused;
    this.textContent = paused ? 'Resume' : 'Pause';
  });

  document.getElementById('resetBtn').addEventListener('click', resetState);
  document.getElementById('rebootBtn').addEventListener('click', resetState);

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'docs-host-theme') {
      syncPalette();
    }
  });

  syncPalette();
  resizeCanvas();
  resetState();
  updateHud(performance.now());
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>
```

---

## 3. Choosing Your Overflow Physics Deliberately

You cannot **paper over** mismatched throughput with wishful thinking. Every streaming boundary must explicitly choose which **canonical** trade-off matches its business domain:

| Overflow Policy | Canonical Primitives | What Gives Under Load | Ideal Domain Workload |
| :--- | :--- | :--- | :--- |
| **1. Unbounded Buffer** | `EventEmitter`, naive `Promise.all`, unbounded channel | **RAM & Tail Latency** (detonates into OOM) | Almost never—only tiny, finite in-memory graphs |
| **2. Bounded Drop-Newest** | HTTP `429`, token-bucket gateway, bounded work queue | **Fresh Arrivals** (rejected fast at perimeter) | API admission control & protecting databases from a **thundering herd** |
| **3. Bounded Drop-Oldest** | `requestAnimationFrame`, RxJS `sampleTime`, WebRTC video | **Stale Frames** (overwritten in place) | **Ephemeral** UI state, live cursor telemetry, market ticker snapshots |
| **4. Pull-Credit Backpressure** | Unix pipe, TCP `rwnd`, Web `ReadableStream`, gRPC HTTP/2 | **Producer Clock** (upstream blocks/pauses) | Lossless ETL, ledger replication, file encryption, LLM token streaming |

---

## 4. Anatomy of a Metastable Queue Death Spiral

When an async service lacks **backpressure**, even a brief downstream hiccup triggers a **metastable** collapse that persists long after the root cause heals:

<steps>
<step title="Transient Downstream Slowdown">

A Postgres lock or LLM rate limit slows consumer service time from `15ms` to `90ms` for five seconds while ingress keeps pushing `60 req/s`.

</step>
<step title="Silent Heap Inflation & Little's Law Penalty">

By Little's Law ($W = L / \mu$), as queue depth $L$ swells to `450` items at drain rate $\mu = 15\text{/s}$, wait time hits **30 seconds**—exceeding every upstream caller's timeout while bloating GC pause times.

</step>
<step title="Timeout & Retry Thundering Herd">

Clients time out at `5s` and retry, doubling ingress to `120 req/s` while the server still burns CPU processing orphaned, already-abandoned payloads.

</step>
<step title="Out-of-Lockstep Collapse">

Even after Postgres recovers, the jammed queue keeps callers timing out in a self-sustaining loop until the container **grinds to a halt** or OOM-crashes.

</step>
</steps>

---

## 5. Field Rules: Keeping Data in Motion Deterministic

<cards cols="2">
<card title="Never Pair EventEmitter with Async I/O" icon="warning" badge="Anti-Pattern">

`.emit()` is synchronous **inversion of control**; it discards returned `Promise` handles and blinds the producer to downstream saturation. Use `AsyncIterable` or bounded worker pools instead.

</card>
<card title="Budget Queues in Milliseconds, Not Items" icon="clock" badge="Latency">

A 10,000-slot queue drained at 20 items/sec guarantees a **500-second** tail wait. Cap queue length to `target_timeout × drain_rate` and reject excess immediately.

</card>
<card title="Coalesce State, Stream Irreducible Facts" icon="sparkles" badge="Domain Fit">

Financial ledger entries require lossless pull-credit **determinism**; mouse coordinates and progress bars should overwrite a 1-slot latest-value register to **amortize** rendering work.

</card>
<card title="Contain the Blast Radius with AbortSignal" icon="shield" badge="Resilience">

When you cannot throttle the outside world (webhooks, mobile taps), shed load with `HTTP 429` at the edge and wire `AbortSignal` through every stage so timed-out work stops burning DB slots.

</card>
</cards>

> [!TIP] Full Circle Across the Four Library Skeletons
> Review the master taxonomy in [Learn Four Skeletons, X-Ray Four Thousand Libraries](./00-README.md), trace synchronous/async call-stack wrapping in [The Concentric Onion](./01-THE-ONION-MIDDLEWARE-AND-INTERCEPTOR-CONTINUATIONS.md), inspect lifecycle hook buses in [Microkernels & Tapable Hooks](./02-PLUGIN-MICROKERNELS-HOOKS-AND-INVERSION-OF-CONTROL.md), or revisit static tree projections in [Data as Code: Schemas, ASTs & Compilers Hiding in Plain Sight](./03-DECLARATIVE-SCHEMAS-ASTS-AND-COMPILERS-IN-DISGUISE.md).
