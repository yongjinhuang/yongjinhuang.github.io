# Reading Code Across Time: Async Seams, Race Windows & Idempotency

> [!IMPORTANT] Mental Model Thesis
> Sequential lines on a screen masquerade as simultaneous truth, yet every `await` is a temporal fracture where the outside universe mutates out of lockstep with your local variables. Mature engineers read async code not top-to-bottom, but across spacetime—sealing race windows with atomic preconditions and taming retries with idempotency keys.

---

## 1. Every `await` Invalidates Everything You Just Read

Synchronous syntax lulls the human eye into a comforting lie: line 2 runs immediately after line 1 in a frozen world. Under the hood, an `await`, RPC call, or queue boundary suspends your coroutine and hands control back to a concurrent universe. By the time your continuation resumes 80 milliseconds later, every value cached in local memory is no longer a fact—it is a **stale rumor** from an expired epoch.

When AI coding agents generate payment, inventory, or quota handlers, they routinely write **Time-of-Check to Time-of-Use (TOCTOU)** traps. They read a row into application memory, await a network side effect, and write back a computed delta—papering over the chasm where two requests interleave.

```html preview title="Interactive Dual-Thread Spacetime Lamport Diagram (TOCTOU Race Explorer)"
<style>
  :root {
    --panel-bg: #f8fafc;
    --card-bg: #ffffff;
    --ink: #0f172a;
    --muted: #64748b;
    --line: #e2e8f0;
    --track: #cbd5e1;
    --danger: #e11d48;
    --danger-soft: rgba(225, 29, 72, 0.12);
    --safe: #059669;
    --safe-soft: rgba(5, 150, 105, 0.12);
    --warn: #d97706;
    --warn-soft: rgba(217, 119, 6, 0.13);
    --lock: #0284c7;
    --lock-soft: rgba(2, 132, 199, 0.12);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --panel-bg: #0b1120;
      --card-bg: #111827;
      --ink: #f1f5f9;
      --muted: #94a3b8;
      --line: #1e293b;
      --track: #334155;
      --danger: #fb7185;
      --danger-soft: rgba(251, 113, 133, 0.14);
      --safe: #34d399;
      --safe-soft: rgba(52, 211, 153, 0.14);
      --warn: #fbbf24;
      --warn-soft: rgba(251, 191, 36, 0.14);
      --lock: #38bdf8;
      --lock-soft: rgba(56, 189, 248, 0.14);
    }
  }
  :root[data-theme="dark"], .dark {
    --panel-bg: #0b1120;
    --card-bg: #111827;
    --ink: #f1f5f9;
    --muted: #94a3b8;
    --line: #1e293b;
    --track: #334155;
    --danger: #fb7185;
    --danger-soft: rgba(251, 113, 133, 0.14);
    --safe: #34d399;
    --safe-soft: rgba(52, 211, 153, 0.14);
    --warn: #fbbf24;
    --warn-soft: rgba(251, 191, 36, 0.14);
    --lock: #38bdf8;
    --lock-soft: rgba(56, 189, 248, 0.14);
  }

  body { padding: 4px; }

  .lamport-shell {
    background: var(--panel-bg);
    border: 1px solid var(--docs-border, var(--line));
    border-radius: 14px;
    padding: 14px 16px;
    color: var(--ink);
    font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .top-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 12px;
  }

  .mode-group {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 6px;
    background: var(--card-bg);
    padding: 4px;
    border-radius: 10px;
    border: 1px solid var(--docs-border, var(--line));
  }

  .mode-btn {
    border: none;
    background: transparent;
    color: var(--muted);
    font-size: 12px;
    font-weight: 650;
    padding: 6px 10px;
    border-radius: 7px;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .mode-btn:hover { color: var(--ink); }
  .mode-btn.active[data-mode="naive"] {
    background: var(--danger-soft);
    color: var(--danger);
    box-shadow: inset 0 0 0 1px var(--danger);
  }
  .mode-btn.active[data-mode="cas"] {
    background: var(--safe-soft);
    color: var(--safe);
    box-shadow: inset 0 0 0 1px var(--safe);
  }
  .mode-btn.active[data-mode="lock"] {
    background: var(--lock-soft);
    color: var(--lock);
    box-shadow: inset 0 0 0 1px var(--lock);
  }

  .play-btn {
    border: 1px solid var(--docs-border, var(--line));
    background: var(--card-bg);
    color: var(--ink);
    font-size: 12px;
    font-weight: 700;
    padding: 6px 12px;
    border-radius: 8px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: border-color 0.15s ease, transform 0.1s ease;
  }
  .play-btn:hover { border-color: var(--docs-accent, #6366f1); }
  .play-btn:active { transform: scale(0.98); }

  .slider-bar {
    display: flex;
    align-items: center;
    gap: 12px;
    background: var(--card-bg);
    border: 1px solid var(--docs-border, var(--line));
    border-radius: 10px;
    padding: 8px 12px;
    margin-bottom: 12px;
    font-size: 12.5px;
  }
  .slider-bar label {
    font-weight: 650;
    white-space: nowrap;
  }
  .slider-bar input[type="range"] {
    flex: 1;
    accent-color: var(--docs-accent, #6366f1);
    cursor: pointer;
  }
  .window-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 999px;
    white-space: nowrap;
  }
  .window-pill.overlap {
    background: var(--warn-soft);
    color: var(--warn);
  }
  .window-pill.serial {
    background: var(--safe-soft);
    color: var(--safe);
  }

  .diagram-frame {
    background: var(--card-bg);
    border: 1px solid var(--docs-border, var(--line));
    border-radius: 11px;
    padding: 8px 10px 4px;
    overflow-x: auto;
  }
  .diagram-frame svg {
    display: block;
    width: 100%;
    min-width: 580px;
    height: auto;
  }

  @keyframes dashFlow {
    to { stroke-dashoffset: -24; }
  }
  .causal-animated {
    stroke-dasharray: 6 6;
    animation: dashFlow 0.85s linear infinite;
  }

  .ledger-strip {
    margin-top: 11px;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }
  @media (max-width: 620px) {
    .ledger-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .stat-cell {
    background: var(--card-bg);
    border: 1px solid var(--docs-border, var(--line));
    border-radius: 9px;
    padding: 8px 10px;
  }
  .stat-label {
    font-size: 10.5px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
    font-weight: 650;
  }
  .stat-val {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 14px;
    font-weight: 800;
    margin-top: 2px;
  }
  .verdict-banner {
    margin-top: 9px;
    padding: 8px 12px;
    border-radius: 9px;
    font-size: 12.5px;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .verdict-banner.bad {
    background: var(--danger-soft);
    color: var(--danger);
    border: 1px solid var(--danger);
  }
  .verdict-banner.good {
    background: var(--safe-soft);
    color: var(--safe);
    border: 1px solid var(--safe);
  }
</style>

<div class="lamport-shell">
  <div class="top-controls">
    <div class="mode-group" role="tablist" aria-label="Concurrency Control Strategy">
      <button type="button" class="mode-btn active" data-mode="naive">Naive Check-Then-Act</button>
      <button type="button" class="mode-btn" data-mode="cas">Atomic CAS Claim (v1 -> v2)</button>
      <button type="button" class="mode-btn" data-mode="lock">Row Lock (FOR UPDATE)</button>
    </div>
    <button type="button" class="play-btn" id="sweepBtn">&#9654; Sweep Spacetime</button>
  </div>

  <div class="slider-bar">
    <label for="offsetRange">Request B Arrival (&Delta;t):</label>
    <input type="range" id="offsetRange" min="20" max="380" step="10" value="90" />
    <span id="offsetLabel" class="window-pill overlap">&Delta;t = +90ms (Inside await Window)</span>
  </div>

  <div class="diagram-frame">
    <svg id="lamportSvg" viewBox="0 0 740 246" aria-label="Dual-thread Lamport spacetime diagram"></svg>
  </div>

  <div class="ledger-strip">
    <div class="stat-cell">
      <div class="stat-label">Initial Vault</div>
      <div class="stat-val">$100</div>
    </div>
    <div class="stat-cell">
      <div class="stat-label">Gateway Paid Out</div>
      <div class="stat-val" id="paidVal">$200</div>
    </div>
    <div class="stat-cell">
      <div class="stat-label">DB Final Balance</div>
      <div class="stat-val" id="dbVal">$0</div>
    </div>
    <div class="stat-cell">
      <div class="stat-label">Conservation Law</div>
      <div class="stat-val" id="invVal">-$100 LEAK</div>
    </div>
  </div>

  <div class="verdict-banner bad" id="verdictBox">
    <span id="verdictText">RACE TRIGGERED: Request B reads stale $100 while Request A is suspended at await gateway.payout(). Both disburse $100!</span>
  </div>
</div>

<script>
(function() {
  var svg = document.getElementById('lamportSvg');
  var offsetRange = document.getElementById('offsetRange');
  var offsetLabel = document.getElementById('offsetLabel');
  var paidVal = document.getElementById('paidVal');
  var dbVal = document.getElementById('dbVal');
  var invVal = document.getElementById('invVal');
  var verdictBox = document.getElementById('verdictBox');
  var verdictText = document.getElementById('verdictText');
  var sweepBtn = document.getElementById('sweepBtn');
  var modeBtns = document.querySelectorAll('.mode-btn');

  var mode = 'naive';
  var sweepX = null;
  var animId = 0;

  // Timeline x mapping: 130..710 represents t = 0..580ms
  var X0 = 135;
  var Y_A = 46;
  var Y_DB = 112;
  var Y_GW = 166;
  var Y_B = 216;

  // Request A fixed events (ms)
  var A_READ = 30;
  var A_COMMIT = 260; // end of await in naive, or claim at start in CAS

  function tx(ms) { return X0 + ms * 0.98; }

  function render() {
    var dt = Number(offsetRange.value);
    var inWindow = dt < A_COMMIT;

    if (inWindow) {
      offsetLabel.textContent = 'Δt = +' + dt + 'ms (Inside await Window)';
      offsetLabel.className = 'window-pill overlap';
    } else {
      offsetLabel.textContent = 'Δt = +' + dt + 'ms (After A Commits)';
      offsetLabel.className = 'window-pill serial';
    }

    var cs = getComputedStyle(document.documentElement);
    var ink = cs.getPropertyValue('--ink').trim() || '#0f172a';
    var muted = cs.getPropertyValue('--muted').trim() || '#64748b';
    var track = cs.getPropertyValue('--track').trim() || '#94a3b8';
    var danger = cs.getPropertyValue('--danger').trim() || '#e11d48';
    var safe = cs.getPropertyValue('--safe').trim() || '#059669';
    var warn = cs.getPropertyValue('--warn').trim() || '#d97706';
    var lockCol = cs.getPropertyValue('--lock').trim() || '#0284c7';

    var parts = [];
    parts.push('<defs>');
    parts.push('<marker id="arrDanger" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="' + danger + '"/></marker>');
    parts.push('<marker id="arrSafe" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="' + safe + '"/></marker>');
    parts.push('<marker id="arrLock" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="' + lockCol + '"/></marker>');
    parts.push('</defs>');

    // Suspension window highlight
    var winStart = tx(A_READ);
    var winEnd = tx(A_COMMIT);
    var winColor = (mode === 'naive' && inWindow) ? 'rgba(225,29,72,0.11)' : 'rgba(217,119,6,0.09)';
    var winStroke = (mode === 'naive' && inWindow) ? danger : warn;
    parts.push('<rect x="' + winStart + '" y="16" width="' + (winEnd - winStart) + '" height="216" rx="6" fill="' + winColor + '" stroke="' + winStroke + '" stroke-dasharray="4 4" stroke-width="1"/>');
    parts.push('<text x="' + ((winStart + winEnd) / 2) + '" y="29" text-anchor="middle" font-size="10" font-weight="700" fill="' + winStroke + '">AWAIT SUSPENSION WINDOW (230ms)</text>');

    // Worldlines
    var tracks = [
      { y: Y_A, label: 'Request A', sub: 'Withdraw $100' },
      { y: Y_DB, label: 'Ledger DB', sub: 'balance, ver' },
      { y: Y_GW, label: 'Gateway I/O', sub: 'await payout()' },
      { y: Y_B, label: 'Request B', sub: 'Withdraw $100' }
    ];
    for (var i = 0; i < tracks.length; i++) {
      var tr = tracks[i];
      parts.push('<text x="8" y="' + (tr.y - 3) + '" font-size="11.5" font-weight="700" fill="' + ink + '">' + tr.label + '</text>');
      parts.push('<text x="8" y="' + (tr.y + 11) + '" font-size="9.5" fill="' + muted + '">' + tr.sub + '</text>');
      parts.push('<line x1="' + X0 + '" y1="' + tr.y + '" x2="722" y2="' + tr.y + '" stroke="' + track + '" stroke-width="1.5"/>');
    }

    if (mode === 'naive') {
      // Request A: READ $100 -> await GW -> WRITE $0
      var ax1 = tx(A_READ), axGw = tx(135), ax2 = tx(A_COMMIT);
      parts.push('<line x1="' + ax1 + '" y1="' + Y_DB + '" x2="' + (ax1 + 14) + '" y2="' + Y_A + '" stroke="' + safe + '" stroke-width="2" marker-end="url(#arrSafe)"/>');
      parts.push('<line x1="' + (ax1 + 24) + '" y1="' + Y_A + '" x2="' + axGw + '" y2="' + Y_GW + '" stroke="' + warn + '" stroke-width="1.8" class="causal-animated"/>');
      parts.push('<line x1="' + axGw + '" y1="' + Y_GW + '" x2="' + (ax2 - 14) + '" y2="' + Y_A + '" stroke="' + warn + '" stroke-width="1.8"/>');
      parts.push('<line x1="' + ax2 + '" y1="' + Y_A + '" x2="' + (ax2 + 12) + '" y2="' + Y_DB + '" stroke="' + safe + '" stroke-width="2" marker-end="url(#arrSafe)"/>');
      parts.push('<circle cx="' + ax1 + '" cy="' + Y_A + '" r="4.5" fill="' + safe + '"/>');
      parts.push('<text x="' + ax1 + '" y="' + (Y_A - 9) + '" font-size="10" font-weight="700" fill="' + ink + '">READ $100</text>');
      parts.push('<circle cx="' + axGw + '" cy="' + Y_GW + '" r="4.5" fill="' + warn + '"/>');
      parts.push('<text x="' + axGw + '" y="' + (Y_GW - 8) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + warn + '">PAY $100</text>');
      parts.push('<circle cx="' + ax2 + '" cy="' + Y_A + '" r="4.5" fill="' + safe + '"/>');
      parts.push('<text x="' + (ax2 + 4) + '" y="' + (Y_A - 9) + '" font-size="10" font-weight="700" fill="' + ink + '">WRITE $0</text>');

      // Request B at A_READ + dt
      var bRead = A_READ + dt;
      var bx1 = tx(bRead);
      if (inWindow) {
        // Race! B also reads stale $100, calls GW, overwrites $0
        var bxGw = tx(bRead + 105);
        var bx2 = tx(bRead + 215);
        parts.push('<line x1="' + bx1 + '" y1="' + Y_DB + '" x2="' + (bx1 + 14) + '" y2="' + Y_B + '" stroke="' + danger + '" stroke-width="2.2" class="causal-animated" marker-end="url(#arrDanger)"/>');
        parts.push('<line x1="' + (bx1 + 22) + '" y1="' + Y_B + '" x2="' + bxGw + '" y2="' + Y_GW + '" stroke="' + danger + '" stroke-width="2.2" class="causal-animated" marker-end="url(#arrDanger)"/>');
        parts.push('<line x1="' + bxGw + '" y1="' + Y_GW + '" x2="' + (bx2 - 12) + '" y2="' + Y_B + '" stroke="' + danger + '" stroke-width="2"/>');
        parts.push('<line x1="' + bx2 + '" y1="' + Y_B + '" x2="' + (bx2 + 12) + '" y2="' + Y_DB + '" stroke="' + danger + '" stroke-width="2.2" marker-end="url(#arrDanger)"/>');
        parts.push('<circle cx="' + bx1 + '" cy="' + Y_B + '" r="5" fill="' + danger + '"/>');
        parts.push('<text x="' + bx1 + '" y="' + (Y_B + 17) + '" font-size="10" font-weight="700" fill="' + danger + '">READ STALE $100!</text>');
        parts.push('<circle cx="' + bxGw + '" cy="' + Y_GW + '" r="5" fill="' + danger + '"/>');
        parts.push('<text x="' + (bxGw + 8) + '" y="' + (Y_GW + 14) + '" font-size="9.5" font-weight="800" fill="' + danger + '">2nd PAY $100!</text>');
        parts.push('<circle cx="' + bx2 + '" cy="' + Y_B + '" r="5" fill="' + danger + '"/>');
        parts.push('<text x="' + bx2 + '" y="' + (Y_B + 17) + '" font-size="10" font-weight="700" fill="' + danger + '">CLOBBER $0</text>');

        paidVal.textContent = '$200';
        paidVal.style.color = danger;
        dbVal.textContent = '$0';
        invVal.textContent = '-$100 LEAK';
        invVal.style.color = danger;
        verdictBox.className = 'verdict-banner bad';
        verdictText.textContent = 'TOCTOU DOUBLE-SPEND: Request B reads stale $100 inside A\'s await seam. Gateway pays $200 from a $100 balance!';
      } else {
        // Arrived after A wrote $0
        parts.push('<line x1="' + bx1 + '" y1="' + Y_DB + '" x2="' + (bx1 + 14) + '" y2="' + Y_B + '" stroke="' + safe + '" stroke-width="2" marker-end="url(#arrSafe)"/>');
        parts.push('<circle cx="' + (bx1 + 14) + '" cy="' + Y_B + '" r="4.5" fill="' + safe + '"/>');
        parts.push('<text x="' + bx1 + '" y="' + (Y_B + 17) + '" font-size="10" font-weight="700" fill="' + safe + '">READ $0 -> REJECT (409)</text>');

        paidVal.textContent = '$100';
        paidVal.style.color = safe;
        dbVal.textContent = '$0';
        invVal.textContent = 'HOLDING (LUCK)';
        invVal.style.color = warn;
        verdictBox.className = 'verdict-banner good';
        verdictText.textContent = 'LUCKY TIMING ONLY: Request B arrived after A committed, so it saw $0. Drag Δt left (< 260ms) to expose the latent bug!';
      }
    } else if (mode === 'cas') {
      // Atomic CAS Claim BEFORE await: UPDATE ledger SET bal=bal-100, ver=2 WHERE ver=1 AND bal>=100
      var cAx = tx(A_READ);
      var cGw = tx(150);
      parts.push('<line x1="' + cAx + '" y1="' + Y_A + '" x2="' + (cAx + 10) + '" y2="' + Y_DB + '" stroke="' + safe + '" stroke-width="2.2" marker-end="url(#arrSafe)"/>');
      parts.push('<circle cx="' + (cAx + 10) + '" cy="' + Y_DB + '" r="5" fill="' + safe + '"/>');
      parts.push('<text x="' + (cAx + 16) + '" y="' + (Y_DB - 8) + '" font-size="9.5" font-weight="800" fill="' + safe + '">CLAIM $100 (v1->v2)</text>');
      parts.push('<line x1="' + (cAx + 20) + '" y1="' + Y_A + '" x2="' + cGw + '" y2="' + Y_GW + '" stroke="' + safe + '" stroke-width="1.8" class="causal-animated" marker-end="url(#arrSafe)"/>');
      parts.push('<circle cx="' + cGw + '" cy="' + Y_GW + '" r="4.5" fill="' + safe + '"/>');
      parts.push('<text x="' + cGw + '" y="' + (Y_GW - 8) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + safe + '">PAY $100 (key=A)</text>');

      var cBx = tx(A_READ + dt);
      parts.push('<line x1="' + cBx + '" y1="' + Y_B + '" x2="' + (cBx + 12) + '" y2="' + Y_DB + '" stroke="' + lockCol + '" stroke-width="2" marker-end="url(#arrLock)"/>');
      parts.push('<line x1="' + (cBx + 14) + '" y1="' + Y_DB + '" x2="' + (cBx + 28) + '" y2="' + Y_B + '" stroke="' + safe + '" stroke-width="2" marker-end="url(#arrSafe)"/>');
      parts.push('<circle cx="' + (cBx + 28) + '" cy="' + Y_B + '" r="5" fill="' + safe + '"/>');
      parts.push('<text x="' + cBx + '" y="' + (Y_B + 17) + '" font-size="10" font-weight="700" fill="' + safe + '">0 ROWS (bal=0, v2) -> ABORT</text>');

      paidVal.textContent = '$100';
      paidVal.style.color = safe;
      dbVal.textContent = '$0 (v2)';
      invVal.textContent = 'PRESERVED';
      invVal.style.color = safe;
      verdictBox.className = 'verdict-banner good';
      verdictText.textContent = 'INVARIANT SEALED: Atomic claim reserves funds & bumps v1->v2 BEFORE await. Request B fails precondition at any Δt!';
    } else {
      // Pessimistic Lock: SELECT ... FOR UPDATE holds lock across transaction; B blocks until A commits
      var lAx = tx(A_READ);
      var lEnd = tx(A_COMMIT);
      var lGw = tx(145);
      parts.push('<rect x="' + lAx + '" y="' + (Y_DB - 6) + '" width="' + (lEnd - lAx) + '" height="12" rx="4" fill="' + lockCol + '" fill-opacity="0.28" stroke="' + lockCol + '" stroke-width="1.2"/>');
      parts.push('<text x="' + ((lAx + lEnd) / 2) + '" y="' + (Y_DB - 10) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + lockCol + '">ROW LOCK HELD BY A</text>');
      parts.push('<line x1="' + (lAx + 18) + '" y1="' + Y_A + '" x2="' + lGw + '" y2="' + Y_GW + '" stroke="' + lockCol + '" stroke-width="1.8" marker-end="url(#arrLock)"/>');
      parts.push('<circle cx="' + lGw + '" cy="' + Y_GW + '" r="4.5" fill="' + lockCol + '"/>');

      var bArr = A_READ + dt;
      var lBx = tx(bArr);
      if (inWindow) {
        parts.push('<line x1="' + lBx + '" y1="' + Y_B + '" x2="' + lEnd + '" y2="' + Y_B + '" stroke="' + lockCol + '" stroke-width="3" stroke-dasharray="4 3"/>');
        parts.push('<text x="' + ((lBx + lEnd) / 2) + '" y="' + (Y_B - 8) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + lockCol + '">BLOCKED ON LOCK</text>');
        parts.push('<line x1="' + lEnd + '" y1="' + Y_DB + '" x2="' + (lEnd + 16) + '" y2="' + Y_B + '" stroke="' + safe + '" stroke-width="2" marker-end="url(#arrSafe)"/>');
        parts.push('<circle cx="' + (lEnd + 16) + '" cy="' + Y_B + '" r="4.5" fill="' + safe + '"/>');
        parts.push('<text x="' + (lEnd + 6) + '" y="' + (Y_B + 17) + '" font-size="10" font-weight="700" fill="' + safe + '">WAKE -> READ $0 -> REJECT</text>');
      } else {
        parts.push('<line x1="' + lBx + '" y1="' + Y_DB + '" x2="' + (lBx + 14) + '" y2="' + Y_B + '" stroke="' + safe + '" stroke-width="2" marker-end="url(#arrSafe)"/>');
        parts.push('<circle cx="' + (lBx + 14) + '" cy="' + Y_B + '" r="4.5" fill="' + safe + '"/>');
        parts.push('<text x="' + lBx + '" y="' + (Y_B + 17) + '" font-size="10" font-weight="700" fill="' + safe + '">READ $0 -> REJECT</text>');
      }

      paidVal.textContent = '$100';
      paidVal.style.color = safe;
      dbVal.textContent = '$0';
      invVal.textContent = 'SERIALIZED';
      invVal.style.color = lockCol;
      verdictBox.className = 'verdict-banner good';
      verdictText.textContent = 'SERIALIZED (WATCH CONTENTION): Row lock prevents double-spend, though holding DB locks across slow HTTP awaits can exhaust pools!';
    }

    if (sweepX !== null) {
      parts.push('<line x1="' + sweepX + '" y1="14" x2="' + sweepX + '" y2="234" stroke="' + ink + '" stroke-width="2" stroke-dasharray="3 3"/>');
    }

    svg.innerHTML = parts.join('');
  }

  for (var i = 0; i < modeBtns.length; i++) {
    modeBtns[i].addEventListener('click', function() {
      for (var j = 0; j < modeBtns.length; j++) modeBtns[j].classList.remove('active');
      this.classList.add('active');
      mode = this.getAttribute('data-mode');
      render();
    });
  }

  offsetRange.addEventListener('input', render);

  sweepBtn.addEventListener('click', function() {
    if (animId) cancelAnimationFrame(animId);
    sweepX = X0;
    function step() {
      sweepX += 4.8;
      if (sweepX > 720) {
        sweepX = null;
        render();
        return;
      }
      render();
      animId = requestAnimationFrame(step);
    }
    animId = requestAnimationFrame(step);
  });

  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'docs-host-theme') setTimeout(render, 20);
  });

  render();
})();
</script>
```

