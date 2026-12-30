# There Are No Solutions, Only Pareto Frontiers

> [!IMPORTANT]
> **Mental Model Thesis**: Every architecture that promises zero latency, linearizable durability, and effortless simplicity is hiding an unpaid bill in a corner you have not load-tested yet. Mature systems engineering boils down to two distinct moves: **purge accidental waste** until you reach the Pareto frontier, then **deliberately trade coordinates** along an irreducible conservation law.

---

## 1. Conservation Laws Under the Hood

Junior debates ask which database, queue, or cache is "best." Staff engineers peel back vendor benchmarks to ask a sharper question: **what did this design deliberately sacrifice to look magical on its happy path?** Under the hood, distributed systems obey conservation laws as unforgiving as thermodynamics—the speed of light across fiber, SSD write-erase cycles, lock contention, and memory bandwidth refuse to negotiate with clever syntax.

Most production systems do not even sit on that physical boundary yet; they languish inside the **sloppy interior**, burning CPU on N+1 queries, chatty serialization, or unindexed scans. Fixing accidental waste gives you a genuine free lunch—both latency and correctness improve at once—until you hit the **Pareto frontier**, where every gain on one axis forces a measurable tax on another.

```html preview title="Optimization Inside the Interior vs. Trading Along the Frontier"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Optimization Inside the Interior vs. Trading Along the Frontier</title>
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
    svg { width: 100%; min-width: 1000px; display: block; }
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
    <p class="eyebrow">CONSERVATION LAWS · PARETO FRONTIER</p>
    <h1>Optimization Inside the Interior vs. Trading Along the Frontier</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1000 468" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="pareto-frontier-tradeoffs-title pareto-frontier-tradeoffs-desc">
        <title id="pareto-frontier-tradeoffs-title">Optimization Inside the Interior vs. Trading Along the Frontier</title>
        <desc id="pareto-frontier-tradeoffs-desc">Tradeoff curve between durability/freshness and write throughput/tail-latency speed, distinguishing waste removal from frontier coordinate tradeoffs.</desc>
        <defs>
          <pattern id="pareto-frontier-tradeoffs-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="pareto-frontier-tradeoffs-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="pareto-frontier-tradeoffs-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="pareto-frontier-tradeoffs-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="pareto-frontier-tradeoffs-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#pareto-frontier-tradeoffs-dots)" opacity="0.55"/>
        <path class="dd-zone" d="M 112 364 L 112 72 Q 368 76 520 168 Q 664 256 736 364 Z" fill="rgba(45,49,66,0.02)" stroke="none"/>
        <line class="dd-rule" x1="112" y1="144" x2="948" y2="144" stroke="rgba(45,49,66,0.10)" stroke-width="1" stroke-dasharray="3,4"/>
        <line class="dd-rule" x1="112" y1="216" x2="948" y2="216" stroke="rgba(45,49,66,0.10)" stroke-width="1" stroke-dasharray="3,4"/>
        <line class="dd-rule" x1="112" y1="288" x2="948" y2="288" stroke="rgba(45,49,66,0.10)" stroke-width="1" stroke-dasharray="3,4"/>
        <line class="dd-rule" x1="280" y1="48" x2="280" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="1" stroke-dasharray="3,4"/>
        <line class="dd-rule" x1="448" y1="48" x2="448" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="1" stroke-dasharray="3,4"/>
        <line class="dd-rule" x1="616" y1="48" x2="616" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="1" stroke-dasharray="3,4"/>
        <line class="dd-rule" x1="784" y1="48" x2="784" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="1" stroke-dasharray="3,4"/>
        <line class="dd-line-muted" x1="112" y1="364" x2="944" y2="364" stroke="#2d3142" stroke-width="1.4" marker-end="url(#pareto-frontier-tradeoffs-arrow)"/>
        <line class="dd-line-muted" x1="112" y1="364" x2="112" y2="44" stroke="#2d3142" stroke-width="1.4" marker-end="url(#pareto-frontier-tradeoffs-arrow)"/>
        <text class="dd-txt-ink" x="528" y="392" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" letter-spacing="0.16em" fill="#2d3142">WRITE THROUGHPUT &amp; TAIL LATENCY SPEED</text>
        <text class="dd-txt-ink" x="44" y="204" text-anchor="middle" transform="rotate(-90 44 204)" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" letter-spacing="0.16em" fill="#2d3142">DURABILITY &amp; FRESHNESS</text>
        <path class="dd-line-accent" d="M 136 72 Q 372 76 520 168 Q 664 256 732 356" fill="none" stroke="#bf4520" stroke-width="2.4" stroke-linecap="round"/>
        <text class="dd-txt-accent" x="436" y="100" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" letter-spacing="0.14em" fill="#bf4520">THE PARETO FRONTIER (PHYSICS BOUNDARY)</text>
        <path class="dd-line-link" d="M 248 280 L 248 160 Q 248 152 256 152 L 472 152" fill="none" stroke="#2e5aa8" stroke-width="1.6" stroke-dasharray="5,3" marker-end="url(#pareto-frontier-tradeoffs-arrow-link)"/>
        <rect class="dd-mask" x="260" y="132" width="192" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="264" y="141" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#2e5aa8">MOVE 1: PURGE WASTE (FREE LUNCH)</text>
        <path class="dd-line-accent" d="M 508 172 Q 604 224 684 304" fill="none" stroke="#bf4520" stroke-width="1.6" stroke-dasharray="4,3" marker-end="url(#pareto-frontier-tradeoffs-arrow-accent)"/>
        <rect class="dd-mask" x="436" y="252" width="144" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="440" y="261" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#bf4520">MOVE 2: TRADE COORDINATES</text>
        <rect class="dd-mask" x="644" y="40" width="308" height="80" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-security" x="644" y="40" width="308" height="80" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.2" stroke-dasharray="4,4"/>
        <text class="dd-txt-accent" x="660" y="62" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" letter-spacing="0.14em" fill="#bf4520">IMPOSSIBLE UTOPIA ZONE</text>
        <text class="dd-txt-ink" x="660" y="84" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="500" fill="#2d3142">Benchmarks silently dropping fsync,</text>
        <text class="dd-txt-muted" x="660" y="102" font-family="'Geist', system-ui, sans-serif" font-size="11" fill="#4f5d75">quorum checks, or tail-latency bounds</text>
        <circle class="dd-box-input" cx="248" cy="288" r="6" fill="rgba(79,93,117,0.10)" stroke="#2d3142" stroke-width="1.6"/>
        <text class="dd-txt-ink" x="248" y="312" text-anchor="middle" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Sloppy Interior</text>
        <text class="dd-txt-muted" x="248" y="328" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">N+1 SQL · coarse locks · unindexed scans</text>
        <circle class="dd-box-backend" cx="208" cy="76" r="5.5" fill="#ffffff" stroke="#2d3142" stroke-width="1.8"/>
        <text class="dd-txt-ink" x="208" y="54" text-anchor="middle" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2d3142">Sync Quorum Ledger</text>
        <circle class="dd-box-focal" cx="488" cy="152" r="6.5" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="2"/>
        <text class="dd-txt-ink" x="504" y="146" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Tuned PostgreSQL / LSM</text>
        <text class="dd-txt-muted" x="504" y="162" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Frontier balance · WAL + indexes</text>
        <circle class="dd-box-store" cx="700" cy="316" r="5.5" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.8"/>
        <text class="dd-txt-ink" x="716" y="314" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Ephemeral Edge / RAM</text>
        <text class="dd-txt-muted" x="716" y="330" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Max speed · volatile durability</text>
        <line class="dd-rule" x1="28" y1="416" x2="972" y2="416" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="28" y="444" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="500" letter-spacing="0.18em" fill="#5a6580">LEGEND</text>
        <line class="dd-line-accent" x1="108" y1="440" x2="132" y2="440" stroke="#bf4520" stroke-width="2.4"/>
        <text class="dd-txt-muted" x="140" y="444" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Pareto frontier (physics limit)</text>
        <line class="dd-line-link" x1="340" y1="440" x2="364" y2="440" stroke="#2e5aa8" stroke-width="1.6" stroke-dasharray="5,3"/>
        <text class="dd-txt-muted" x="372" y="444" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Move 1: purge waste (free lunch)</text>
        <line class="dd-line-accent" x1="592" y1="440" x2="616" y2="440" stroke="#bf4520" stroke-width="1.6" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="624" y="444" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Move 2: deliberate axis tradeoff</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 2. Live Studio: Barycentric Trade-Off Triangle & Frontier Compass

Every engineering trilemma maps onto a **barycentric simplex** where $w_1 + w_2 + w_3 = 100\%$: pulling mass toward one vertex mechanically starves the other two. Drag the glowing compass cursor anywhere inside the triangle—or click a pinned landmark star—across three foundational trilemmas to inspect each system's unpaid bill.

```html preview title="Interactive Barycentric Trade-Off Triangle & Pareto Frontier Compass"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg-card: #f8fafc;
    --bg-stage: #f1f5f9;
    --bg-elev: #ffffff;
    --fg-main: #0f172a;
    --fg-muted: #64748b;
    --border-col: #cbd5e1;
    --grid-line: rgba(100, 116, 139, 0.22);
    --tri-fill: rgba(14, 165, 233, 0.06);
    --c1: #0284c7;
    --c2: #7c3aed;
    --c3: #059669;
    --warn-bg: rgba(245, 158, 11, 0.11);
    --warn-bd: rgba(217, 119, 6, 0.42);
    --warn-fg: #b45309;
    --star-idle: #64748b;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #0b1120;
      --bg-stage: #070d19;
      --bg-elev: #111827;
      --fg-main: #f1f5f9;
      --fg-muted: #94a3b8;
      --border-col: #1e293b;
      --grid-line: rgba(148, 163, 184, 0.18);
      --tri-fill: rgba(56, 189, 248, 0.07);
      --c1: #38bdf8;
      --c2: #a78bfa;
      --c3: #34d399;
      --warn-bg: rgba(251, 191, 36, 0.10);
      --warn-bd: rgba(251, 191, 36, 0.35);
      --warn-fg: #fbbf24;
      --star-idle: #94a3b8;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #0b1120;
    --bg-stage: #070d19;
    --bg-elev: #111827;
    --fg-main: #f1f5f9;
    --fg-muted: #94a3b8;
    --border-col: #1e293b;
    --grid-line: rgba(148, 163, 184, 0.18);
    --tri-fill: rgba(56, 189, 248, 0.07);
    --c1: #38bdf8;
    --c2: #a78bfa;
    --c3: #34d399;
    --warn-bg: rgba(251, 191, 36, 0.10);
    --warn-bd: rgba(251, 191, 36, 0.35);
    --warn-fg: #fbbf24;
    --star-idle: #94a3b8;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-main);
    padding: 2px;
    user-select: none;
  }

  .shell {
    background: var(--bg-card);
    border: 1px solid var(--border-col);
    border-radius: 14px;
    overflow: hidden;
  }

  .topbar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 10px 12px;
    background: var(--bg-stage);
    border-bottom: 1px solid var(--border-col);
    align-items: center;
    justify-content: space-between;
  }

  .mode-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .mode-btn {
    border: 1px solid var(--border-col);
    background: var(--bg-elev);
    color: var(--fg-muted);
    font-size: 11.5px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .mode-btn:hover { color: var(--fg-main); }
  .mode-btn.active {
    background: var(--c1);
    border-color: var(--c1);
    color: #ffffff;
  }
  :root[data-theme="dark"] .mode-btn.active, .dark .mode-btn.active {
    color: #06101f;
  }

  .hint-pill {
    font-size: 11px;
    color: var(--fg-muted);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }

  .workspace {
    display: grid;
    grid-template-columns: 1.08fr 0.92fr;
    gap: 14px;
    padding: 14px;
    align-items: center;
  }
  @media (max-width: 680px) {
    .workspace { grid-template-columns: 1fr; }
  }

  .tri-wrap {
    background: var(--bg-stage);
    border: 1px solid var(--border-col);
    border-radius: 12px;
    padding: 8px 8px 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  svg.tri-svg {
    width: 100%;
    max-width: 390px;
    height: auto;
    touch-action: none;
    cursor: grab;
    overflow: visible;
  }
  svg.tri-svg:active { cursor: grabbing; }

  @keyframes haloPulse {
    0%, 100% { r: 15px; opacity: 0.42; }
    50% { r: 23px; opacity: 0.12; }
  }
  .cursor-halo {
    animation: haloPulse 2.1s ease-in-out infinite;
  }

  .star-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    justify-content: center;
    margin-top: 6px;
  }
  .star-pill {
    font-size: 11px;
    font-weight: 600;
    padding: 3px 8px;
    border-radius: 999px;
    border: 1px solid var(--border-col);
    background: var(--bg-elev);
    color: var(--fg-muted);
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .star-pill:hover { color: var(--fg-main); border-color: var(--c1); }
  .star-pill.near {
    border-color: var(--c3);
    color: var(--c3);
    background: rgba(16, 185, 129, 0.10);
  }

  .readout {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .weights-card, .landmark-card, .bill-card {
    background: var(--bg-elev);
    border: 1px solid var(--border-col);
    border-radius: 11px;
    padding: 11px 13px;
  }

  .sec-kicker {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--fg-muted);
    margin-bottom: 7px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .axis-row { margin-bottom: 7px; }
  .axis-row:last-child { margin-bottom: 0; }
  .axis-hdr {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 600;
    margin-bottom: 3px;
  }
  .axis-pct {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-weight: 700;
  }
  .bar-track {
    height: 7px;
    border-radius: 99px;
    background: var(--bg-stage);
    overflow: hidden;
  }
  .bar-fill {
    height: 100%;
    border-radius: 99px;
    transition: width 0.06s linear;
  }

  .lm-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 5px;
  }
  .lm-name {
    font-size: 14px;
    font-weight: 800;
    color: var(--fg-main);
  }
  .match-badge {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 99px;
    background: rgba(16, 185, 129, 0.14);
    color: var(--c3);
  }
  .lm-desc {
    font-size: 12.2px;
    line-height: 1.45;
    color: var(--fg-muted);
  }

  .bill-card {
    background: var(--warn-bg);
    border-color: var(--warn-bd);
  }
  .bill-title {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--warn-fg);
    margin-bottom: 4px;
  }
  .bill-text {
    font-size: 12.2px;
    line-height: 1.45;
    color: var(--fg-main);
  }
</style>
</head>
<body>
<div class="shell">
  <div class="topbar">
    <div class="mode-tabs" id="modeTabs">
      <button type="button" class="mode-btn active" data-mode="pacelc">1. PACELC (Consistency · Availability · Latency)</button>
      <button type="button" class="mode-btn" data-mode="rum">2. Storage (Read · Write · Space Amp)</button>
      <button type="button" class="mode-btn" data-mode="gen">3. Design (Generality · Simplicity · Speed)</button>
    </div>
    <span class="hint-pill">Drag cursor or click ★</span>
  </div>

  <div class="workspace">
    <div class="tri-wrap">
      <svg class="tri-svg" id="triSvg" viewBox="0 0 420 342" aria-label="Interactive Barycentric Trade-Off Triangle">
        <g id="gridLayer"></g>
        <polygon points="210,36 52,310 368,310" fill="var(--tri-fill)" stroke="var(--border-col)" stroke-width="2" stroke-linejoin="round" />
        <g id="projLines"></g>
        <g id="starsLayer"></g>
        <text id="lblA" x="210" y="20" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--c1)">Consistency</text>
        <text id="lblB" x="48" y="331" text-anchor="start" font-size="12.5" font-weight="800" fill="var(--c2)">Availability</text>
        <text id="lblC" x="372" y="331" text-anchor="end" font-size="12.5" font-weight="800" fill="var(--c3)">Low Latency</text>
        <g id="cursorGroup">
          <circle class="cursor-halo" id="curHalo" cx="210" cy="218" r="16" fill="var(--c1)" />
          <circle id="curDot" cx="210" cy="218" r="7.5" fill="var(--bg-elev)" stroke="var(--c1)" stroke-width="3.2" />
        </g>
      </svg>
      <div class="star-pills" id="starPills"></div>
    </div>

    <div class="readout">
      <div class="weights-card">
        <div class="sec-kicker">
          <span>Barycentric Budget</span>
          <span style="font-family:monospace">Σ = 100%</span>
        </div>
        <div class="axis-row">
          <div class="axis-hdr"><span id="nameA" style="color:var(--c1)">Consistency</span><span class="axis-pct" id="pctA">34%</span></div>
          <div class="bar-track"><div class="bar-fill" id="barA" style="width:34%;background:var(--c1)"></div></div>
        </div>
        <div class="axis-row">
          <div class="axis-hdr"><span id="nameB" style="color:var(--c2)">Availability</span><span class="axis-pct" id="pctB">33%</span></div>
          <div class="bar-track"><div class="bar-fill" id="barB" style="width:33%;background:var(--c2)"></div></div>
        </div>
        <div class="axis-row">
          <div class="axis-hdr"><span id="nameC" style="color:var(--c3)">Low Latency</span><span class="axis-pct" id="pctC">33%</span></div>
          <div class="bar-track"><div class="bar-fill" id="barC" style="width:33%;background:var(--c3)"></div></div>
        </div>
      </div>

      <div class="landmark-card">
        <div class="sec-kicker"><span>Nearest Frontier Landmark</span><span class="match-badge" id="lmMatch">92% Match</span></div>
        <div class="lm-head">
          <span class="lm-name" id="lmName">PostgreSQL</span>
        </div>
        <p class="lm-desc" id="lmDesc"></p>
      </div>

      <div class="bill-card">
        <div class="bill-title">The Unpaid Bill (What You Sacrificed)</div>
        <p class="bill-text" id="billText"></p>
      </div>
    </div>
  </div>
