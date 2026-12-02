# The 60-Second X-Ray Protocol for Auditing Any AI Pull Request

> [!TIP] Mental Model Thesis
> AI coding agents optimize relentlessly for local plausibility and green happy-path mocks while remaining blind to systemic invariants. Never read a generated diff top-to-bottom like prose—sweep it in four 15-second orthogonal passes across **Boundary**, **State**, **Time**, and **Blast Radius**.

---

## 1. Why Clean-Looking AI Diffs Rot Production

Human juniors make noisy mistakes—awkward naming, clumsy loops, broken types—that jump off the screen during code review. Modern coding models invert that signal: their variable names gleam, their TypeScript types compile cleanly, and their generated unit tests mock away the very network seams where production disasters breed.

Plausible syntax **masquerades as** architectural correctness. When you read a 300-line AI pull request sequentially from line 1 to line 300, cognitive fatigue sets in before you reach the `catch` block that quietly papers over partial corruption. You need an **inversion of control** in how your eyes scan diffs: ignore syntax ceremony first and X-ray four irreducible structural planes.

```html preview title="Interactive AI PR X-Ray Scanner"
<style>
  :root {
    --bg-shell: #f8fafc;
    --bg-code: #ffffff;
    --bg-chrome: #f1f5f9;
    --fg-ink: #0f172a;
    --fg-dim: #64748b;
    --fg-faint: #94a3b8;
    --border-line: #e2e8f0;
    --lens-boundary: #0284c7;
    --lens-boundary-bg: rgba(2, 132, 199, 0.13);
    --lens-state: #7c3aed;
    --lens-state-bg: rgba(124, 58, 237, 0.13);
    --lens-time: #b45309;
    --lens-time-bg: rgba(217, 119, 6, 0.14);
    --lens-blast: #e11d48;
    --lens-blast-bg: rgba(225, 29, 72, 0.13);
    --fix-col: #059669;
    --fix-bg: rgba(5, 150, 105, 0.13);
    --tag-fg: #ffffff;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-shell: #0b1120;
      --bg-code: #0f172a;
      --bg-chrome: #111827;
      --fg-ink: #f1f5f9;
      --fg-dim: #94a3b8;
      --fg-faint: #475569;
      --border-line: #1e293b;
      --lens-boundary: #38bdf8;
      --lens-boundary-bg: rgba(56, 189, 248, 0.16);
      --lens-state: #a78bfa;
      --lens-state-bg: rgba(167, 139, 250, 0.16);
      --lens-time: #fbbf24;
      --lens-time-bg: rgba(251, 191, 36, 0.16);
      --lens-blast: #fb7185;
      --lens-blast-bg: rgba(251, 113, 133, 0.16);
      --fix-col: #34d399;
      --fix-bg: rgba(52, 211, 153, 0.15);
      --tag-fg: #090d16;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-shell: #0b1120;
    --bg-code: #0f172a;
    --bg-chrome: #111827;
    --fg-ink: #f1f5f9;
    --fg-dim: #94a3b8;
    --fg-faint: #475569;
    --border-line: #1e293b;
    --lens-boundary: #38bdf8;
    --lens-boundary-bg: rgba(56, 189, 248, 0.16);
    --lens-state: #a78bfa;
    --lens-state-bg: rgba(167, 139, 250, 0.16);
    --lens-time: #fbbf24;
    --lens-time-bg: rgba(251, 191, 36, 0.16);
    --lens-blast: #fb7185;
    --lens-blast-bg: rgba(251, 113, 133, 0.16);
    --fix-col: #34d399;
    --fix-bg: rgba(52, 211, 153, 0.15);
    --tag-fg: #090d16;
  }

  body { padding: 4px; }

  .xray-card {
    background: var(--bg-shell);
    border: 1px solid var(--docs-border, var(--border-line));
    border-radius: 14px;
    overflow: hidden;
    color: var(--fg-ink);
    font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .pr-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 9px 14px;
    background: var(--bg-chrome);
    border-bottom: 1px solid var(--docs-border, var(--border-line));
    font-size: 12px;
  }
  .pr-title {
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .ci-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--fix-bg);
    color: var(--fix-col);
  }

  .lens-bar {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
    padding: 9px 12px;
    border-bottom: 1px solid var(--docs-border, var(--border-line));
    background: var(--bg-shell);
  }
  @media (max-width: 640px) {
    .lens-bar { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  .lens-btn {
    border: 1px solid var(--docs-border, var(--border-line));
    background: var(--bg-code);
    color: var(--fg-dim);
    font-size: 11.5px;
    font-weight: 700;
    padding: 7px 8px;
    border-radius: 9px;
    cursor: pointer;
    text-align: left;
    transition: all 0.16s ease;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .lens-btn:hover { color: var(--fg-ink); }
  .lens-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .lens-btn[data-lens="boundary"] .lens-dot { background: var(--lens-boundary); }
  .lens-btn[data-lens="state"] .lens-dot { background: var(--lens-state); }
  .lens-btn[data-lens="time"] .lens-dot { background: var(--lens-time); }
  .lens-btn[data-lens="blast"] .lens-dot { background: var(--lens-blast); }

  .lens-btn.active[data-lens="boundary"] {
    border-color: var(--lens-boundary);
    background: var(--lens-boundary-bg);
    color: var(--lens-boundary);
    box-shadow: 0 0 14px var(--lens-boundary-bg);
  }
  .lens-btn.active[data-lens="state"] {
    border-color: var(--lens-state);
    background: var(--lens-state-bg);
    color: var(--lens-state);
    box-shadow: 0 0 14px var(--lens-state-bg);
  }
  .lens-btn.active[data-lens="time"] {
    border-color: var(--lens-time);
    background: var(--lens-time-bg);
    color: var(--lens-time);
    box-shadow: 0 0 14px var(--lens-time-bg);
  }
  .lens-btn.active[data-lens="blast"] {
    border-color: var(--lens-blast);
    background: var(--lens-blast-bg);
    color: var(--lens-blast);
    box-shadow: 0 0 14px var(--lens-blast-bg);
  }

  .code-stage {
    position: relative;
    background: var(--bg-code);
    padding: 6px 0;
    overflow-x: auto;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11.5px;
    line-height: 1.48;
  }

  @keyframes laserScan {
    0% { top: 0%; opacity: 0.95; }
    85% { opacity: 0.85; }
    100% { top: 98%; opacity: 0; }
  }
  .laser-bar {
    position: absolute;
    left: 0;
    right: 0;
    height: 3px;
    pointer-events: none;
    opacity: 0;
    z-index: 5;
  }
  .laser-bar.scanning {
    animation: laserScan 0.62s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  .diff-line {
    display: flex;
    align-items: baseline;
    padding: 0 12px;
    white-space: pre;
    transition: opacity 0.2s ease, background-color 0.2s ease;
    border-left: 3px solid transparent;
  }
  .diff-line.dimmed { opacity: 0.34; }
  .diff-line.hit {
    opacity: 1;
    font-weight: 600;
  }
  .line-no {
    width: 26px;
    color: var(--fg-faint);
    user-select: none;
    flex-shrink: 0;
    font-size: 10.5px;
  }
  .line-sign {
    width: 14px;
    color: var(--fix-col);
    user-select: none;
    flex-shrink: 0;
  }
  .defect-tag {
    margin-left: 10px;
    font-size: 10px;
    font-weight: 800;
    padding: 1px 6px;
    border-radius: 4px;
    letter-spacing: 0.03em;
  }

  .callout-footer {
    padding: 10px 14px;
    border-top: 1px solid var(--docs-border, var(--border-line));
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 12.5px;
  }
  .callout-copy {
    flex: 1;
    min-width: 240px;
  }
  .callout-badge {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    font-weight: 800;
    text-transform: uppercase;
    padding: 2px 7px;
    border-radius: 5px;
    margin-right: 7px;
  }
  .surface-btn {
    border: 1px solid var(--docs-border, var(--border-line));
    background: var(--bg-code);
    color: var(--fg-dim);
    font-size: 11.5px;
    font-weight: 650;
    padding: 5px 10px;
    border-radius: 7px;
    cursor: pointer;
  }
  .surface-btn:hover { color: var(--fg-ink); }
</style>

<div class="xray-card">
  <div class="pr-header">
    <div class="pr-title">
      <span>PR #1408 &middot; <code>syncOrgSeatBilling.ts</code></span>
    </div>
    <span class="ci-pill">&#10003; 14/14 Mocked Tests Passing</span>
  </div>

  <div class="lens-bar" role="tablist" aria-label="Structural X-Ray Lenses">
    <button type="button" class="lens-btn active" data-lens="boundary">
      <span class="lens-dot"></span><span>1. Boundary Lens</span>
    </button>
    <button type="button" class="lens-btn" data-lens="state">
      <span class="lens-dot"></span><span>2. State Lens</span>
    </button>
    <button type="button" class="lens-btn" data-lens="time">
      <span class="lens-dot"></span><span>3. Time/Concurrency</span>
    </button>
    <button type="button" class="lens-btn" data-lens="blast">
      <span class="lens-dot"></span><span>4. Failure/Blast Radius</span>
    </button>
  </div>

  <div class="code-stage" id="codeStage">
    <div class="laser-bar" id="laserBar"></div>
    <div id="diffContainer"></div>
  </div>

  <div class="callout-footer" id="calloutFooter">
    <div class="callout-copy">
      <span class="callout-badge" id="calloutBadge">BOUNDARY DEFECT</span>
      <span id="calloutText"></span>
    </div>
    <button type="button" class="surface-btn" id="resetSurfaceBtn">Show Surface Illusion</button>
  </div>
</div>

<script>
(function() {
  var PR_LINES = [
    { n: 1,  code: "export async function syncOrgSeatBilling(req: Request, ui: SyncStore) {" },
    { n: 2,  code: "  const { orgId, discountPct } = await req.json();", lens: "boundary", tag: "UNVALIDATED TENANT & RANGE" },
    { n: 3,  code: "  const members = await db.member.findMany({ where: { orgId } });", lens: "boundary", tag: "UNBOUNDED QUERY (OOM)" },
    { n: 4,  code: "  if (members.length === 0) return Response.json({ synced: 0 });" },
    { n: 5,  code: "" },
    { n: 6,  code: "  ui.isSyncing = true;", lens: "state", tag: "ORPHANED BOOLEAN FLAG" },
    { n: 7,  code: "  const targetSeats = members.length;", lens: "state", tag: "STALE SNAPSHOT" },
    { n: 8,  code: "  await db.org.update({ where: { id: orgId }, data: { status: 'PAID' } });", lens: "state", tag: "PREMATURE PAID STATE" },
    { n: 9,  code: "" },
    { n: 10, code: "  try {" },
    { n: 11, code: "    const unitCents = Math.round(2900 * (1 - discountPct / 100));", lens: "boundary", tag: "NEGATIVE CHARGE EXPLOIT" },
    { n: 12, code: "    await Promise.all(", lens: "time", tag: "UNBOUNDED FAN-OUT" },
    { n: 13, code: "      members.map(async (m) => {" },
    { n: 14, code: "        const prior = await db.ledger.findFirst({ where: { memberId: m.id } });", lens: "time", tag: "TOCTOU RACE WINDOW" },
    { n: 15, code: "        if (!prior) await stripe.charges.create({ customer: m.cusId, amount: unitCents });", lens: "time", tag: "MISSING IDEMPOTENCY KEY" },
    { n: 16, code: "        await db.ledger.create({ data: { memberId: m.id, cents: unitCents } });" },
    { n: 17, code: "      })" },
    { n: 18, code: "    );" },
    { n: 19, code: "  } catch (err) {", lens: "blast", tag: "SWALLOWED PARTIAL FAILURE" },
    { n: 20, code: "    logger.warn('seat sync transient warning', { orgId, err });", lens: "blast", tag: "SILENT LEDGER DRIFT" },
    { n: 21, code: "  }" },
    { n: 22, code: "  return Response.json({ ok: true, billed: targetSeats });", lens: "blast", tag: "FALSE 200 OK LIE" }
  ];

  var LENS_META = {
    boundary: {
      badge: "1. BOUNDARY DEFECT",
      colorVar: "--lens-boundary",
      bgVar: "--lens-boundary-bg",
      diagnosis: "Trusts unauthenticated orgId & unvalidated discountPct (>100% yields negative cents!) and loads an unbounded findMany() into heap."
    },
    state: {
      badge: "2. STATE DEFECT",
      colorVar: "--lens-state",
      bgVar: "--lens-state-bg",
      diagnosis: "Sets ui.isSyncing = true without ever resetting it, and marks org status 'PAID' BEFORE charging a single seat (impossible split-brain state)."
    },
    time: {
      badge: "3. TIME / CONCURRENCY DEFECT",
      colorVar: "--lens-time",
      bgVar: "--lens-time-bg",
      diagnosis: "Fires unbounded concurrent RPCs across a check-then-act race with no Stripe idempotencyKey—concurrent clicks or retries double-bill every member."
    },
    blast: {
      badge: "4. BLAST-RADIUS DEFECT",
      colorVar: "--lens-blast",
      bgVar: "--lens-blast-bg",
      diagnosis: "Catches mid-batch gateway errors after charging half the org, logs a warning, and returns 200 { ok: true }—papering over partial financial corruption."
    }
  };

  var activeLens = "boundary";
  var diffContainer = document.getElementById("diffContainer");
  var laserBar = document.getElementById("laserBar");
  var calloutBadge = document.getElementById("calloutBadge");
  var calloutText = document.getElementById("calloutText");
  var resetBtn = document.getElementById("resetSurfaceBtn");
  var lensBtns = document.querySelectorAll(".lens-btn");

  function esc(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function triggerLaser(col) {
    laserBar.classList.remove("scanning");
    laserBar.style.background = "linear-gradient(90deg, transparent, " + col + ", transparent)";
    laserBar.style.boxShadow = "0 0 14px " + col;
    void laserBar.offsetWidth;
    laserBar.classList.add("scanning");
  }

  function render() {
    var cs = getComputedStyle(document.documentElement);
    var meta = activeLens ? LENS_META[activeLens] : null;
    var col = meta ? cs.getPropertyValue(meta.colorVar).trim() : "";
    var bg = meta ? cs.getPropertyValue(meta.bgVar).trim() : "";

    var html = [];
    for (var i = 0; i < PR_LINES.length; i++) {
      var row = PR_LINES[i];
      var isHit = activeLens && row.lens === activeLens;
      var cls = "diff-line";
      var style = "";
      if (activeLens) {
        cls += isHit ? " hit" : " dimmed";
        if (isHit) {
          style = 'background:' + bg + ';border-left-color:' + col + ';';
        }
      }
      var numStr = (row.n < 10 ? "0" : "") + row.n;
      var tagHtml = isHit && row.tag
        ? '<span class="defect-tag" style="background:' + col + ';color:var(--tag-fg);">' + esc(row.tag) + '</span>'
        : '';
      html.push(
        '<div class="' + cls + '" style="' + style + '">' +
        '<span class="line-no">' + numStr + '</span>' +
        '<span class="line-sign">+</span>' +
        '<span>' + esc(row.code) + '</span>' +
        tagHtml +
        '</div>'
      );
    }
    diffContainer.innerHTML = html.join("");

    if (meta) {
      calloutBadge.textContent = meta.badge;
      calloutBadge.style.background = bg;
      calloutBadge.style.color = col;
      calloutText.textContent = meta.diagnosis;
    } else {
      calloutBadge.textContent = "SURFACE ILLUSION";
      calloutBadge.style.background = "rgba(16,185,129,0.15)";
      calloutBadge.style.color = cs.getPropertyValue("--fix-col").trim();
      calloutText.textContent = "Without structural lenses, all 22 lines look clean, typed, and idiomatic—click any lens above to X-ray hidden production defects.";
    }
  }

  for (var b = 0; b < lensBtns.length; b++) {
    lensBtns[b].addEventListener("click", function() {
      for (var k = 0; k < lensBtns.length; k++) lensBtns[k].classList.remove("active");
      this.classList.add("active");
      activeLens = this.getAttribute("data-lens");
      var cs = getComputedStyle(document.documentElement);
      var col = cs.getPropertyValue(LENS_META[activeLens].colorVar).trim();
      triggerLaser(col);
      render();
    });
  }

  resetBtn.addEventListener("click", function() {
    for (var k = 0; k < lensBtns.length; k++) lensBtns[k].classList.remove("active");
    activeLens = null;
    render();
  });

  window.addEventListener("message", function(e) {
    if (e.data && e.data.type === "docs-host-theme") setTimeout(render, 20);
  });

  render();
})();
</script>
```

