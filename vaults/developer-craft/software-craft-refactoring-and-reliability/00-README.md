# Timeless Software Craft When AI Multiplies Code Output 10x

Between 2024 and 2027, coding agents reduced the marginal cost of emitting 500 lines of syntactically valid application code toward zero. Teams that mistook **typing speed** for **delivery throughput** immediately hit a wall: pull-request queues ballooned from hours to weeks, production change-failure rates spiked, and subtle state-corruption bugs escaped unit-test suites that boasted 95% mocked line coverage.

When patch generation throughput $\lambda_{\text{gen}}$ multiplies by $10\times$, software engineering ceases to be constrained by code authoring. By **Theory of Constraints**, the bottleneck shifts decisively downstream to three structural properties of your codebase:

1. **Modularity & Bounded Blast Radius**: Can a human or verifier prove a 250-line change is safe by reading *only* one module's interface, or must they audit $O(N)$ transitive callers?
2. **Compile-Time & Schema Invariants**: Are illegal domain states rejected by the type system and database constraints before runtime, or left to discipline and convention?
3. **Fast, Orthogonal, Deterministic Verification**: Can your test harness falsify concurrency, migration, and serialization bugs in $< 30\text{ s}$ with zero flakiness?

---

## 1. Queueing Physics of Verification Collapse

Treat your engineering organization's merge pipeline as a queueing system. Coding agents and engineers submit candidate patches at arrival rate $\lambda$ (patches/day), while human reviewers and verification gates clear patches at service rate $\mu = 1 / \tau_s$, where $\tau_s$ is the mean verification time per patch.

By **Little's Law**, the steady-state unmerged work-in-progress inventory $L$ is:

$$
L = \lambda \cdot W
$$

More dangerously, under **Kingman's VUT approximation** for a $G/G/1$ review queue with utilization $\rho = \lambda / \mu < 1$, arrival coefficient of variation $c_a$, and service-time coefficient of variation $c_s$, expected queue wait time $W_q$ scales hyperbolically:

$$
W_q \approx \left(\frac{\rho}{1 - \rho}\right) \cdot \left(\frac{c_a^2 + c_s^2}{2}\right) \cdot \tau_s
$$

Notice what happens when AI tools push $\rho$ from $0.50$ to $0.95$ while cross-cutting diffs inflate review variance $c_s^2$: the utilization term $\frac{\rho}{1-\rho}$ jumps from **$1.0$ to $19.0$**—a $19\times$ explosion in PR staleness, merge conflicts, and context-switching overhead. If $\lambda \ge \mu$ ($\rho \ge 1$), the queue never converges unless reviewers **rubber-stamp** diffs, silently converting review latency into production incidents.

> [!IMPORTANT]
> **The Only Two Valid Engineering Levers**: You cannot fix $\rho \to 1$ by asking humans to "read diffs faster." You must (1) **filter $\lambda$ mechanically** so $85\text{--}95\%$ of defective patches are rejected automatically before human review ($\lambda_{\text{eff}} \ll \lambda_{\text{gen}}$), and (2) **compress $\tau_s$ and $c_s^2$** through deep modularity so every diff has local, bounded reasoning scope.

---

## 2. Deep Modules vs Shallow Wrapper Sprawl

John Ousterhout's definition of a **deep module**—a narrow, invariant-rich interface hiding substantial internal complexity—becomes survival-critical with AI agents. Agents naturally gravitate toward **shallow pass-through layers** (`Controller -> Service -> Manager -> Helper -> Repository`) that mirror internal implementation details across five files.