</div>

<script>
(function() {
  var VA = { x: 210, y: 36 };
  var VB = { x: 52,  y: 310 };
  var VC = { x: 368, y: 310 };

  var MODES = {
    pacelc: {
      axes: ["Consistency", "Availability", "Low Latency"],
      sacrifices: [
        "High Consistency requires synchronous quorum or primary coordination—expect higher WAN round-trip latency and rejected writes during network partitions.",
        "High Availability accepts writes on isolated replicas during partitions—readers observe stale snapshots, and divergent branches require CRDT or LWW reconciliation.",
        "Extreme Low Latency serves from local RAM or nearest edge POP without consensus—crash windows or propagation lag can silently lose or reorder recent writes."
      ],
      stars: [
        { name: "PostgreSQL", w: [0.58, 0.20, 0.22], desc: "Single-primary ACID with synchronous WAL commit: rock-solid serializable invariants, trading away multi-region write availability during failover." },
        { name: "DynamoDB", w: [0.22, 0.44, 0.34], desc: "Partitioned leaderless storage tuned for predictable single-digit millisecond latency and high availability; strong reads cost 2x RCU and reject partitioned quorums." },
        { name: "Redis", w: [0.16, 0.24, 0.60], desc: "Sub-millisecond single-threaded RAM execution with async replication: blazing tail latency, but primary failover can drop acknowledged in-flight mutations." },
        { name: "RocksDB", w: [0.44, 0.16, 0.40], desc: "Embedded local LSM engine: zero network hop latency and strict local WAL ordering, but zero built-in cross-node availability without an external Raft layer." },
        { name: "Cloudflare KV", w: [0.08, 0.47, 0.45], desc: "Global edge read cache replicated across 300+ POPs: ultra-fast local reads and partition resilience, paid for via ~60s eventual consistency propagation." }
      ]
    },
    rum: {
      axes: ["Read Speed", "Write Speed", "Space Compactness"],
      sacrifices: [
        "Optimizing Read Speed maintains dense in-memory or B-Tree pointers—random page splits inflate disk space and stall sustained write bursts.",
        "Optimizing Write Speed appends immutable log segments sequentially—point reads must fan out across memtables, Bloom filters, and SSTable levels.",
        "Optimizing Space Compactness aggressively delta-encodes and compresses blocks—CPU decompression taxes point reads and background compaction steals IOPS."
      ],
      stars: [
        { name: "PostgreSQL", w: [0.48, 0.24, 0.28], desc: "Heap + B-Tree pages deliver fast indexed point/range reads, paying MVCC tuple bloat and 4x-10x random page write amplification." },
        { name: "RocksDB", w: [0.21, 0.49, 0.30], desc: "Leveled LSM-Tree turns random mutations into sequential appends and tight Zstd blocks, taxing point reads across multiple SSTable levels." },
        { name: "Redis", w: [0.50, 0.42, 0.08], desc: "Direct pointer hash tables in DRAM maximize both read and write speed while paying steep pointer overhead and zero disk-tier compression." },
        { name: "DynamoDB", w: [0.38, 0.39, 0.23], desc: "Managed SSD B-Tree + replication log balances predictable point reads and writes while charging space overhead on every global secondary index." },
        { name: "Cloudflare KV", w: [0.58, 0.10, 0.32], desc: "Edge-cached immutable blobs excel at massive read fan-out with compact cold storage, strictly throttling hot-key writes to 1 write/sec." }
      ]
    },
    gen: {
      axes: ["Generality", "Simplicity", "Raw Performance"],
      sacrifices: [
        "Broad Generality supports ad-hoc joins, transactions, and rich predicates—planner overhead and abstraction layers cap raw hardware throughput.",
        "Radical Simplicity shrinks cognitive surface area and operational knobs—complex cross-entity queries get pushed back into application loops.",
        "Raw Performance exploits lock-free memory layouts, SIMD, and custom binary codecs—coupling data layout tightly to a narrow access pattern."
      ],
      stars: [
        { name: "PostgreSQL", w: [0.60, 0.18, 0.22], desc: "The Swiss-army relational + JSONB + pgvector workhorse: unmatched query generality, requiring vacuum/connection-pool operational care at scale." },
        { name: "RocksDB", w: [0.22, 0.14, 0.64], desc: "Tunable C++ storage kernel delivering ferocious NVMe throughput, exposing dozens of subtle memtable and compaction knobs." },
        { name: "Redis", w: [0.20, 0.34, 0.46], desc: "Clean atomic data-structure primitives (Sorted Sets, Streams) running at RAM speed, intentionally omitting relational joins." },
        { name: "DynamoDB", w: [0.24, 0.42, 0.34], desc: "Zero-ops serverless API simplicity and steady scale, requiring upfront single-table access-pattern modeling because ad-hoc joins do not exist." },
        { name: "Cloudflare KV", w: [0.10, 0.58, 0.32], desc: "Four-method key-value API with zero cluster provisioning, suited strictly for read-heavy edge lookups rather than relational transactions." }
      ]
    }
  };

  var curMode = "pacelc";
  var weights = [0.56, 0.21, 0.23];
  var animReq = 0;

  var svg = document.getElementById("triSvg");
  var gridLayer = document.getElementById("gridLayer");
  var projLines = document.getElementById("projLines");
  var starsLayer = document.getElementById("starsLayer");
  var starPills = document.getElementById("starPills");
  var curHalo = document.getElementById("curHalo");
  var curDot = document.getElementById("curDot");

  function baryToXY(w) {
    return {
      x: w[0] * VA.x + w[1] * VB.x + w[2] * VC.x,
      y: w[0] * VA.y + w[1] * VB.y + w[2] * VC.y
    };
  }

  function xyToBaryClamped(px, py) {
    var det = (VB.y - VC.y) * (VA.x - VC.x) + (VC.x - VB.x) * (VA.y - VC.y);
    var u = ((VB.y - VC.y) * (px - VC.x) + (VC.x - VB.x) * (py - VC.y)) / det;
    var v = ((VC.y - VA.y) * (px - VC.x) + (VA.x - VC.x) * (py - VC.y)) / det;
    var w = 1 - u - v;
    // Euclidean projection onto 2-simplex
    var arr = [u, v, w].slice().sort(function(a, b) { return b - a; });
    var sum = 0, rho = 0;
    for (var i = 0; i < 3; i++) {
      sum += arr[i];
      if (arr[i] - (sum - 1) / (i + 1) > 0) rho = i + 1;
    }
    var theta = (arr.slice(0, rho).reduce(function(a, b) { return a + b; }, 0) - 1) / rho;
    var cu = Math.max(0.04, u - theta);
    var cv = Math.max(0.04, v - theta);
    var cw = Math.max(0.04, w - theta);
    var norm = cu + cv + cw;
    return [cu / norm, cv / norm, cw / norm];
  }

  function buildGrid() {
    var lines = [];
    [0.2, 0.4, 0.6, 0.8].forEach(function(t) {
      var p1 = baryToXY([t, 1 - t, 0]), p2 = baryToXY([t, 0, 1 - t]);
      var q1 = baryToXY([1 - t, t, 0]), q2 = baryToXY([0, t, 1 - t]);
      var r1 = baryToXY([1 - t, 0, t]), r2 = baryToXY([0, 1 - t, t]);
      [ [p1,p2], [q1,q2], [r1,r2] ].forEach(function(seg) {
        lines.push('<line x1="' + seg[0].x.toFixed(1) + '" y1="' + seg[0].y.toFixed(1) + '" x2="' + seg[1].x.toFixed(1) + '" y2="' + seg[1].y.toFixed(1) + '" stroke="var(--grid-line)" stroke-width="1" stroke-dasharray="3 3" />');
      });
    });
    gridLayer.innerHTML = lines.join("");
  }

  function starPath(cx, cy, outerR, innerR) {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + (i * Math.PI) / 5;
      var r = i % 2 === 0 ? outerR : innerR;
      pts.push((cx + r * Math.cos(ang)).toFixed(1) + "," + (cy + r * Math.sin(ang)).toFixed(1));
    }
    return pts.join(" ");
  }

  function render() {
    var m = MODES[curMode];
    document.getElementById("lblA").textContent = m.axes[0];
    document.getElementById("lblB").textContent = m.axes[1];
    document.getElementById("lblC").textContent = m.axes[2];
    document.getElementById("nameA").textContent = m.axes[0];
    document.getElementById("nameB").textContent = m.axes[1];
    document.getElementById("nameC").textContent = m.axes[2];

    var pA = Math.round(weights[0] * 100);
    var pB = Math.round(weights[1] * 100);
    var pC = 100 - pA - pB;
    document.getElementById("pctA").textContent = pA + "%";
    document.getElementById("pctB").textContent = pB + "%";
    document.getElementById("pctC").textContent = pC + "%";
    document.getElementById("barA").style.width = pA + "%";
    document.getElementById("barB").style.width = pB + "%";
    document.getElementById("barC").style.width = pC + "%";

    var pos = baryToXY(weights);
    curHalo.setAttribute("cx", pos.x.toFixed(1));
    curHalo.setAttribute("cy", pos.y.toFixed(1));
    curDot.setAttribute("cx", pos.x.toFixed(1));
    curDot.setAttribute("cy", pos.y.toFixed(1));

    var edgeA = baryToXY([0, weights[1] / (weights[1] + weights[2]), weights[2] / (weights[1] + weights[2])]);
    var edgeB = baryToXY([weights[0] / (weights[0] + weights[2]), 0, weights[2] / (weights[0] + weights[2])]);
    var edgeC = baryToXY([weights[0] / (weights[0] + weights[1]), weights[1] / (weights[0] + weights[1]), 0]);
    projLines.innerHTML =
      '<line x1="' + pos.x.toFixed(1) + '" y1="' + pos.y.toFixed(1) + '" x2="' + VA.x + '" y2="' + VA.y + '" stroke="var(--c1)" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.55" />' +
      '<line x1="' + pos.x.toFixed(1) + '" y1="' + pos.y.toFixed(1) + '" x2="' + VB.x + '" y2="' + VB.y + '" stroke="var(--c2)" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.55" />' +
      '<line x1="' + pos.x.toFixed(1) + '" y1="' + pos.y.toFixed(1) + '" x2="' + VC.x + '" y2="' + VC.y + '" stroke="var(--c3)" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.55" />';
    void edgeA; void edgeB; void edgeC;

    var best = null, bestDist = 999;
    var starSvg = [];
    m.stars.forEach(function(st, idx) {
      var d = Math.sqrt(
        (Math.pow(weights[0] - st.w[0], 2) +
         Math.pow(weights[1] - st.w[1], 2) +
         Math.pow(weights[2] - st.w[2], 2)) / 2
      );
      if (d < bestDist) { bestDist = d; best = st; }
      var sp = baryToXY(st.w);
      var near = d < 0.18;
      var fillCol = near ? "var(--c3)" : "var(--star-idle)";
      var glow = near ? '<circle cx="' + sp.x.toFixed(1) + '" cy="' + sp.y.toFixed(1) + '" r="13" fill="rgba(16,185,129,0.18)" />' : '';
      var labelY = sp.y < 110 ? sp.y + 19 : sp.y - 11;
      starSvg.push(
        '<g class="star-node" data-idx="' + idx + '" style="cursor:pointer">' +
        glow +
        '<polygon points="' + starPath(sp.x, sp.y, near ? 8.5 : 6.8, near ? 4.2 : 3.3) + '" fill="' + fillCol + '" stroke="var(--bg-elev)" stroke-width="1.2" />' +
        '<text x="' + sp.x.toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--fg-main)">' + st.name + '</text>' +
        '</g>'
      );
    });
    starsLayer.innerHTML = starSvg.join("");

    starsLayer.querySelectorAll(".star-node").forEach(function(el) {
      el.addEventListener("pointerdown", function(ev) {
        ev.stopPropagation();
        var idx = parseInt(el.getAttribute("data-idx"), 10);
        glideTo(MODES[curMode].stars[idx].w);
      });
    });

    starPills.innerHTML = m.stars.map(function(st, idx) {
      var isBest = best && best.name === st.name;
      return '<button type="button" class="star-pill' + (isBest ? ' near' : '') + '" data-idx="' + idx + '">★ ' + st.name + '</button>';
    }).join("");
    starPills.querySelectorAll(".star-pill").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var idx = parseInt(btn.getAttribute("data-idx"), 10);
        glideTo(MODES[curMode].stars[idx].w);
      });
    });

    var sim = Math.max(42, Math.round((1 - bestDist) * 100));
    document.getElementById("lmMatch").textContent = sim + "% Match";
    document.getElementById("lmName").textContent = "★ " + best.name;
    document.getElementById("lmDesc").textContent = best.desc;

    var maxIdx = 0;
    if (weights[1] > weights[maxIdx]) maxIdx = 1;
    if (weights[2] > weights[maxIdx]) maxIdx = 2;
    var minIdx = 0;
    if (weights[1] < weights[minIdx]) minIdx = 1;
    if (weights[2] < weights[minIdx]) minIdx = 2;

    if (weights[maxIdx] < 0.42) {
      document.getElementById("billText").textContent =
        "Balanced centroid (" + pA + "/" + pB + "/" + pC + "): avoids catastrophic cliffs on any single axis, but loses in head-to-head benchmarks against specialized engines near the vertices.";
    } else {
      document.getElementById("billText").textContent =
        "Starving " + m.axes[minIdx] + " (" + Math.round(weights[minIdx] * 100) + "%): " + m.sacrifices[maxIdx];
    }
  }

  function glideTo(targetW) {
    if (animReq) cancelAnimationFrame(animReq);
    var startW = weights.slice();
    var t0 = performance.now();
    function step(now) {
      var p = Math.min(1, (now - t0) / 260);
      var ease = 1 - Math.pow(1 - p, 3);
      weights = [
        startW[0] + (targetW[0] - startW[0]) * ease,
        startW[1] + (targetW[1] - startW[1]) * ease,
        startW[2] + (targetW[2] - startW[2]) * ease
      ];
      render();
      if (p < 1) animReq = requestAnimationFrame(step);
    }
    animReq = requestAnimationFrame(step);
  }

  function updateFromPointer(ev) {
    var pt = svg.createSVGPoint();
    pt.x = ev.clientX;
    pt.y = ev.clientY;
    var ctm = svg.getScreenCTM();
    if (!ctm) return;
    var loc = pt.matrixTransform(ctm.inverse());
    weights = xyToBaryClamped(loc.x, loc.y);
    render();
  }

  var dragging = false;
  svg.addEventListener("pointerdown", function(ev) {
    if (animReq) cancelAnimationFrame(animReq);
    dragging = true;
    if (svg.setPointerCapture) svg.setPointerCapture(ev.pointerId);
    updateFromPointer(ev);
  });
  svg.addEventListener("pointermove", function(ev) {
    if (!dragging) return;
    updateFromPointer(ev);
  });
  svg.addEventListener("pointerup", function() { dragging = false; });
  svg.addEventListener("pointercancel", function() { dragging = false; });

  document.querySelectorAll("#modeTabs .mode-btn").forEach(function(btn) {
    btn.addEventListener("click", function() {
      document.querySelectorAll("#modeTabs .mode-btn").forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      curMode = btn.getAttribute("data-mode");
      glideTo(MODES[curMode].stars[0].w);
    });
  });

  buildGrid();
  render();
})();
</script>
</body>
</html>
```

---

## 3. Code X-Ray: One Config Line, Two Physical Universes

Client SDKs love to masquerade fundamental Pareto leaps as harmless boolean flags. Flipping a single consistency or commit setting silently teleports your service across the barycentric triangle—trading linearizable determinism for ephemeral speed or thundering-herd vulnerability.

<tabs>
  <tab title="Surface Syntax Illusion">

```typescript
// Looks like a trivial performance tweak in a PR diff:
await db.query("SET LOCAL synchronous_commit = 'off'");
await ledger.credit({ accountId, cents: 50_000 });
return { status: "confirmed" }; // 0.4ms response!
```

  </tab>
  <tab title="Underlying Invariant Reality">

```typescript
// Physical trade-off hidden behind that one string literal:
// 'on'  -> Wait for primary NVMe fsync + standby quorum ACK (~6ms, zero lost commits)
// 'off' -> Return before WAL hits disk (~0.4ms, up to 600ms of "confirmed"
//          money evaporates on kernel panic or power loss!)
await tx.execute("SET LOCAL synchronous_commit = 'remote_apply'");
await ledger.creditIdempotent({ accountId, cents: 50_000, idempotencyKey });
```

  </tab>
</tabs>

| Archetype | Vertex A | Vertex B | Vertex C | What You Cannot Escape |
| :--- | :--- | :--- | :--- | :--- |
| **PACELC Network** | Linearizable Reads | Partition Availability | Local Latency | Quorum round-trips bound tail speed by WAN physics |
| **RUM Storage** | Point-Read Speed | Sequential Write Rate | Space Compactness | Every index or compacted block taxes either writes or reads |
| **Cache Coherency** | Fresh Single Source of Truth | Origin Shielding | Hit Latency | Zero-TTL freshness turns cold misses into a thundering herd |
| **Stream Delivery** | Low End-to-End Lag | High Batch Throughput | Deduplicated State | Amortizing network overhead via batching adds queuing delay |

---

## 4. Decision Velocity: Reversibility vs. Blast Radius

Not every Pareto choice deserves a three-week architecture review. Organizations grind to a halt when they treat reversible local tweaks like irreversible migrations—or paint themselves into a corner by rushing a one-way door with a system-wide blast radius.

```html preview title="Architectural Decision Speed by Reversibility and Blast Ra"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architectural Decision Speed by Reversibility and Blast Ra</title>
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
    <p class="eyebrow">Quadrant · Mental Model</p>
    <h1>Architectural Decision Speed by Reversibility and Blast Ra</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 600" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-fundamental-tradeoff-triangles-an-0-title 03-fundamental-tradeoff-triangles-an-0-desc">
        <title id="03-fundamental-tradeoff-triangles-an-0-title">Architectural Decision Speed by Reversibility and Blast Ra</title>
        <desc id="03-fundamental-tradeoff-triangles-an-0-desc">Quadrant diagram for Architectural Decision Speed by Reversibility and Blast Ra illustrating relationships across Global Tenant Shard Key, Public Event Wire Schema, Auth Token Claim Contract, Ledger Rounding Precision an</desc>
        <defs>
          <pattern id="03-fundamental-tradeoff-triangles-an-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-fundamental-tradeoff-triangles-an-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-fundamental-tradeoff-triangles-an-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-fundamental-tradeoff-triangles-an-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-fundamental-tradeoff-triangles-an-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-fundamental-tradeoff-triangles-an-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="160" y="76" width="640" height="408" rx="6" fill="rgba(45,49,66,0.015)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <line class="dd-line-muted" x1="160" y1="280" x2="800" y2="280" stroke="#2d3142" stroke-width="1" marker-end="url(#03-fundamental-tradeoff-triangles-an-0-arrow)"/>
        <line class="dd-line-muted" x1="480" y1="484" x2="480" y2="76" stroke="#2d3142" stroke-width="1" marker-end="url(#03-fundamental-tradeoff-triangles-an-0-arrow)"/>
        <text class="dd-txt-ink" x="480" y="62" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.18em">RADIUS</text>
        <text class="dd-txt-ink" x="480" y="506" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.18em">SCOPE</text>
        <text class="dd-txt-ink" x="146" y="284" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.18em">LEFT</text>
        <text class="dd-txt-ink" x="814" y="284" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.18em">DOOR</text>
        <text class="dd-txt-soft" x="786" y="96" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.14em">CANARY BEHIND FEATURE…</text>
        <text class="dd-txt-soft" x="174" y="96" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.14em">DELIBERATE RFC AND PR…</text>
        <text class="dd-txt-soft" x="174" y="472" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.14em">BOUNDED SPIKE AND SIG…</text>
        <text class="dd-txt-soft" x="786" y="472" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.14em">SHIP TODAY AND MEASURE</text>
        <circle class="dd-filled-dia" cx="258" cy="146" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="264" y="139" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="268" y="150" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Global Tenant Shard Key</text>
        <circle class="dd-filled-dia" cx="293" cy="178" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="299" y="171" width="160" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="303" y="182" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Public Event Wire Schema</text>
        <circle class="dd-filled-dia" cx="328" cy="217" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="334" y="210" width="168" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="338" y="221" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Auth Token Claim Contract</text>
        <circle class="dd-filled-dia" cx="281" cy="336" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="287" y="329" width="168" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="291" y="340" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Ledger Rounding Precision</text>
        <circle class="dd-filled-dia" cx="387" cy="357" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="393" y="350" width="172" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="397" y="361" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Storage Engine Compression</text>
        <circle class="dd-txt-accent" cx="632" cy="188" r="6" fill="#bf4520"/>
        <rect class="dd-mask" x="638" y="181" width="136" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="642" y="192" fill="#bf4520" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">CDN Cache TTL Policy</text>
        <circle class="dd-filled-dia" cx="597" cy="231" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="603" y="224" width="172" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="607" y="235" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Autoscaler Backpressure T…</text>
        <circle class="dd-filled-dia" cx="679" cy="379" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="501" y="372" width="172" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="669" y="383" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="end">Internal Module Helper API</text>
        <circle class="dd-filled-dia" cx="655" cy="315" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="483" y="308" width="168" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="645" y="319" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="end">Worker Retry Jitter Curve</text>
        <circle class="dd-filled-dia" cx="608" cy="350" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="614" y="343" width="144" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="618" y="354" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Query Index Candidate</text>
        <line class="dd-rule" x1="40" y1="540" x2="920" y2="540" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="556" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-txt-accent" cx="46" cy="574" r="5" fill="#bf4520"/>
        <text class="dd-txt-muted" x="58" y="578" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline priority</text>
        <circle class="dd-filled-dia" cx="186" cy="574" r="4.5" fill="#2d3142"/>
        <text class="dd-txt-muted" x="198" y="578" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Evaluated option</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

