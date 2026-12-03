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

```mermaid
sequenceDiagram
  autonumber
  participant C as Client / Retry Worker
  participant W1 as Handler A
  participant W2 as Concurrent Handler B
  participant DB as Ledger DB Single Source of Truth
  participant GW as External Gateway

  C->>W1: POST /withdraw ($100, key=tx_91)
  critical Atomic Claim Before Network Seam
    W1->>DB: UPDATE balance = balance - 100, ver = 2 WHERE ver = 1 AND balance >= 100
    DB-->>W1: 1 row claimed (fencing token ver = 2)
  option Precondition Failed
    DB-->>W1: 0 rows matched -> Abort 409
  end

  par Universe Mutates During await Suspension
    W1->>GW: await payout($100, Idempotency-Key: tx_91)
  and Concurrent Contender Arrives Mid-Flight
    W2->>DB: UPDATE balance = balance - 100 WHERE balance >= 100
    DB-->>W2: 0 rows matched (balance is already 0)
  end

  GW-->>W1: 504 Gateway Timeout (Ack Lost in Transit!)
  C->>W1: Automatic Retry POST /withdraw (key=tx_91)
  W1->>GW: Replay payout($100, Idempotency-Key: tx_91)
  GW-->>W1: 200 OK (Deduplicated Cached Receipt)
  W1->>DB: Mark claim tx_91 = SETTLED (where ver = 2)
```

---

## 3. The Three-Outcome Network Fallacy

Local function calls boil down to two outcomes: they return a value or throw an exception. Distributed network calls introduce an irreducible third state—**Ambiguous Timeout**—where the packet crossed the wire, mutated remote state, and vanished on the return trip.

<figure>
<svg viewBox="0 0 760 220" width="100%" height="220" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="arrInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0,1 L9,5 L0,9 z" fill="currentColor" />
    </marker>
    <marker id="arrRose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0,1 L9,5 L0,9 z" fill="#f43f5e" />
    </marker>
    <marker id="arrEmerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0,1 L9,5 L0,9 z" fill="#10b981" />
    </marker>
  </defs>

  <rect x="16" y="68" width="150" height="84" rx="10" fill="rgba(14,165,233,0.12)" stroke="#0ea5e9" stroke-width="1.6" />
  <text x="91" y="103" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">Caller Boundary</text>
  <text x="91" y="123" text-anchor="middle" font-size="11" fill="#0ea5e9">Idempotency-Key: k_42</text>

  <line x1="166" y1="90" x2="292" y2="44" stroke="#10b981" stroke-width="1.8" marker-end="url(#arrEmerald)" />
  <line x1="166" y1="110" x2="292" y2="110" stroke="currentColor" stroke-width="1.8" marker-end="url(#arrInk)" />
  <line x1="166" y1="130" x2="292" y2="176" stroke="#f43f5e" stroke-width="1.8" stroke-dasharray="5 4" marker-end="url(#arrRose)" />

  <rect x="298" y="16" width="210" height="52" rx="9" fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="1.5" />
  <text x="403" y="38" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">1. Definite Success (200)</text>
  <text x="403" y="55" text-anchor="middle" font-size="10.5" fill="#10b981">Remote committed + Ack arrived</text>

  <rect x="298" y="84" width="210" height="52" rx="9" fill="rgba(139,92,246,0.12)" stroke="#8b5cf6" stroke-width="1.5" />
  <text x="403" y="106" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">2. Definite Refusal (4xx)</text>
  <text x="403" y="123" text-anchor="middle" font-size="10.5" fill="#8b5cf6">Remote untouched + Safe to abort</text>

  <rect x="298" y="152" width="210" height="54" rx="9" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-width="1.6" />
  <text x="403" y="174" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">3. Ambiguous Timeout (504)</text>
  <text x="403" y="191" text-anchor="middle" font-size="10.5" fill="#f43f5e">Remote committed, Ack dropped!</text>

  <line x1="508" y1="179" x2="568" y2="128" stroke="#10b981" stroke-width="1.8" marker-end="url(#arrEmerald)" />

  <rect x="574" y="68" width="170" height="84" rx="10" fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="1.6" />
  <text x="659" y="99" text-anchor="middle" font-size="12.5" font-weight="700" fill="currentColor">Idempotent Ledger</text>
  <text x="659" y="118" text-anchor="middle" font-size="10.5" fill="#10b981">f(f(x)) = f(x)</text>
  <text x="659" y="135" text-anchor="middle" font-size="10" fill="currentColor">Replays return cached receipt</text>
</svg>
<figcaption>Figure 1: Without idempotency keys, Outcome 3 forces an impossible choice between silent data loss (never retry) and duplicate side effects (blind retry).</figcaption>
</figure>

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