---

## 2. The Four 15-Second Orthogonal Sweeps

Orthogonality is your superpower: each pass asks **one structural question** while ignoring everything else, preventing complex diffs from overwhelming working memory.

<figure>
<svg viewBox="0 0 760 165" width="100%" height="165" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="arrStep" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0,1 L9,5 L0,9 z" fill="currentColor" />
    </marker>
  </defs>

  <rect x="12" y="22" width="166" height="120" rx="10" fill="rgba(14,165,233,0.12)" stroke="#0ea5e9" stroke-width="1.6" />
  <text x="95" y="46" text-anchor="middle" font-size="11" font-weight="700" fill="#0ea5e9">00s - 15s</text>
  <text x="95" y="68" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">1. Boundary</text>
  <text x="95" y="92" text-anchor="middle" font-size="10.5" fill="currentColor">Authz tenant scope?</text>
  <text x="95" y="110" text-anchor="middle" font-size="10.5" fill="currentColor">Bounded query &amp; size?</text>
  <text x="95" y="128" text-anchor="middle" font-size="10.5" fill="currentColor">Parsed value types?</text>

  <line x1="178" y1="82" x2="198" y2="82" stroke="currentColor" stroke-width="1.6" marker-end="url(#arrStep)" />

  <rect x="202" y="22" width="166" height="120" rx="10" fill="rgba(139,92,246,0.12)" stroke="#8b5cf6" stroke-width="1.6" />
  <text x="285" y="46" text-anchor="middle" font-size="11" font-weight="700" fill="#8b5cf6">15s - 30s</text>
  <text x="285" y="68" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">2. State Space</text>
  <text x="285" y="92" text-anchor="middle" font-size="10.5" fill="currentColor">Single source of truth?</text>
  <text x="285" y="110" text-anchor="middle" font-size="10.5" fill="currentColor">No boolean flag soup?</text>
  <text x="285" y="128" text-anchor="middle" font-size="10.5" fill="currentColor">Valid FSM transition?</text>

  <line x1="368" y1="82" x2="388" y2="82" stroke="currentColor" stroke-width="1.6" marker-end="url(#arrStep)" />

  <rect x="392" y="22" width="166" height="120" rx="10" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" stroke-width="1.6" />
  <text x="475" y="46" text-anchor="middle" font-size="11" font-weight="700" fill="#f59e0b">30s - 45s</text>
  <text x="475" y="68" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">3. Time &amp; Concurrency</text>
  <text x="475" y="92" text-anchor="middle" font-size="10.5" fill="currentColor">Stale reads across await?</text>
  <text x="475" y="110" text-anchor="middle" font-size="10.5" fill="currentColor">Idempotency key minted?</text>
  <text x="475" y="128" text-anchor="middle" font-size="10.5" fill="currentColor">Bounded concurrency?</text>

  <line x1="558" y1="82" x2="578" y2="82" stroke="currentColor" stroke-width="1.6" marker-end="url(#arrStep)" />

  <rect x="582" y="22" width="166" height="120" rx="10" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.6" />
  <text x="665" y="46" text-anchor="middle" font-size="11" font-weight="700" fill="#f43f5e">45s - 60s</text>
  <text x="665" y="68" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">4. Blast Radius</text>
  <text x="665" y="92" text-anchor="middle" font-size="10.5" fill="currentColor">Partial batch rollback?</text>
  <text x="665" y="110" text-anchor="middle" font-size="10.5" fill="currentColor">No swallowed catch?</text>
  <text x="665" y="128" text-anchor="middle" font-size="10.5" fill="currentColor">Reversible escape hatch?</text>