> [!TIP]
> **Convert One-Way Doors into Two-Way Doors**: Whenever an architectural commitment looks irreversible, build an **escape hatch**—isolate the storage engine behind a deep seam ([Leaky Abstractions & Deep Modules](./02-LEAKY-ABSTRACTIONS-DEEP-MODULES-AND-SEAM-DESIGN.md)), guard retries against overload amplification ([Feedback Loops & Metastable Failures](./01-FEEDBACK-LOOPS-RETRY-STORMS-AND-METASTABLE-FAILURES.md)), and dual-write behind a feature flag so tomorrow's team can slide along the Pareto curve without a rewrite.

<cards cols="2">
  <card title="Deliberate RFC Zone (Top-Left)" icon="shield" badge="One-Way · High Blast">

Global partition keys, public wire contracts, and canonical ledger schemas lock in invariants for years. Slow down, model worst-case skew, and verify backward compatibility before merging.

  </card>
  <card title="Ship & Measure Zone (Bottom-Right)" icon="bolt" badge="Two-Way · Contained">

Internal module boundaries, cache TTLs, and retry backoff curves are cheap to revert. Decide in twenty minutes, instrument tail metrics, and let production telemetry settle the debate.

  </card>
  <card title="Overview: Systems Loops & Trade-Offs" icon="book" badge="Chapter Home" href="./00-README.md">

Return to the chapter atlas to connect feedback loops, tail-latency amplification, and Pareto conservation laws into a unified systems lens.

  </card>
  <card title="Next: Steering AI Agents with Models" icon="sparkles" badge="04 · Next Essay" href="./04-STEERING-AI-AGENTS-WITH-ARCHITECTURAL-MENTAL-MODELS.md">

Compile these exact trade-off coordinates and domain invariants into prompts, algebraic types, and deterministic verification harnesses for AI coding agents.

  </card>
</cards>