| Architectural Property | Shallow / Coupled Sprawl | Deep Parnas Module | Impact on $10\times$ AI Velocity |
| :--- | :--- | :--- | :--- |
| **Interface-to-Body Ratio** | Wide signature, leaks SQL/HTTP structs | Narrow algebraic contract, hides storage | Agents regenerate internals freely without breaking callers |
| **Change Amplification** | 1 domain rule touches 7 files ($c_s^2 \gg 1$) | 1 domain rule localized to 1 module | Keeps human review time $\tau_s$ $O(1)$ instead of $O(N)$ |
| **Invariant Enforcement** | Scattered `if (x != null)` defensive checks | Parse-don't-validate boundary types | Compiler blocks hallucinated call sequences |
| **Test Seam** | 14 brittle mocks coupled to call order | Black-box property + Testcontainers contract | Refactors never break tests unless behavior breaks |

### Parse, Don't Validate: Encoding Proof in Types

Never pass raw primitives (`string`, `number`, `boolean` flags) across module boundaries expecting downstream code to remember preconditions. Require **branded proof types** whose smart constructors are the *sole* way to mint values:

```typescript
declare const Brand: unique symbol;
type Branded<T, B extends string> = T & { readonly [Brand]: B };

export type TenantId = Branded<string, 'TenantId'>;
export type PositiveCents = Branded<bigint, 'PositiveCents'>;
export type IdempotencyKey = Branded<string, 'IdempotencyKey'>;

export interface VerifiedTransferCmd {
  readonly tenant: TenantId;
  readonly sourceAccount: string;
  readonly targetAccount: string;
  readonly amount: PositiveCents;
  readonly idempotencyKey: IdempotencyKey;
}

export function parseTransferCmd(raw: {
  tenant: string;
  source: string;
  target: string;
  cents: bigint;
  idemKey: string;
}): VerifiedTransferCmd | Error {
  if (!/^tnt_[a-z0-9]{16}$/.test(raw.tenant)) return new Error('Invalid tenant ID');
  if (raw.source === raw.target) return new Error('Self-transfer forbidden');
  if (raw.cents <= 0n) return new Error('Transfer amount must be > 0');
  if (raw.idemKey.length < 16) return new Error('Idempotency key entropy too low');

  return {
    tenant: raw.tenant as TenantId,
    sourceAccount: raw.source,
    targetAccount: raw.target,
    amount: raw.cents as PositiveCents,
    idempotencyKey: raw.idemKey as IdempotencyKey,
  };
}
```

Once `VerifiedTransferCmd` crosses into the ledger core, neither a human nor an AI agent can accidentally swap `tenant` and `idempotencyKey`, pass negative cents, or omit self-transfer checks—the code refuses to compile.

---

## 3. Correlated vs Orthogonal Verification Gates

Suppose a candidate diff carries base defect probability $p_0$ and passes through $k$ sequential verification stages with individual detection rates $d_1, d_2, \dots, d_k$. Engineers often assume defect escape scales multiplicatively:

$$
P_{\text{escape}}^{\text{indep}} = p_0 \prod_{i=1}^{k} (1 - d_i)
$$

That equation holds **only if failure modes across gates are statistically independent**. If Gate 1 is an LLM coding agent and Gate 2 is a second LLM prompt reviewing the diff, both models share correlated training priors—both routinely miss subtle lock-ordering inversions, PostgreSQL `READ COMMITTED` write skew, or off-by-one lease expirations. With positive error correlation $\rho_{12} > 0$, joint escape probability rises to:

$$
P(\text{miss}_1 \cap \text{miss}_2) = (1 - d_1)(1 - d_2) + \rho_{12}\sqrt{d_1(1-d_1)d_2(1-d_2)}
$$

True reliability comes from stacking **mechanically orthogonal verifiers** whose blind spots have near-zero covariance:
- **Static Type & AST Linters** catch state-representation, nullability, and forbidden-API violations in milliseconds.
- **Testcontainers Integration Suites** falsify SQL lock timeouts, constraint violations, and serialization mismatches against real engines.
- **Property-Based Shrinking** falsifies algebraic edge cases (Unicode normalization, conservation laws, idempotence).
- **Deterministic Simulation Testing (DST)** falsifies multi-node packet loss, reordering, and virtual-clock lease split-brains.
- **Staff Human Review** evaluates domain alignment, one-way schema doors, and operational blast radius.