<tabs>
<tab title="Surface Syntax Illusion (TOCTOU Trap)">

```ts
// Looks clean in single-threaded unit tests; bleeds money under concurrency
const acct = await db.account.findUnique({ where: { id } });
if (acct.balance < amount) throw new InsufficientFundsError();

await gateway.payout({ accountId: id, amount }); // <-- 230ms universe mutation seam!
await db.account.update({ where: { id }, data: { balance: acct.balance - amount } });
```

</tab>
<tab title="Underlying Invariant Reality (Atomic Claim + Idempotency)">

```ts
// 1. Reify intent & atomically claim balance BEFORE crossing any network seam
const claimed = await db.$executeRaw`
  UPDATE accounts SET balance = balance - ${amount}, version = version + 1
  WHERE id = ${id} AND balance >= ${amount}`;
if (claimed === 0) throw new InsufficientFundsError();

// 2. External side effect carries a deterministic idempotency key for safe replay
await gateway.payout({ accountId: id, amount, idempotencyKey: withdrawalId });
```

</tab>
</tabs>

---

## 2. Spacetime Suspension & Fencing Across Concurrent Actors

Peel back any `async` function and you discover a state machine split into continuation frames at every `await`. Holding a database row lock across a slow external HTTP gateway prevents the double-spend, yet it introduces a metastable failure mode: one sluggish downstream API stalls your connection pool until the entire service grinds to a halt.