</svg>
<figcaption>Figure 1: Four orthogonal 15-second sweeps amortize review effort and expose systemic failure modes before reading implementation minutiae.</figcaption>
</figure>

<steps>
<step title="Seconds 00–15: Scan Every Perimeter Entry & Query Cardinality">

Jump straight to function inputs, HTTP bodies, and SQL/ORM calls. Verify that untrusted payloads are narrowed into canonical domain types at the perimeter and that every collection query carries an explicit `LIMIT`, pagination cursor, and tenant authorization filter.

</step>
<step title="Seconds 15–30: Count State Variables & Derived Truth">

Hunt for ad-hoc boolean flags (`isSyncing`, `hasFailed`), duplicated caches, or status writes committed out of lockstep with reality. Collapse combinatorial explosion into explicit discriminated unions with a single source of truth.

</step>
<step title="Seconds 30–45: Interrogate Every await, Loop & Retry Seam">

Treat every `await` inside an `if` check or `.map()` fan-out as guilty until proven atomic. Demand bounded concurrency (`p-limit`), Compare-And-Swap preconditions, and deterministic idempotency keys on every external side effect.

</step>
<step title="Seconds 45–60: Crash the Diff Halfway Through">

Mentally pull the power cord at line $N/2$. Ask what happens when item 6 of 20 throws, when a downstream dependency slows 50x into a thundering herd, or when a `catch` block swallows an exception and returns a lying `200 OK`.