---

## 4. Interactive Blueprint: Queue Physics & Escape Cascade

Adjust AI code generation multiplier, module coupling factor, and active verification gates below to observe how **Kingman queue wait time $W_q$** and **monthly escaped SEV-1/2 cost (in USD)** behave under correlated vs orthogonal verification.

```html preview title="DWG SCR-00 // Verification Queue Physics & Orthogonal Defect-Escape Schematic"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: var(--docs-bg, #f8fafc);
    --fg: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #0f172a);
    --muted: var(--docs-muted, #64748b);
    --border: var(--docs-border, #cbd5e1);
    --accent: var(--docs-accent, #0284c7);
    --panel: color-mix(in srgb, var(--bg) 92%, var(--fg) 8%);
    --grid-fine: color-mix(in srgb, var(--border) 35%, transparent);
    --grid-bold: color-mix(in srgb, var(--border) 65%, transparent);
    --danger: #dc2626;
    --warn: #d97706;
    --ok: #059669;
  }
  html.dark, html[data-theme="dark"] {
    --danger: #f87171;
    --warn: #fbbf24;
    --ok: #34d399;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 14px;
    background-color: var(--bg);
    background-image:
      linear-gradient(to right, var(--grid-fine) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid-fine) 1px, transparent 1px);
    background-size: 20px 20px;
    color: var(--fg);
    font-family: ui-monospace, 'JetBrains Mono', SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    line-height: 1.45;
  }
  .sheet {
    border: 1.5px solid var(--border);
    background: color-mix(in srgb, var(--bg) 94%, transparent);
    position: relative;
  }
  .titleblock {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    padding: 10px 14px;
    border-bottom: 1.5px solid var(--border);
    background: var(--panel);
  }
  .serif-title {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 16px;
    font-weight: 700;
    color: var(--head);
    letter-spacing: 0.01em;
  }
  .dwg-meta {
    font-size: 10.5px;
    color: var(--muted);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .controls-strip {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    border-bottom: 1px solid var(--border);
  }
  .ctrl-cell {
    padding: 10px 14px;
    border-right: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
  }
  .ctrl-label {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: var(--muted);
    margin-bottom: 6px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .ctrl-val {
    color: var(--head);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  input[type="range"] {
    width: 100%;
    accent-color: var(--accent);
    cursor: pointer;
  }
  .gates-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 9px 14px;
    border-bottom: 1.5px solid var(--border);
    align-items: center;
  }
  .gate-tag {
    font-size: 10.5px;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin-right: 4px;
  }
  .gate-btn {
    appearance: none;
    background: transparent;
    border: 1px solid var(--border);
    color: var(--fg);
    font-family: inherit;
    font-size: 11px;
    padding: 4px 9px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: border-color 0.15s, background 0.15s;
  }
  .gate-btn.active {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 15%, transparent);
    color: var(--head);
    font-weight: 600;
  }
  .gate-dot {
    width: 7px;
    height: 7px;
    border: 1px solid currentColor;
    display: inline-block;
  }
  .gate-btn.active .gate-dot {
    background: var(--accent);
    border-color: var(--accent);
  }
  .plots-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
  }
  .plot-pane {
    padding: 12px 14px;
    border-right: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
  }
  .pane-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 6px;
  }
  .pane-title {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 13.5px;
    font-weight: 700;
    color: var(--head);
  }
  .pane-sub {
    font-size: 10.5px;
    color: var(--muted);
  }
  svg {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;
  }
  .telemetry-strip {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 12px;
    padding: 9px 14px;
    background: var(--panel);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }
  .tel-item span.k { color: var(--muted); margin-right: 5px; }
  .tel-item span.v { font-weight: 700; color: var(--head); }
</style>
</head>
<body>
<div class="sheet">
  <div class="titleblock">
    <div class="serif-title">Queueing Saturation &amp; Orthogonal Verification Cascade</div>
    <div class="dwg-meta">DWG NO. SCR-00 // KINGMAN VUT + CORRELATED ESCAPE MODEL</div>
  </div>

  <div class="controls-strip">
    <div class="ctrl-cell">
      <div class="ctrl-label">
        <span>AI Patch Rate (&lambda;<sub>gen</sub>)</span>
        <span class="ctrl-val" id="valLambda">4.5x (45 PR/day)</span>
      </div>
      <input type="range" id="slLambda" min="1" max="10" step="0.5" value="4.5" />
    </div>
    <div class="ctrl-cell">
      <div class="ctrl-label">
        <span>Module Coupling (Review &tau;<sub>s</sub> &amp; c<sub>s</sub>&sup2;)</span>
        <span class="ctrl-val" id="valCoupling">Deep Modules (0.28)</span>
      </div>
      <input type="range" id="slCoupling" min="0.15" max="1.0" step="0.05" value="0.28" />
    </div>
    <div class="ctrl-cell">
      <div class="ctrl-label">
        <span>Incident Cost / Escaped Bug</span>
        <span class="ctrl-val" id="valCost">USD 18,000</span>
      </div>
      <input type="range" id="slCost" min="4000" max="60000" step="2000" value="18000" />
    </div>
  </div>

  <div class="gates-bar">
    <span class="gate-tag">Active Pre-Review Gates:</span>
    <button type="button" class="gate-btn active" data-gate="types"><span class="gate-dot"></span>Branded Types + AST Lint</button>
    <button type="button" class="gate-btn active" data-gate="testcontainers"><span class="gate-dot"></span>Testcontainers SQL/Redis</button>
    <button type="button" class="gate-btn active" data-gate="pbt"><span class="gate-dot"></span>Property Shrinking</button>
    <button type="button" class="gate-btn" data-gate="dst"><span class="gate-dot"></span>Seeded DST Faults</button>
    <button type="button" class="gate-btn" data-gate="llm"><span class="gate-dot"></span>Correlated LLM-on-LLM Only</button>
  </div>

  <div class="plots-grid">
    <div class="plot-pane">
      <div class="pane-head">
        <span class="pane-title">I. Kingman Review Queue Wait W<sub>q</sub>(&rho;)</span>
        <span class="pane-sub" id="rhoBadge">&rho; = 0.61 // LAMINAR</span>
      </div>
      <svg id="svgQueue" viewBox="0 0 360 195" aria-label="Kingman Queue Wait Curve"></svg>
    </div>

    <div class="plot-pane">
      <div class="pane-head">
        <span class="pane-title">II. Defect Escape Log-Cascade (Orthogonal vs Correlated)</span>
        <span class="pane-sub" id="escapeBadge">P(escape) = 0.42%</span>
      </div>
      <svg id="svgEscape" viewBox="0 0 360 195" aria-label="Defect Escape Cascade"></svg>
    </div>
  </div>

  <div class="telemetry-strip">
    <div class="tel-item"><span class="k">HUMAN QUEUE LOAD (&lambda;<sub>eff</sub>):</span><span class="v" id="telEff">--</span></div>
    <div class="tel-item"><span class="k">MEAN PR WAIT (W<sub>q</sub>):</span><span class="v" id="telWait">--</span></div>
    <div class="tel-item"><span class="k">UNMERGED WIP (L):</span><span class="v" id="telWip">--</span></div>
    <div class="tel-item"><span class="k">ESCAPED BUGS / MO:</span><span class="v" id="telBugs">--</span></div>
    <div class="tel-item"><span class="k">EXPECTED INCIDENT BURN:</span><span class="v" id="telBurn">--</span></div>
  </div>
</div>

<script>
(function() {
  var activeGates = { types: true, testcontainers: true, pbt: true, dst: false, llm: false };
  var slLambda = document.getElementById('slLambda');
  var slCoupling = document.getElementById('slCoupling');
  var slCost = document.getElementById('slCost');

  var gateSpecs = {
    types:          { label: 'Types/AST', filterBad: 0.52, detect: 0.55, corr: 0.04 },
    testcontainers: { label: 'Real DB',   filterBad: 0.42, detect: 0.50, corr: 0.06 },
    pbt:            { label: 'PropTest',  filterBad: 0.36, detect: 0.48, corr: 0.05 },
    dst:            { label: 'SeededDST', filterBad: 0.45, detect: 0.68, corr: 0.03 },
    llm:            { label: 'LLMReview', filterBad: 0.22, detect: 0.42, corr: 0.62 }
  };

  document.querySelectorAll('.gate-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var g = btn.getAttribute('data-gate');
      if (g === 'llm' && !activeGates.llm) {
        activeGates = { types: false, testcontainers: false, pbt: false, dst: false, llm: true };
      } else {
        activeGates[g] = !activeGates[g];
        if (g !== 'llm' && activeGates[g]) activeGates.llm = false;
      }
      document.querySelectorAll('.gate-btn').forEach(function(b) {
        var k = b.getAttribute('data-gate');
        b.classList.toggle('active', Boolean(activeGates[k]));
      });
      render();
    });
  });

  [slLambda, slCoupling, slCost].forEach(function(el) {
    el.addEventListener('input', render);
  });

  function render() {
    var mult = parseFloat(slLambda.value);
    var coupling = parseFloat(slCoupling.value);
    var costPerBug = parseFloat(slCost.value);

    var rawPRsPerDay = mult * 10;
    document.getElementById('valLambda').textContent = mult.toFixed(1) + 'x (' + Math.round(rawPRsPerDay) + ' PR/day)';
    var coupLabel = coupling <= 0.35 ? 'Deep Modules' : (coupling <= 0.65 ? 'Moderate Seams' : 'Tangled Monolith');
    document.getElementById('valCoupling').textContent = coupLabel + ' (' + coupling.toFixed(2) + ')';
    document.getElementById('valCost').textContent = 'USD ' + costPerBug.toLocaleString();

    var baseDefectProb = Math.min(0.48, 0.14 + 0.022 * mult + 0.16 * coupling);

    var rejectedDefectiveShare = 0;
    var escapeProb = baseDefectProb;
    var stages = [{ name: 'Raw Gen', p: escapeProb }];

    ['types', 'testcontainers', 'pbt', 'dst', 'llm'].forEach(function(k) {
      if (!activeGates[k]) return;
      var s = gateSpecs[k];
      var effDetect = s.detect * (1 - 0.55 * s.corr);
      escapeProb = escapeProb * (1 - effDetect);
      rejectedDefectiveShare = 1 - (1 - rejectedDefectiveShare) * (1 - s.filterBad * (1 - 0.5 * s.corr));
      stages.push({ name: s.label, p: escapeProb });
    });

    // Human review capacity degrades under high coupling & high cognitive fatigue
    var tauHours = 0.22 + 1.15 * coupling;
    var cs2 = 0.25 + 2.4 * coupling * coupling;
    var ca2 = 0.65;
    var reviewersCapacityPerDay = (6.0 * 4) / tauHours; // 4 reviewers * 6 focused hrs/day

    // Mechanical pre-gates stop broken PR churn & shrink rework loops reaching humans
    var churnFilter = 1 - 0.58 * rejectedDefectiveShare;
    var lambdaEff = rawPRsPerDay * churnFilter;
    var rho = lambdaEff / reviewersCapacityPerDay;

    // Human reviewer detection drops sharply when rho > 0.82 (rubber-stamping fatigue)
    var humanFatigue = rho >= 0.98 ? 0.22 : (rho > 0.78 ? 1 - 1.8 * (rho - 0.78) : 1.0);
    var humanDetect = Math.max(0.12, (0.64 - 0.28 * coupling) * humanFatigue * (activeGates.llm ? 0.72 : 1.0));
    var finalEscape = escapeProb * (1 - humanDetect);
    stages.push({ name: 'Staff Rev', p: finalEscape });

    var waitHours = rho >= 0.995
      ? 160
      : (rho / (1 - rho)) * ((ca2 + cs2) / 2) * tauHours;
    waitHours = Math.min(160, waitHours);
    var wip = lambdaEff * ((waitHours + tauHours) / 24);

    var monthlyPRs = lambdaEff * 22;
    var monthlyEscaped = monthlyPRs * finalEscape;
    var monthlyBurn = monthlyEscaped * costPerBug;

    var rhoBadge = document.getElementById('rhoBadge');
    if (rho >= 0.98) {
      rhoBadge.textContent = 'ρ = ' + rho.toFixed(2) + ' // UNBOUNDED COLLAPSE';
      rhoBadge.style.color = 'var(--danger)';
    } else if (rho >= 0.78) {
      rhoBadge.textContent = 'ρ = ' + rho.toFixed(2) + ' // NONLINEAR KNEE';
      rhoBadge.style.color = 'var(--warn)';
    } else {
      rhoBadge.textContent = 'ρ = ' + rho.toFixed(2) + ' // LAMINAR FLOW';
      rhoBadge.style.color = 'var(--ok)';
    }

    document.getElementById('escapeBadge').textContent =
      'P(escape|PR) = ' + (finalEscape * 100).toFixed(2) + '%';
    document.getElementById('telEff').textContent = lambdaEff.toFixed(1) + ' PR/day (cap ' + reviewersCapacityPerDay.toFixed(1) + ')';
    document.getElementById('telWait').textContent = rho >= 0.995 ? '> 160 hrs (Stalled)' : waitHours.toFixed(1) + ' hrs';
    document.getElementById('telWip').textContent = Math.round(wip) + ' open PRs';
    document.getElementById('telBugs').textContent = monthlyEscaped.toFixed(2) + ' / mo';
    document.getElementById('telBurn').textContent = 'USD ' + Math.round(monthlyBurn).toLocaleString() + ' / mo';

    drawQueueChart(rho, waitHours, ca2, cs2, tauHours);
    drawEscapeChart(stages, baseDefectProb, coupling);
  }

  function drawQueueChart(rho, curWait, ca2, cs2, tau) {
    var svg = document.getElementById('svgQueue');
    var L = 42, R = 346, T = 14, B = 166;
    var W = R - L, H = B - T;
    var maxY = 72;

    var out = [];
    // Danger zone > 0.80
    var xWarn = L + 0.80 * W;
    out.push('<rect x="' + xWarn + '" y="' + T + '" width="' + (R - xWarn) + '" height="' + H + '" fill="var(--danger)" opacity="0.08"/>');

    for (var g = 0; g <= 4; g++) {
      var gy = T + (g / 4) * H;
      var yVal = Math.round(maxY * (1 - g / 4));
      out.push('<line x1="' + L + '" y1="' + gy + '" x2="' + R + '" y2="' + gy + '" stroke="var(--border)" stroke-dasharray="2,3" stroke-width="0.8"/>');
      out.push('<text x="' + (L - 6) + '" y="' + (gy + 3) + '" text-anchor="end" fill="var(--muted)" font-size="9.5">' + yVal + 'h</text>');
    }
    [0, 0.25, 0.5, 0.75, 1.0].forEach(function(rv) {
      var gx = L + rv * W;
      out.push('<line x1="' + gx + '" y1="' + T + '" x2="' + gx + '" y2="' + B + '" stroke="var(--border)" stroke-dasharray="2,3" stroke-width="0.8"/>');
      out.push('<text x="' + gx + '" y="' + (B + 14) + '" text-anchor="middle" fill="var(--muted)" font-size="9.5">' + rv.toFixed(2) + '</text>');
    });

    out.push('<line x1="' + L + '" y1="' + B + '" x2="' + R + '" y2="' + B + '" stroke="var(--fg)" stroke-width="1"/>');
    out.push('<line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + B + '" stroke="var(--fg)" stroke-width="1"/>');

    var pts = [];
    for (var r = 0.02; r <= 0.975; r += 0.015) {
      var w = (r / (1 - r)) * ((ca2 + cs2) / 2) * tau;
      var clamped = Math.min(maxY, w);
      var px = L + r * W;
      var py = B - (clamped / maxY) * H;
      pts.push(px.toFixed(1) + ',' + py.toFixed(1));
    }
    out.push('<polyline fill="none" stroke="var(--accent)" stroke-width="2" points="' + pts.join(' ') + '"/>');

    var cx = L + Math.min(0.985, rho) * W;
    var cy = B - (Math.min(maxY, curWait) / maxY) * H;
    var ptColor = rho >= 0.98 ? 'var(--danger)' : (rho >= 0.78 ? 'var(--warn)' : 'var(--ok)');
    out.push('<line x1="' + cx + '" y1="' + T + '" x2="' + cx + '" y2="' + B + '" stroke="' + ptColor + '" stroke-dasharray="3,2" stroke-width="1"/>');
    out.push('<circle cx="' + cx + '" cy="' + cy + '" r="4.5" fill="' + ptColor + '" stroke="var(--bg)" stroke-width="1.5"/>');
    out.push('<text x="' + (xWarn + 4) + '" y="' + (T + 11) + '" fill="var(--danger)" font-size="8.5">ρ &gt; 0.80 KNEE</text>');
    out.push('<text x="' + (L + W / 2) + '" y="191" text-anchor="middle" fill="var(--muted)" font-size="9.5">Utilization ρ = λ_eff / μ</text>');
    svg.innerHTML = out.join('');
  }

  function drawEscapeChart(stages, baseP, coupling) {
    var svg = document.getElementById('svgEscape');
    var L = 44, R = 346, T = 14, B = 166;
    var W = R - L, H = B - T;
    // Log10 scale from 0.01% (-4) to 100% (0)
    var minLog = -4, maxLog = 0;
    function yOf(p) {
      var lp = Math.max(minLog, Math.min(maxLog, Math.log10(Math.max(1e-5, p))));
      return B - ((lp - minLog) / (maxLog - minLog)) * H;
    }

    var out = [];
    [
      { p: 1.0, lbl: '100%' },
      { p: 0.1, lbl: '10%' },
      { p: 0.01, lbl: '1%' },
      { p: 0.001, lbl: '0.1%' },
      { p: 0.0001, lbl: '0.01%' }
    ].forEach(function(row) {
      var gy = yOf(row.p);
      out.push('<line x1="' + L + '" y1="' + gy + '" x2="' + R + '" y2="' + gy + '" stroke="var(--border)" stroke-dasharray="2,3" stroke-width="0.8"/>');
      out.push('<text x="' + (L - 5) + '" y="' + (gy + 3) + '" text-anchor="end" fill="var(--muted)" font-size="9">' + row.lbl + '</text>');
    });

    out.push('<line x1="' + L + '" y1="' + B + '" x2="' + R + '" y2="' + B + '" stroke="var(--fg)" stroke-width="1"/>');
    out.push('<line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + B + '" stroke="var(--fg)" stroke-width="1"/>');

    // Reference dashed line: correlated LLM-only path across same stage count
    var corrPts = [];
    var cp = baseP;
    for (var i = 0; i < stages.length; i++) {
      var rx = stages.length === 1 ? L : L + (i / (stages.length - 1)) * W;
      if (i > 0) cp = cp * (0.76 + 0.06 * coupling);
      corrPts.push(rx.toFixed(1) + ',' + yOf(cp).toFixed(1));
    }
    out.push('<polyline fill="none" stroke="var(--danger)" stroke-width="1.3" stroke-dasharray="4,3" points="' + corrPts.join(' ') + '"/>');

    var orthPts = [];
    stages.forEach(function(st, idx) {
      var sx = stages.length === 1 ? L : L + (idx / (stages.length - 1)) * W;
      var sy = yOf(st.p);
      orthPts.push(sx.toFixed(1) + ',' + sy.toFixed(1));
    });
    out.push('<polyline fill="none" stroke="var(--accent)" stroke-width="2.2" points="' + orthPts.join(' ') + '"/>');

    stages.forEach(function(st, idx) {
      var sx = stages.length === 1 ? L : L + (idx / (stages.length - 1)) * W;
      var sy = yOf(st.p);
      out.push('<rect x="' + (sx - 3) + '" y="' + (sy - 3) + '" width="6" height="6" fill="var(--accent)" stroke="var(--bg)" stroke-width="1"/>');
      out.push('<text x="' + sx + '" y="' + (B + 13) + '" text-anchor="middle" fill="var(--muted)" font-size="8.5">' + st.name + '</text>');
    });

    out.push('<text x="' + (R - 4) + '" y="' + (T + 11) + '" text-anchor="end" fill="var(--danger)" font-size="8.5">--- Correlated LLM-Only Baseline</text>');
    out.push('<text x="' + (R - 4) + '" y="' + (T + 22) + '" text-anchor="end" fill="var(--accent)" font-size="8.5">&#9632; Active Gate Pipeline</text>');
    svg.innerHTML = out.join('');
  }

  render();
})();
</script>
</body>
</html>
```

