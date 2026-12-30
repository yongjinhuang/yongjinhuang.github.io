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

```html preview title="Four 15-Second Orthogonal Sweeps"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Four 15-Second Orthogonal Sweeps</title>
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
      max-width: 1040px;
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
    svg { display: block; width: 100%; min-width: 1040px; }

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
    <p class="eyebrow">AI PULL REQUEST AUDIT · 60-SECOND X-RAY</p>
    <h1>Four 15-Second Orthogonal Sweeps</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1040 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="ai-diff-four-sweeps-title ai-diff-four-sweeps-desc">
        <title id="ai-diff-four-sweeps-title">Four 15-Second Orthogonal Sweeps</title>
        <desc id="ai-diff-four-sweeps-desc">Four sequential 15-second structural audit passes: Boundary, State Space, Time &amp; Concurrency, and Blast Radius. Key terms: amortize, minutiae.</desc>
        <defs>
          <pattern id="ai-diff-four-sweeps-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="ai-diff-four-sweeps-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="ai-diff-four-sweeps-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="ai-diff-four-sweeps-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="ai-diff-four-sweeps-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#ai-diff-four-sweeps-dots)" opacity="0.55"/>
<g data-motion-item data-step="1" aria-label="Step 1: 1. Boundary (00s-15s)">
  <rect class="dd-mask" x="40" y="44" width="216" height="188" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-backend" x="40" y="44" width="216" height="188" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
  <rect class="dd-tag-ink" x="56" y="60" width="60" height="18" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.9"/>
  <text class="dd-txt-ink" x="86" y="72" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">00s-15s</text>
  <text class="dd-txt-soft" x="240" y="73" fill="#5a6580" font-size="10" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="end">01</text>
  <text class="dd-txt-ink" x="56" y="106" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">1. Boundary</text>
  <line class="dd-rule" x1="56" y1="120" x2="240" y2="120" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
  <text class="dd-txt-muted" x="56" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Authz tenant scope?</text>
  <text class="dd-txt-muted" x="56" y="176" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Bounded query &amp; size?</text>
  <text class="dd-txt-muted" x="56" y="204" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Parsed value types?</text>
</g>
<g data-motion-item data-step="2" aria-label="Step 2: 2. State Space (15s-30s)">
  <line class="dd-line-muted" x1="256" y1="138" x2="286" y2="138" stroke="#4f5d75" stroke-width="1.3" marker-end="url(#ai-diff-four-sweeps-arrow)"/>
  <rect class="dd-mask" x="288" y="44" width="216" height="188" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-backend" x="288" y="44" width="216" height="188" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
  <rect class="dd-tag-ink" x="304" y="60" width="60" height="18" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.9"/>
  <text class="dd-txt-ink" x="334" y="72" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">15s-30s</text>
  <text class="dd-txt-soft" x="488" y="73" fill="#5a6580" font-size="10" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="end">02</text>
  <text class="dd-txt-ink" x="304" y="106" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">2. State Space</text>
  <line class="dd-rule" x1="304" y1="120" x2="488" y2="120" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
  <text class="dd-txt-muted" x="304" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Single source of truth?</text>
  <text class="dd-txt-muted" x="304" y="176" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">No boolean flag soup?</text>
  <text class="dd-txt-muted" x="304" y="204" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Valid FSM transition?</text>
</g>
<g data-motion-item data-step="3" aria-label="Step 3: 3. Time &amp; Concurrency (30s-45s)">
  <line class="dd-line-muted" x1="504" y1="138" x2="534" y2="138" stroke="#4f5d75" stroke-width="1.3" marker-end="url(#ai-diff-four-sweeps-arrow)"/>
  <rect class="dd-mask" x="536" y="44" width="216" height="188" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-backend" x="536" y="44" width="216" height="188" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
  <rect class="dd-tag-ink" x="552" y="60" width="60" height="18" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.9"/>
  <text class="dd-txt-ink" x="582" y="72" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">30s-45s</text>
  <text class="dd-txt-soft" x="736" y="73" fill="#5a6580" font-size="10" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="end">03</text>
  <text class="dd-txt-ink" x="552" y="106" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">3. Time &amp; Concurrency</text>
  <line class="dd-rule" x1="552" y1="120" x2="736" y2="120" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
  <text class="dd-txt-muted" x="552" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Stale reads across await?</text>
  <text class="dd-txt-muted" x="552" y="176" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Idempotency key minted?</text>
  <text class="dd-txt-muted" x="552" y="204" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Bounded concurrency?</text>
</g>
<g data-motion-item data-step="4" aria-label="Step 4: 4. Blast Radius (45s-60s)">
  <line class="dd-line-accent" x1="752" y1="138" x2="782" y2="138" stroke="#bf4520" stroke-width="1.3" marker-end="url(#ai-diff-four-sweeps-arrow-accent)"/>
  <rect class="dd-mask" x="784" y="44" width="216" height="188" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-focal" x="784" y="44" width="216" height="188" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
  <rect class="dd-tag-focal" x="800" y="60" width="60" height="18" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.9"/>
  <text class="dd-txt-accent" x="830" y="72" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">45s-60s</text>
  <text class="dd-txt-accent" x="984" y="73" fill="#bf4520" font-size="10" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="end">04</text>
  <text class="dd-txt-accent" x="800" y="106" fill="#bf4520" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">4. Blast Radius</text>
  <line class="dd-rule" x1="800" y1="120" x2="984" y2="120" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
  <text class="dd-txt-muted" x="800" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Partial batch rollback?</text>
  <text class="dd-txt-muted" x="800" y="176" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">No swallowed catch?</text>
  <text class="dd-txt-muted" x="800" y="204" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Reversible escape hatch?</text>
</g>
<line class="dd-rule" x1="32" y1="264" x2="1008" y2="264" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<text class="dd-txt-soft" x="32" y="288" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" letter-spacing="0.14em">LEGEND</text>
<rect class="dd-box-backend" x="104" y="278" width="16" height="12" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
<text class="dd-txt-muted" x="128" y="287" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Orthogonal structural sweep (15s each)</text>
<rect class="dd-box-focal" x="372" y="278" width="16" height="12" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.1"/>
<text class="dd-txt-muted" x="396" y="287" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Final blast-radius containment gate</text>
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

```html preview title="Comprehension Risk vs Blast Radius Triage"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Comprehension Risk vs Blast Radius Triage</title>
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
    <h1>Comprehension Risk vs Blast Radius Triage</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 600" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-auditing-ai-diffs-by-structural-l-0-title 04-auditing-ai-diffs-by-structural-l-0-desc">
        <title id="04-auditing-ai-diffs-by-structural-l-0-title">Comprehension Risk vs Blast Radius Triage</title>
        <desc id="04-auditing-ai-diffs-by-structural-l-0-desc">Quadrant diagram for Comprehension Risk vs Blast Radius Triage illustrating relationships across Ledger and Auth Mutations, Async Saga Retry Workflows, Webhook Idempotency Handlers, Destructive Schema Migrations and 5 re</desc>
        <defs>
          <pattern id="04-auditing-ai-diffs-by-structural-l-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-auditing-ai-diffs-by-structural-l-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-auditing-ai-diffs-by-structural-l-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-auditing-ai-diffs-by-structural-l-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-auditing-ai-diffs-by-structural-l-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-auditing-ai-diffs-by-structural-l-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="160" y="76" width="640" height="408" rx="6" fill="rgba(45,49,66,0.015)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <line class="dd-line-muted" x1="160" y1="280" x2="800" y2="280" stroke="#2d3142" stroke-width="1" marker-end="url(#04-auditing-ai-diffs-by-structural-l-0-arrow)"/>
        <line class="dd-line-muted" x1="480" y1="484" x2="480" y2="76" stroke="#2d3142" stroke-width="1" marker-end="url(#04-auditing-ai-diffs-by-structural-l-0-arrow)"/>
        <text class="dd-txt-ink" x="480" y="62" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.18em">RADIUS</text>
        <text class="dd-txt-ink" x="480" y="506" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.18em">BASE</text>
        <text class="dd-txt-ink" x="146" y="284" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.18em">LEFT</text>
        <text class="dd-txt-ink" x="814" y="284" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.18em">RISK</text>
        <text class="dd-txt-soft" x="786" y="96" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.14em">DEEP FOUR LENS HUMAN…</text>
        <text class="dd-txt-soft" x="174" y="96" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.14em">CANARY GATES AND ROLL…</text>
        <text class="dd-txt-soft" x="174" y="472" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="start" letter-spacing="0.14em">AUTO MERGE VIA CI HAR…</text>
        <text class="dd-txt-soft" x="786" y="472" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end" letter-spacing="0.14em">PROPERTY FUZZING AND…</text>
        <circle class="dd-txt-accent" cx="679" cy="139" r="6" fill="#bf4520"/>
        <rect class="dd-mask" x="507" y="132" width="168" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="669" y="143" fill="#bf4520" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="end">Ledger and Auth Mutations</text>
        <circle class="dd-filled-dia" cx="702" cy="181" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="524" y="174" width="172" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="692" y="185" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="end">Async Saga Retry Workflows</text>
        <circle class="dd-filled-dia" cx="632" cy="164" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="454" y="157" width="172" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="622" y="168" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="end">Webhook Idempotency Handl…</text>
        <circle class="dd-filled-dia" cx="387" cy="153" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="209" y="146" width="172" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="377" y="157" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="end">Destructive Schema Migrat…</text>
        <circle class="dd-filled-dia" cx="352" cy="196" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="174" y="189" width="172" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="342" y="200" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="end">Global Infra Feature Flags</text>
        <circle class="dd-filled-dia" cx="649" cy="357" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="471" y="350" width="172" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="639" y="361" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="end">Pure Parser State Machines</text>
        <circle class="dd-filled-dia" cx="585" cy="386" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="591" y="379" width="168" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="595" y="390" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Complex Regex Normalizers</text>
        <circle class="dd-filled-dia" cx="281" cy="407" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="287" y="400" width="168" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="291" y="411" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">UI Copy and Spacing Diffs</text>
        <circle class="dd-filled-dia" cx="328" cy="379" r="4.5" fill="#2d3142"/>
        <rect class="dd-mask" x="334" y="372" width="116" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-ink" x="338" y="383" fill="#2d3142" font-size="11" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="start">Typed DTO Mappers</text>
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