</step>
</steps>

---

## 3. Allocating Human X-Ray Attention vs Automated Harnesses

Not every AI diff deserves the same human scrutiny. Boilerplate DTO mappers and CSS spacing tweaks have near-zero blast radius—delegate those to deterministic typecheckers, property fuzzers, and visual snapshots so you can hoard human attention for **high-comprehension-risk, irreversible seams**.

```mermaid
quadrantChart
  title Comprehension Risk vs Blast Radius Triage
  x-axis Low Comprehension Risk --> High Comprehension Risk
  y-axis Low Blast Radius --> High Blast Radius
  quadrant-1 Deep Four Lens Human X Ray
  quadrant-2 Canary Gates and Rollback Plans
  quadrant-3 Auto Merge via CI Harness
  quadrant-4 Property Fuzzing and Invariant Tests
  Ledger and Auth Mutations: [0.84, 0.90]
  Async Saga Retry Workflows: [0.88, 0.78]
  Webhook Idempotency Handlers: [0.76, 0.83]
  Destructive Schema Migrations: [0.34, 0.86]
  Global Infra Feature Flags: [0.28, 0.74]
  Pure Parser State Machines: [0.79, 0.28]
  Complex Regex Normalizers: [0.68, 0.20]
  UI Copy and Spacing Diffs: [0.16, 0.14]
  Typed DTO Mappers: [0.24, 0.22]
```