---

## 5. Complete Module Index

Each guide in this track focuses on a high-leverage engineering discipline that compounds in value the faster code is written:

<doc-cards cols="2">
<doc-card title="01 // Zero-Downtime Migrations & Refactors" icon="bolt" badge="Expand / Contract" href="./01-ZERO-DOWNTIME-MIGRATIONS-AND-LARGE-REFACTORS.md">

Strangler Fig vs Branch by Abstraction, the 5-phase Expand -> Dual-Write -> Backfill -> Shadow-Read Diff -> Contract playbook, PostgreSQL `lock_timeout` physics, mixed-version rolling pod safety, and making illegal states unrepresentable.

</doc-card>
<doc-card title="02 // Property Testing, DST & Chaos" icon="beaker" badge="Deterministic Sim" href="./02-BEYOND-UNIT-TESTS-PROPERTY-DST-AND-CHAOS.md">

Hermetic Testcontainers against real Postgres/Redis, Hypothesis / `fast-check` algebraic invariants & counterexample shrinking trees, FoundationDB/TigerBeetle seeded Deterministic Simulation Testing (DST), and Chaos Game Days.

</doc-card>
<doc-card title="03 // Scientific Debugging & Flamegraphs" icon="chart" badge="On-CPU vs Off-CPU" href="./03-SCIENTIFIC-DEBUGGING-AND-FLAMEGRAPH-MASTERY.md">

Information-theoretic binary-chop hypothesis debugging ($1\text{ bit}$ per probe), reading On-CPU vs `eBPF` Off-CPU wall-clock flamegraphs, diagnosing futex convoys, GC thrash, N+1 cascades, dominator heap diffs, and OTel critical paths.

</doc-card>
<doc-card title="04 // RFCs, ADRs, Staff Review & Postmortems" icon="shield" badge="Swiss-Cheese COE" href="./04-RFCS-ADRS-STAFF-CODE-REVIEW-AND-POSTMORTEMS.md">

Crisp 2-page RFCs with explicit Non-Goals & killed alternatives, immutable Git ADRs, the Staff+ Code Review pyramid, James Reason's Swiss-Cheese model, and Blameless Postmortems prioritizing mechanical guardrails over human memory.

</doc-card>
</doc-cards>