The canonical pattern decouples **fast database state reservation** from **slow external I/O**. First, atomically transition the ledger into a `RESERVED` state (see [State Space Explosion & Impossible States](./02-STATE-SPACE-EXPLOSION-AND-IMPOSSIBLE-STATES.md)); second, invoke the external boundary with a deterministic `Idempotency-Key` and monotonic fencing token; third, finalize or compensate.

```html preview title="Spacetime Suspension & Fencing Across Concurrent Actors"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Spacetime Suspension &amp; Fencing Across Concurrent Actors</title>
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
      --motion-total: 4480ms;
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
      max-width: 1036px;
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
    svg { display: block; width: 100%; min-width: 1036px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Mental Model</p>
    <h1>Spacetime Suspension &amp; Fencing Across Concurrent Actors</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1036 880" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-time-ordering-and-failure-at-ever-0-title 03-time-ordering-and-failure-at-ever-0-desc">
        <title id="03-time-ordering-and-failure-at-ever-0-title">Spacetime Suspension &amp; Fencing Across Concurrent Actors</title>
        <desc id="03-time-ordering-and-failure-at-ever-0-desc">Sequence diagram for 2. Spacetime Suspension &amp; Fencing Across Concurrent Actors illustrating relationships across Client / Retry Worker, Handler A, Concurrent Handler B, Ledger DB Single Source of Truth and 1 related com</desc>
        <defs>
          <pattern id="03-time-ordering-and-failure-at-ever-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-time-ordering-and-failure-at-ever-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-time-ordering-and-failure-at-ever-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-time-ordering-and-failure-at-ever-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-time-ordering-and-failure-at-ever-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-time-ordering-and-failure-at-ever-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="130" y1="108" x2="130" y2="804" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="330" y1="108" x2="330" y2="804" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="526" y1="108" x2="526" y2="804" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="724" y1="108" x2="724" y2="804" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="908" y1="108" x2="908" y2="804" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="90" y="132" width="858" height="640" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="90" y="132" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="112" y="143" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">CRITIC</text>
        <rect class="dd-zone" x="90" y="164" width="858" height="608" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="90" y="164" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="112" y="175" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">PAR</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Client / Retry Worker to Handler A">
          <line class="dd-line-link" x1="130" y1="216" x2="330" y2="216" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow-link)"/>
          <rect class="dd-mask" x="168" y="197" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="230" y="206" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /WITHDRAW ($10…</text>
          <line class="dd-line-muted" x1="330" y1="264" x2="724" y2="264" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow)"/>
          <rect class="dd-mask" x="366" y="245" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="428" y="254" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPDATE BALANCE = BA…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Ledger DB Single Source of Truth to Handler A">
          <line class="dd-line-muted" x1="724" y1="312" x2="330" y2="312" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow)"/>
          <rect class="dd-mask" x="366" y="293" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="428" y="302" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1 ROW CLAIMED (FENC…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Ledger DB Single Source of Truth to Handler A">
          <line class="dd-line-muted" x1="724" y1="360" x2="330" y2="360" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow)"/>
          <rect class="dd-mask" x="366" y="341" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="428" y="350" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">0 ROWS MATCHED -&gt; A…</text>
          <line class="dd-line-muted" x1="330" y1="408" x2="908" y2="408" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow)"/>
          <rect class="dd-mask" x="370" y="389" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="428" y="398" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AWAIT PAYOUT($100,…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Concurrent Handler B to Ledger DB Single Source of Truth">
          <line class="dd-line-muted" x1="526" y1="456" x2="724" y2="456" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow)"/>
          <rect class="dd-mask" x="563" y="437" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="625" y="446" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPDATE BALANCE = BA…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Ledger DB Single Source of Truth to Concurrent Handler B">
          <line class="dd-line-muted" x1="724" y1="504" x2="526" y2="504" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow)"/>
          <rect class="dd-mask" x="563" y="485" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="625" y="494" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">0 ROWS MATCHED (BAL…</text>
          <line class="dd-line-muted" x1="908" y1="552" x2="330" y2="552" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow)"/>
          <rect class="dd-mask" x="366" y="533" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="428" y="542" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">504 GATEWAY TIMEOUT…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Client / Retry Worker to Handler A">
          <line class="dd-line-link" x1="130" y1="600" x2="330" y2="600" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow-link)"/>
          <rect class="dd-mask" x="168" y="581" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="230" y="590" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUTOMATIC RETRY POS…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Handler A to External Gateway">
          <line class="dd-line-muted" x1="330" y1="648" x2="908" y2="648" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow)"/>
          <rect class="dd-mask" x="366" y="629" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="428" y="638" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REPLAY PAYOUT($100,…</text>
          <line class="dd-line-muted" x1="908" y1="696" x2="330" y2="696" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow)"/>
          <rect class="dd-mask" x="366" y="677" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="428" y="686" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">200 OK (DEDUPLICATE…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Handler A to Ledger DB Single Source of Truth">
          <line class="dd-line-accent" x1="330" y1="744" x2="724" y2="744" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow-accent)"/>
          <rect class="dd-mask" x="370" y="725" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="428" y="734" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MARK CLAIM TX_91 =…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="180" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="130" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client / Retry Worker</text>
        <rect class="dd-mask" x="260" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="260" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="268" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="284" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="330" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Handler A</text>
        <rect class="dd-mask" x="440" y="32" width="172" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="440" y="32" width="172" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="448" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="462" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="526" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Concurrent Handler B</text>
        <rect class="dd-mask" x="652" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="652" y="32" width="144" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="660" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="674" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
        <text class="dd-txt-ink" x="724" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger DB Single</text>
        <text class="dd-txt-ink" x="724" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Source of Truth</text>
        <rect class="dd-mask" x="836" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-external" x="836" y="32" width="144" height="76" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <rect class="dd-tag-soft" x="844" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="860" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="908" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">External Gateway</text>
        <line class="dd-rule" x1="40" y1="828" x2="996" y2="828" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="844" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="860" x2="68" y2="860" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="863" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="860" x2="212" y2="860" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="863" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="860" x2="352" y2="860" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-time-ordering-and-failure-at-ever-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="863" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

---

## 3. The Three-Outcome Network Fallacy

Local function calls boil down to two outcomes: they return a value or throw an exception. Distributed network calls introduce an irreducible third state—**Ambiguous Timeout**—where the packet crossed the wire, mutated remote state, and vanished on the return trip.

```html preview title="The Three-Outcome Network Fallacy"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Three-Outcome Network Fallacy</title>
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
    <p class="eyebrow">FIGURE 1 · DISTRIBUTED FAILURE SEAMS</p>
    <h1>The Three-Outcome Network Fallacy</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="three-outcome-network-title three-outcome-network-desc">
        <title id="three-outcome-network-title">The Three-Outcome Network Fallacy</title>
        <desc id="three-outcome-network-desc">Shows how distributed calls add an ambiguous 504 timeout state beyond success and refusal, resolved safely by idempotency keys and a deduplicating ledger.</desc>
        <defs>
          <pattern id="three-outcome-network-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="three-outcome-network-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="three-outcome-network-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="three-outcome-network-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="three-outcome-network-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#three-outcome-network-dots)" opacity="0.55"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Caller boundary attaching idempotency key">
        <rect class="dd-mask" x="24" y="132" width="172" height="80" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="24" y="132" width="172" height="80" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.1"/>
        <rect class="dd-tag-soft" x="144" y="138" width="44" height="13" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="166.0" y="147.5" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">CALLER</text>
        <text class="dd-txt-ink" x="110" y="174" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Caller Boundary</text>
        <text class="dd-txt-muted" x="110" y="188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Idempotency-Key: k_42</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Definite success and refusal outcomes">
        <rect class="dd-zone" x="304" y="24" width="320" height="276" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.9"/>
        <rect class="dd-mask" x="316" y="28" width="164" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="398" y="37" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">THREE DISTRIBUTED OUTCOMES</text>
        <path class="dd-line-muted" d="M 196,148 H 228 Q 236,148 236,140 V 96 Q 236,88 244,88 H 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#three-outcome-network-arrow)"/>
        <line class="dd-line-muted" x1="196" y1="172" x2="324" y2="172" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#three-outcome-network-arrow)"/>
        <rect class="dd-mask" x="324" y="56" width="280" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="324" y="56" width="280" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
        <rect class="dd-tag-ink" x="568" y="62" width="28" height="13" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="582.0" y="71.5" fill="#2d3142" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">200</text>
        <text class="dd-txt-ink" x="464" y="90" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Definite Success (200)</text>
        <text class="dd-txt-muted" x="464" y="104" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Remote committed + Ack arrived</text>
        <rect class="dd-mask" x="324" y="140" width="280" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-optional" x="324" y="140" width="280" height="64" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.1" stroke-dasharray="4,3"/>
        <rect class="dd-tag-soft" x="568" y="146" width="28" height="13" rx="2" fill="none" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="582.0" y="155.5" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">4XX</text>
        <text class="dd-txt-ink" x="464" y="174" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Definite Refusal (4xx)</text>
        <text class="dd-txt-muted" x="464" y="188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Remote untouched + Safe to abort</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Ambiguous timeout with dropped acknowledgement">
        <path class="dd-line-accent" d="M 196,196 H 228 Q 236,196 236,204 V 248 Q 236,256 244,256 H 324" fill="none" stroke="#bf4520" stroke-width="1.1" stroke-dasharray="4,3" marker-end="url(#three-outcome-network-arrow-accent)"/>
        <rect class="dd-mask" x="244" y="268" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="272" y="277" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACK LOST</text>
        <rect class="dd-mask" x="324" y="224" width="280" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="324" y="224" width="280" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.4"/>
        <rect class="dd-tag-focal" x="568" y="230" width="28" height="13" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="582.0" y="239.5" fill="#bf4520" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">504</text>
        <text class="dd-txt-accent" x="464" y="258" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Ambiguous Timeout (504)</text>
        <text class="dd-txt-muted" x="464" y="272" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Remote committed · Ack dropped</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Safe deduplicated retry into idempotent ledger">
        <path class="dd-line-link" d="M 604,256 H 828 Q 836,256 836,248 V 212" fill="none" stroke="#2e5aa8" stroke-width="1.5" marker-end="url(#three-outcome-network-arrow-link)"/>
        <rect class="dd-mask" x="686" y="234" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="720" y="243" fill="#2e5aa8" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SAFE RETRY</text>
        <rect class="dd-mask" x="736" y="132" width="200" height="80" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="736" y="132" width="200" height="80" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <rect class="dd-tag-muted" x="884" y="138" width="44" height="13" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="906.0" y="147.5" fill="#4f5d75" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">LEDGER</text>
        <text class="dd-txt-ink" x="836" y="164" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Idempotent Ledger</text>
        <text class="dd-txt-muted" x="836" y="178" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">f(f(x)) = f(x)</text>
        <text class="dd-txt-soft" x="836" y="191" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Replays return cached receipt</text>
        </g>
        <line class="dd-rule" x1="24" y1="316" x2="936" y2="316" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="24" y="336" fill="#5a6580" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">LEGEND</text>
        <rect class="dd-box-input" x="92" y="327" width="16" height="12" rx="3" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="114" y="336" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Caller w/ key</text>
        <rect class="dd-box-focal" x="210" y="327" width="16" height="12" rx="3" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="232" y="336" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Ambiguous timeout state</text>
        <rect class="dd-box-store" x="384" y="327" width="16" height="12" rx="3" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="406" y="336" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Idempotent ledger</text>
        <line class="dd-line-accent" x1="522" y1="333" x2="542" y2="333" stroke="#bf4520" stroke-width="1.3" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="548" y="336" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Dropped acknowledgement</text>
        <line class="dd-line-link" x1="700" y1="333" x2="720" y2="333" stroke="#2e5aa8" stroke-width="1.3"/>
        <text class="dd-txt-muted" x="726" y="336" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Deduplicated retry</text>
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