| AI Hallucination of Safety | Why Models Emit It | Structural X-Ray Counter-Move |
| :--- | :--- | :--- |
| **Polite `try / catch` Swallowing** | RLHF rewards code that "doesn't crash" in demos | Forbid catch-and-log without rethrow, compensation, or dead-letter persistence. |
| **Unbounded `Promise.all(items.map)`** | Minimizes token count vs chunked worker pools | Enforce explicit concurrency caps and backpressure budgets at every I/O fan-out. |
| **Mocked Database Unit Tests** | Passes instantaneously without spinning up storage | Require deterministic concurrency / invariant integration tests for stateful paths. |
| **Premature Status Mutation** | Writes sequential imperative steps without saga rollback | Reify multi-step mutations as an explicit outbox or transactional state machine. |

---

## 4. Complete the Code X-Ray Loop

<cards cols="3">
<card title="01 · Data Pipelines & Invariants" icon="bolt" badge="Lens 1" href="./01-DATA-TRANSFORMATION-PIPELINES-AND-INVARIANTS.md">

Parse, don't validate: seal untrusted boundaries so downstream logic operates on canonical types.

</card>
<card title="02 · Collapsing Boolean Soup" icon="cpu" badge="Lens 2" href="./02-STATE-SPACE-EXPLOSION-AND-IMPOSSIBLE-STATES.md">

Replace drifting boolean flags with deterministic finite state machines where illegal states cannot compile.

</card>
<card title="03 · Async Seams & Idempotency" icon="clock" badge="Lens 3 + 4" href="./03-TIME-ORDERING-AND-FAILURE-AT-EVERY-SEAM.md">

Read code across spacetime to eliminate TOCTOU double-spends and tame ambiguous network retries.

</card>
</cards>