Because network partitions make *exactly-once delivery* physically impossible across distinct machines, production reliability boils down to **at-least-once delivery paired with idempotent receivers**.

| Async Seam Pathology | Naive Leaky Abstraction | Structural Invariant Cure |
| :--- | :--- | :--- |
| **TOCTOU Race Window** | `if (bal >= x) { await io(); set(bal - x); }` | Push precondition into an atomic SQL `UPDATE ... WHERE` or CAS claim before `await`. |
| **Ambiguous Timeout** | Catching `ETIMEDOUT` and firing a fresh mutation UUID | Mint the `Idempotency-Key` at the edge of user intent and persist it across every retry. |
| **Out-of-Order Webhooks** | Blindly applying `invoice.created` after `invoice.paid` | Design updates to **commute** (CRDT/max-version) or reject stale events via monotonic sequence numbers. |
| **Thundering Herd Retry** | Immediate tight `for` retry loops on 503 errors | Exponential backoff with full jitter, concurrency budgets, and explicit caller **backpressure**. |

---

## 4. Four Temporal Rules for Post-Syntax Engineers

<cards cols="2">
<card title="Distrust Pre-Await Reads" icon="clock" badge="Rule 01">

Treat every variable read before an `await` as potentially invalidated. Either re-verify with a Compare-And-Swap version check or execute the state claim atomically inside the single source of truth.

</card>
<card title="Mint Keys at Birth of Intent" icon="shield" badge="Rule 02">

Generating a random `crypto.randomUUID()` *inside* a retry loop defeats idempotency completely. Derive deterministic keys from the business entity (`orderId + step`) so replays collapse cleanly.

</card>
<card title="Make Handlers Commute" icon="bolt" badge="Rule 03">

Queues reorder packets and deliver duplicates. Prefer state-setting assertions with version guards (`SET status = 'PAID' WHERE seq < 14`) over blind increments (`balance += 10`).

</card>
<card title="Next: Audit AI PRs in 60s" icon="sparkles" href="./04-AUDITING-AI-DIFFS-BY-STRUCTURAL-LENSES.md">

Turn boundary, state, time, and blast-radius invariants into a repeatable four-pass X-ray protocol for reviewing AI-generated pull requests.

</card>
</cards>
