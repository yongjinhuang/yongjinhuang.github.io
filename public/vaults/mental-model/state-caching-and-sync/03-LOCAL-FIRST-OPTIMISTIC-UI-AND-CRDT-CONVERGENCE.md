# Sync Without Central Locks: Optimistic UI & Commutative CRDTs

> [!IMPORTANT] Mental Model Thesis
> Distributed locks turn the speed of light into UI latency; **commutativity** turns latency into pure algebra. When every mutation is modeled as an associative, commutative, and idempotent join over a semilattice ($a \sqcup b = b \sqcup a$), replicas edit at zero milliseconds while offline and converge to an **isomorphic** state without a central referee.

---

## 1. The Speed-of-Light Tax vs. Algebraic Convergence

Every round-trip between Tokyo and London burns roughly $160\,\text{ms}$ on fiber physics alone. Traditional CRUD apps masquerade as responsive by hiding that round-trip behind spinners, or paper over it with naive optimistic state that violently rolls back whenever two collaborators edit out of lockstep.

Peel back every sync engine—Figma, Linear, Yjs, Automerge, ElectricSQL—and the problem boils down to a single choice: **coordinate in time** (serialize writes through one leader lock) or **commute in math** (design operations whose arrival order cannot change the final state).

<figure>
  <svg viewBox="0 0 780 300" width="100%" height="300" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <marker id="arr-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <polygon points="0,1 9,5 0,9" fill="#10b981" />
      </marker>
      <marker id="arr-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <polygon points="0,1 9,5 0,9" fill="#0ea5e9" />
      </marker>
      <marker id="arr-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <polygon points="0,1 9,5 0,9" fill="#f43f5e" />
      </marker>
    </defs>
    <rect x="12" y="12" width="366" height="276" rx="14" fill="rgba(16,185,129,0.06)" stroke="#10b981" stroke-width="1.5" />
    <text x="195" y="38" font-size="13" font-weight="700" text-anchor="middle" fill="#10b981">JOIN-SEMILATTICE CRDT: a ⊔ b = b ⊔ a</text>
    <rect x="135" y="232" width="120" height="36" rx="8" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1.4" />
    <text x="195" y="254" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">Base S₀ = {x}</text>
    <rect x="34" y="138" width="132" height="42" rx="8" fill="rgba(14,165,233,0.14)" stroke="#0ea5e9" stroke-width="1.5" />
    <text x="100" y="156" font-size="11" font-weight="700" text-anchor="middle" fill="#0ea5e9">Alice (S₀ ⊔ ΔA)</text>
    <text x="100" y="171" font-size="11" text-anchor="middle" fill="currentColor">{x, a}</text>
    <rect x="224" y="138" width="132" height="42" rx="8" fill="rgba(139,92,246,0.14)" stroke="#8b5cf6" stroke-width="1.5" />
    <text x="290" y="156" font-size="11" font-weight="700" text-anchor="middle" fill="#8b5cf6">Bob (S₀ ⊔ ΔB)</text>
    <text x="290" y="171" font-size="11" text-anchor="middle" fill="currentColor">{x, b}</text>
    <rect x="115" y="54" width="160" height="44" rx="9" fill="rgba(16,185,129,0.18)" stroke="#10b981" stroke-width="2" />
    <text x="195" y="73" font-size="12" font-weight="700" text-anchor="middle" fill="#10b981">Converged Apex {x, a, b}</text>
    <text x="195" y="89" font-size="10" text-anchor="middle" fill="currentColor">Idempotent: S ⊔ ΔA = S</text>
    <line x1="165" y1="232" x2="112" y2="184" stroke="#0ea5e9" stroke-width="1.8" marker-end="url(#arr-sky)" />
    <line x1="225" y1="232" x2="278" y2="184" stroke="#0ea5e9" stroke-width="1.8" marker-end="url(#arr-sky)" />
    <line x1="112" y1="138" x2="168" y2="102" stroke="#10b981" stroke-width="1.8" stroke-dasharray="5 3" marker-end="url(#arr-ok)" />
    <line x1="278" y1="138" x2="222" y2="102" stroke="#10b981" stroke-width="1.8" stroke-dasharray="5 3" marker-end="url(#arr-ok)" />
    <text x="114" y="116" font-size="10" font-weight="700" text-anchor="middle" fill="#10b981">+ΔB</text>
    <text x="276" y="116" font-size="10" font-weight="700" text-anchor="middle" fill="#10b981">+ΔA</text>
    <rect x="402" y="12" width="366" height="276" rx="14" fill="rgba(244,63,94,0.06)" stroke="#f43f5e" stroke-width="1.5" />
    <text x="585" y="38" font-size="13" font-weight="700" text-anchor="middle" fill="#f43f5e">NON-COMMUTATIVE PUT: LAST-WRITE CLOBBER</text>
    <rect x="525" y="232" width="120" height="36" rx="8" fill="rgba(148,163,184,0.14)" stroke="currentColor" stroke-width="1.4" />
    <text x="585" y="254" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">Base S₀ = {x}</text>
    <rect x="424" y="138" width="136" height="42" rx="8" fill="rgba(245,158,11,0.14)" stroke="#f59e0b" stroke-width="1.5" />
    <text x="492" y="156" font-size="11" font-weight="700" text-anchor="middle" fill="#f59e0b">PUT {x, a} @ t=101</text>
    <text x="492" y="171" font-size="10" text-anchor="middle" fill="#f43f5e">SILENTLY LOST</text>
    <rect x="612" y="138" width="136" height="42" rx="8" fill="rgba(244,63,94,0.15)" stroke="#f43f5e" stroke-width="1.5" />
    <text x="680" y="156" font-size="11" font-weight="700" text-anchor="middle" fill="#f43f5e">PUT {x, b} @ t=102</text>
    <text x="680" y="171" font-size="10" text-anchor="middle" fill="currentColor">Wall-clock winner</text>
    <rect x="500" y="54" width="170" height="44" rx="9" fill="rgba(244,63,94,0.18)" stroke="#f43f5e" stroke-width="2" />
    <text x="585" y="73" font-size="12" font-weight="700" text-anchor="middle" fill="#f43f5e">Broken State {x, b}</text>
    <text x="585" y="89" font-size="10" text-anchor="middle" fill="currentColor">Alice’s ΔA erased forever</text>
    <line x1="555" y1="232" x2="504" y2="184" stroke="#f59e0b" stroke-width="1.8" marker-end="url(#arr-err)" />
    <line x1="615" y1="232" x2="668" y2="184" stroke="#f43f5e" stroke-width="1.8" marker-end="url(#arr-err)" />
    <line x1="668" y1="138" x2="612" y2="102" stroke="#f43f5e" stroke-width="2" marker-end="url(#arr-err)" />
    <line x1="472" y1="132" x2="512" y2="186" stroke="#f43f5e" stroke-width="2.2" />
    <line x1="512" y1="132" x2="472" y2="186" stroke="#f43f5e" stroke-width="2.2" />
  </svg>
  <figcaption>Left: A state-based CRDT climbs monotonically up a join-semilattice; arrival order and duplicate retries never alter the apex. Right: Full-blob overwrites lack commutativity, so skewed wall clocks silently clobber concurrent work.</figcaption>
</figure>

---

## 2. Interactive Arena: Split-Brain Offline Collaborators

Sever the trans-oceanic link below, mutate both workspaces concurrently in Tokyo and London, and drop the partition wall. Notice how operations cross the wire in **opposite orders** (`ΔA → ΔB` on Alice, `ΔB → ΔA` on Bob) yet land on the exact same canonical state—unless you switch to Naive Blob `PUT` mode.

```html preview title="Split-Brain Offline Collaborator Arena (Alice & Bob CRDT Merge)"
<style>
  :root {
    --bg-card: #f8fafc;
    --bg-elev: #ffffff;
    --bg-well: #f1f5f9;
    --ink: #0f172a;
    --ink-muted: #64748b;
    --line: #cbd5e1;
    --accent: var(--docs-accent, #0ea5e9);
    --tok: #0ea5e9;
    --lon: #8b5cf6;
    --ok: #10b981;
    --warn: #f59e0b;
    --err: #f43f5e;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #0f172a;
      --bg-elev: #1e293b;
      --bg-well: #090f1d;
      --ink: #f1f5f9;
      --ink-muted: #94a3b8;
      --line: #334155;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #0f172a;
    --bg-elev: #1e293b;
    --bg-well: #090f1d;
    --ink: #f1f5f9;
    --ink-muted: #94a3b8;
    --line: #334155;
  }
  body { margin: 0; padding: 6px; background: transparent; }
  .arena-shell {
    background: var(--bg-card);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 14px;
    color: var(--ink);
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    user-select: none;
  }
  .topbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
  }
  .btn-group { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .btn {
    border: 1px solid var(--line);
    background: var(--bg-elev);
    color: var(--ink);
    padding: 6px 10px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 650;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .btn:hover { border-color: var(--tok); transform: translateY(-1px); }
  .btn.wall-on {
    background: rgba(245, 158, 11, 0.15);
    border-color: var(--warn);
    color: var(--warn);
  }
  .btn.wall-off {
    background: rgba(16, 185, 129, 0.15);
    border-color: var(--ok);
    color: var(--ok);
  }
  .btn.mode-crdt {
    background: rgba(14, 165, 233, 0.14);
    border-color: var(--tok);
    color: var(--tok);
  }
  .btn.mode-lww {
    background: rgba(244, 63, 94, 0.14);
    border-color: var(--err);
    color: var(--err);
  }
  .grid-arena {
    display: grid;
    grid-template-columns: 1fr 142px 1fr;
    gap: 10px;
    align-items: stretch;
  }
  @media (max-width: 680px) {
    .grid-arena { grid-template-columns: 1fr; }
  }
  .peer-card {
    background: var(--bg-elev);
    border: 1px solid var(--line);
    border-radius: 11px;
    padding: 11px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .peer-alice { border-top: 3px solid var(--tok); }
  .peer-bob { border-top: 3px solid var(--lon); }
  .peer-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12.5px;
    font-weight: 700;
  }
  .vclock {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    padding: 2px 6px;
    border-radius: 5px;
    background: var(--bg-well);
    color: var(--ink-muted);
    border: 1px solid var(--line);
  }
  .doc-box {
    background: var(--bg-well);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .doc-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
  }
  .pill-tags { display: flex; gap: 4px; flex-wrap: wrap; }
  .tag-chip {
    font-size: 10.5px;
    font-family: ui-monospace, monospace;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(14, 165, 233, 0.14);
    color: var(--tok);
    border: 1px solid rgba(14, 165, 233, 0.35);
  }
  .tag-empty { font-size: 11px; color: var(--ink-muted); font-style: italic; }
  .status-pill {
    font-size: 11px;
    font-weight: 700;
    padding: 1.5px 7px;
    border-radius: 6px;
    background: rgba(139, 92, 246, 0.16);
    color: var(--lon);
  }
  .op-controls {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 5px;
  }
  .op-btn {
    border: 1px solid var(--line);
    background: var(--bg-card);
    color: var(--ink);
    border-radius: 7px;
    padding: 5px 7px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    text-align: center;
    transition: background 0.14s, border-color 0.14s;
  }
  .op-btn:hover { border-color: var(--accent); background: var(--bg-well); }
  .conduit {
    background: var(--bg-well);
    border: 1px dashed var(--line);
    border-radius: 11px;
    padding: 8px 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
    min-height: 220px;
  }
  .wall-bar {
    width: 6px;
    flex: 1;
    margin: 6px 0;
    border-radius: 99px;
    transition: all 0.25s ease;
  }
  .wall-bar.blocked {
    background: repeating-linear-gradient(
      45deg,
      #f59e0b,
      #f59e0b 6px,
      #dc2626 6px,
      #dc2626 12px
    );
    box-shadow: 0 0 14px rgba(245, 158, 11, 0.55);
  }
  .wall-bar.open {
    width: 2px;
    background: rgba(16, 185, 129, 0.45);
  }
  .q-badge {
    font-family: ui-monospace, monospace;
    font-size: 10px;
    padding: 3px 6px;
    border-radius: 6px;
    text-align: center;
    width: 100%;
    background: var(--bg-elev);
    border: 1px solid var(--line);
  }
  .fly-packet {
    position: absolute;
    font-family: ui-monospace, monospace;
    font-size: 10px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 99px;
    pointer-events: none;
    white-space: nowrap;
    z-index: 4;
  }
  @keyframes flyRight {
    0% { transform: translateX(-52px); opacity: 0.2; }
    25% { opacity: 1; }
    100% { transform: translateX(52px); opacity: 0; }
  }
  @keyframes flyLeft {
    0% { transform: translateX(52px); opacity: 0.2; }
    25% { opacity: 1; }
    100% { transform: translateX(-52px); opacity: 0; }
  }
  .fly-r {
    top: 38%;
    background: rgba(14, 165, 233, 0.22);
    border: 1px solid var(--tok);
    color: var(--tok);
    animation: flyRight 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  .fly-l {
    top: 58%;
    background: rgba(139, 92, 246, 0.22);
    border: 1px solid var(--lon);
    color: var(--lon);
    animation: flyLeft 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  .proof-strip {
    margin-top: 10px;
    background: var(--bg-well);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 9px 12px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    font-size: 11.5px;
  }
  .verdict {
    font-family: ui-monospace, monospace;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 6px;
    font-size: 11px;
  }
  .verdict.ok { background: rgba(16, 185, 129, 0.16); color: var(--ok); }
  .verdict.drift { background: rgba(245, 158, 11, 0.16); color: var(--warn); }
  .verdict.bad { background: rgba(244, 63, 94, 0.18); color: var(--err); }
  .algebra-line {
    font-family: ui-monospace, monospace;
    font-size: 11px;
    color: var(--ink-muted);
  }
</style>

<div class="arena-shell">
  <div class="topbar">
    <div class="btn-group">
      <button type="button" id="wallBtn" class="btn wall-on">Partition Wall: OFFLINE (Click to Sync)</button>
      <button type="button" id="modeBtn" class="btn mode-crdt">Engine: Commutative CRDT</button>
    </div>
    <div class="btn-group">
      <button type="button" id="dupBtn" class="btn" title="Replay last merged op to verify a ⊔ a = a">Replay Packet (Idempotence)</button>
      <button type="button" id="resetBtn" class="btn">Reset</button>
    </div>
  </div>

  <div class="grid-arena">
    <div class="peer-card peer-alice">
      <div class="peer-head">
        <span style="color:var(--tok)">Alice · Tokyo (tok)</span>
        <span class="vclock" id="vcAlice">VC [tok:1, lon:1]</span>
      </div>
      <div class="doc-box">
        <div class="doc-row">
          <span>Priority Upvotes (PN)</span>
          <strong id="upAlice" style="font-family:monospace;font-size:14px">2</strong>
        </div>
        <div class="doc-row">
          <span>Status (LWW-HLC)</span>
          <span class="status-pill" id="stAlice">Draft</span>
        </div>
        <div class="doc-row" style="align-items:flex-start;flex-direction:column;gap:4px">
          <span>Tags (OR-Set)</span>
          <div class="pill-tags" id="tagsAlice"></div>
        </div>
      </div>
      <div class="op-controls">
        <button type="button" class="op-btn" data-peer="tok" data-op="upvote">+1 Upvote</button>
        <button type="button" class="op-btn" data-peer="tok" data-op="tag-blocker">Toggle #blocker</button>
        <button type="button" class="op-btn" data-peer="tok" data-op="tag-perf">Toggle #perf</button>
        <button type="button" class="op-btn" data-peer="tok" data-op="status">Cycle Status</button>
      </div>
    </div>

    <div class="conduit" id="conduitBox">
      <div class="q-badge" id="qTok">tok → lon: 0 queued</div>
      <div class="wall-bar blocked" id="wallBar"></div>
      <div style="font-size:10.5px;font-weight:700;color:var(--ink-muted);text-align:center" id="wallCaption">SPLIT-BRAIN</div>
      <div class="q-badge" id="qLon">lon → tok: 0 queued</div>
    </div>

    <div class="peer-card peer-bob">
      <div class="peer-head">
        <span style="color:var(--lon)">Bob · London (lon)</span>
        <span class="vclock" id="vcBob">VC [tok:1, lon:1]</span>
      </div>
      <div class="doc-box">
        <div class="doc-row">
          <span>Priority Upvotes (PN)</span>
          <strong id="upBob" style="font-family:monospace;font-size:14px">2</strong>
        </div>
        <div class="doc-row">
          <span>Status (LWW-HLC)</span>
          <span class="status-pill" id="stBob">Draft</span>
        </div>
        <div class="doc-row" style="align-items:flex-start;flex-direction:column;gap:4px">
          <span>Tags (OR-Set)</span>
          <div class="pill-tags" id="tagsBob"></div>
        </div>
      </div>
      <div class="op-controls">
        <button type="button" class="op-btn" data-peer="lon" data-op="upvote">+1 Upvote</button>
        <button type="button" class="op-btn" data-peer="lon" data-op="tag-blocker">Toggle #blocker</button>
        <button type="button" class="op-btn" data-peer="lon" data-op="tag-perf">Toggle #perf</button>
        <button type="button" class="op-btn" data-peer="lon" data-op="status">Cycle Status</button>
      </div>
    </div>
  </div>

  <div class="proof-strip">
    <span class="verdict ok" id="verdictBadge">CONVERGED · S(tok) == S(lon)</span>
    <span class="algebra-line" id="algebraLog">Try clicking +1 Upvote &amp; Toggle #blocker on BOTH sides while Offline, then Sync!</span>
  </div>
</div>

<script>
(function() {
  var STATUSES = ['Draft', 'Review', 'Ship'];
  var partitioned = true;
  var mode = 'crdt'; // 'crdt' | 'lww'
  var clockCounter = 2;
  var alice, bob, outTok, outLon, lastPacket, lostEdits;

  function freshReplica() {
    return {
      vc: { tok: 1, lon: 1 },
      pn: { tok: 1, lon: 1 },
      naiveUpvotes: 2,
      status: { val: 'Draft', ts: 1, rep: 'lon' },
      orset: {
        entries: { '#blocker': ['seed:1'] },
        tombs: {}
      },
      naiveTags: ['#blocker']
    };
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function activeTags(rep) {
    if (mode === 'lww') return rep.naiveTags.slice().sort();
    var out = [];
    Object.keys(rep.orset.entries).sort().forEach(function(tag) {
      var alive = rep.orset.entries[tag].some(function(dot) { return !rep.orset.tombs[dot]; });
      if (alive) out.push(tag);
    });
    return out;
  }

  function totalUpvotes(rep) {
    return mode === 'lww' ? rep.naiveUpvotes : (rep.pn.tok + rep.pn.lon);
  }

  function applyOp(target, op) {
    target.vc[op.origin] = Math.max(target.vc[op.origin], op.vcVal);
    if (op.kind === 'pn-inc') {
      target.pn[op.origin] = Math.max(target.pn[op.origin], op.val);
    } else if (op.kind === 'orset-add') {
      if (!target.orset.entries[op.tag]) target.orset.entries[op.tag] = [];
      if (target.orset.entries[op.tag].indexOf(op.dot) === -1) {
        target.orset.entries[op.tag].push(op.dot);
      }
    } else if (op.kind === 'orset-rem') {
      op.dots.forEach(function(d) { target.orset.tombs[d] = true; });
    } else if (op.kind === 'lww-status') {
      var cur = target.status;
      if (op.ts > cur.ts || (op.ts === cur.ts && op.origin > cur.rep)) {
        target.status = { val: op.val, ts: op.ts, rep: op.origin };
      }
    } else if (op.kind === 'blob-put') {
      if (op.ts >= target.status.ts) {
        target.naiveUpvotes = op.blob.upvotes;
        target.naiveTags = op.blob.tags.slice();
        target.status = { val: op.blob.status, ts: op.ts, rep: op.origin };
      }
    }
  }

  function spawnFlyPill(dir, label) {
    var box = document.getElementById('conduitBox');
    var el = document.createElement('div');
    el.className = 'fly-packet ' + (dir === 'r' ? 'fly-r' : 'fly-l');
    el.textContent = label;
    box.appendChild(el);
    setTimeout(function() { if (el.parentNode) el.parentNode.removeChild(el); }, 760);
  }

  function flushQueues() {
    var countTok = outTok.length;
    var countLon = outLon.length;
    if (countTok === 0 && countLon === 0) {
      render();
      return;
    }
    var concurrentPutCollision = mode === 'lww' && countTok > 0 && countLon > 0;
    if (concurrentPutCollision) lostEdits = true;
    outTok.forEach(function(op, i) {
      setTimeout(function() { spawnFlyPill('r', op.label); }, i * 90);
      applyOp(bob, op);
      lastPacket = op;
    });
    outLon.forEach(function(op, i) {
      setTimeout(function() { spawnFlyPill('l', op.label); }, i * 90);
      applyOp(alice, op);
      lastPacket = op;
    });
    outTok = [];
    outLon = [];
    render(
      mode === 'crdt'
        ? 'Synced opposite orders: Alice=(S₀⊔ΔA)⊔ΔB, Bob=(S₀⊔ΔB)⊔ΔA → exact semilattice join!'
        : concurrentPutCollision
          ? 'Blob PUT raced on wall-clock: concurrent fields were overwritten instead of merged!'
          : 'Single-writer PUT synced cleanly — mutate BOTH peers while Offline to witness LWW clobbering!'
    );
  }

  function mutate(peerId, action) {
    var src = peerId === 'tok' ? alice : bob;
    var queue = peerId === 'tok' ? outTok : outLon;
    src.vc[peerId] += 1;
    clockCounter += 1;
    var lamport = clockCounter;
    var op = null;

    if (mode === 'lww') {
      if (action === 'upvote') src.naiveUpvotes += 1;
      if (action === 'tag-blocker' || action === 'tag-perf') {
        var t = action === 'tag-blocker' ? '#blocker' : '#perf';
        var idx = src.naiveTags.indexOf(t);
        if (idx >= 0) src.naiveTags.splice(idx, 1); else src.naiveTags.push(t);
      }
      if (action === 'status') {
        var nextS = STATUSES[(STATUSES.indexOf(src.status.val) + 1) % STATUSES.length];
        src.status = { val: nextS, ts: lamport, rep: peerId };
      } else {
        src.status.ts = lamport;
      }
      op = {
        kind: 'blob-put',
        origin: peerId,
        vcVal: src.vc[peerId],
        ts: lamport,
        label: 'PUT@' + lamport,
        blob: { upvotes: src.naiveUpvotes, tags: src.naiveTags.slice(), status: src.status.val }
      };
    } else {
      if (action === 'upvote') {
        src.pn[peerId] += 1;
        op = { kind: 'pn-inc', origin: peerId, vcVal: src.vc[peerId], val: src.pn[peerId], label: 'PN[' + peerId + ']=' + src.pn[peerId] };
      } else if (action === 'tag-blocker' || action === 'tag-perf') {
        var tag = action === 'tag-blocker' ? '#blocker' : '#perf';
        var curTags = activeTags(src);
        if (curTags.indexOf(tag) >= 0) {
          var observed = (src.orset.entries[tag] || []).slice();
          observed.forEach(function(d) { src.orset.tombs[d] = true; });
          op = { kind: 'orset-rem', origin: peerId, vcVal: src.vc[peerId], tag: tag, dots: observed, label: 'rem(' + tag + ')' };
        } else {
          var dot = peerId + ':' + lamport;
          if (!src.orset.entries[tag]) src.orset.entries[tag] = [];
          src.orset.entries[tag].push(dot);
          op = { kind: 'orset-add', origin: peerId, vcVal: src.vc[peerId], tag: tag, dot: dot, label: 'add(' + tag + ')' };
        }
      } else if (action === 'status') {
        var next = STATUSES[(STATUSES.indexOf(src.status.val) + 1) % STATUSES.length];
        src.status = { val: next, ts: lamport, rep: peerId };
        op = { kind: 'lww-status', origin: peerId, vcVal: src.vc[peerId], ts: lamport, val: next, label: 'HLC(' + next + ')' };
      }
    }

    queue.push(op);
    if (!partitioned) {
      flushQueues();
    } else {
      render('Optimistic 0ms local mutation on ' + peerId + '; buffered behind partition wall.');
    }
  }

  function renderTags(elId, tags) {
    var el = document.getElementById(elId);
    el.innerHTML = '';
    if (!tags.length) {
      var sp = document.createElement('span');
      sp.className = 'tag-empty';
      sp.textContent = '(empty set)';
      el.appendChild(sp);
      return;
    }
    tags.forEach(function(t) {
      var c = document.createElement('span');
      c.className = 'tag-chip';
      c.textContent = t;
      el.appendChild(c);
    });
  }

  function sig(rep) {
    return totalUpvotes(rep) + '|' + rep.status.val + '|' + activeTags(rep).join(',');
  }

  function render(customMsg) {
    document.getElementById('vcAlice').textContent = 'VC [tok:' + alice.vc.tok + ', lon:' + alice.vc.lon + ']';
    document.getElementById('vcBob').textContent = 'VC [tok:' + bob.vc.tok + ', lon:' + bob.vc.lon + ']';
    document.getElementById('upAlice').textContent = String(totalUpvotes(alice));
    document.getElementById('upBob').textContent = String(totalUpvotes(bob));
    document.getElementById('stAlice').textContent = alice.status.val;
    document.getElementById('stBob').textContent = bob.status.val;
    renderTags('tagsAlice', activeTags(alice));
    renderTags('tagsBob', activeTags(bob));

    document.getElementById('qTok').textContent = 'tok → lon: ' + outTok.length + ' queued';
    document.getElementById('qLon').textContent = 'lon → tok: ' + outLon.length + ' queued';

    var wallBtn = document.getElementById('wallBtn');
    var wallBar = document.getElementById('wallBar');
    var wallCap = document.getElementById('wallCaption');
    if (partitioned) {
      wallBtn.className = 'btn wall-on';
      wallBtn.textContent = 'Partition Wall: OFFLINE (Click to Sync)';
      wallBar.className = 'wall-bar blocked';
      wallCap.textContent = 'SPLIT-BRAIN';
    } else {
      wallBtn.className = 'btn wall-off';
      wallBtn.textContent = 'Network: ONLINE (Live Gossip — Click to Sever)';
      wallBar.className = 'wall-bar open';
      wallCap.textContent = 'LIVE GOSSIP';
    }

    var modeBtn = document.getElementById('modeBtn');
    modeBtn.className = mode === 'crdt' ? 'btn mode-crdt' : 'btn mode-lww';
    modeBtn.textContent = mode === 'crdt' ? 'Engine: Commutative CRDT' : 'Engine: Naive Blob PUT (Data Loss)';

    var same = sig(alice) === sig(bob);
    var vBadge = document.getElementById('verdictBadge');
    if (same && lostEdits && mode === 'lww') {
      vBadge.className = 'verdict bad';
      vBadge.textContent = 'CLOBBERED · Concurrent Edits Erased!';
    } else if (same) {
      vBadge.className = 'verdict ok';
      vBadge.textContent = 'CONVERGED · S(tok) == S(lon)';
    } else {
      vBadge.className = 'verdict drift';
      vBadge.textContent = 'DIVERGED (Offline Split-Brain)';
    }

    if (customMsg) {
      document.getElementById('algebraLog').textContent = customMsg;
    }
  }

  function resetAll() {
    alice = freshReplica();
    bob = clone(alice);
    outTok = [];
    outLon = [];
    lastPacket = null;
    lostEdits = false;
    clockCounter = 2;
    render('Ready: mutate Alice & Bob concurrently while Offline, then drop the Partition Wall.');
  }

  document.querySelectorAll('.op-btn').forEach(function(b) {
    b.addEventListener('click', function() {
      mutate(b.getAttribute('data-peer'), b.getAttribute('data-op'));
    });
  });

  document.getElementById('wallBtn').addEventListener('click', function() {
    partitioned = !partitioned;
    if (!partitioned) flushQueues();
    else render('Fiber severed: both replicas continue at 0ms optimistic latency.');
  });

  document.getElementById('modeBtn').addEventListener('click', function() {
    mode = mode === 'crdt' ? 'lww' : 'crdt';
    resetAll();
  });

  document.getElementById('dupBtn').addEventListener('click', function() {
    if (!lastPacket) {
      render('Sync at least one operation first, then replay it to test idempotence.');
      return;
    }
    spawnFlyPill('r', 'DUP ' + lastPacket.label);
    spawnFlyPill('l', 'DUP ' + lastPacket.label);
    applyOp(alice, lastPacket);
    applyOp(bob, lastPacket);
    render('Replayed duplicate packet (' + lastPacket.label + '): S ⊔ Δ = S (100% idempotent, no double-counting!).');
  });

  document.getElementById('resetBtn').addEventListener('click', resetAll);
  resetAll();
})();
</script>
```

---

## 3. Optimistic UI Is a Rebase Pipeline, Not a Lie

Even without peer-to-peer gossip, client-server apps like Linear achieve instant feel by splitting **canonical** confirmed state from an **ephemeral** queue of unconfirmed optimistic mutations:

$$
\text{UI}_{\text{visible}} = \text{reduce}\!\left(S_{\text{confirmed}},\; [m_1, m_2, \dots, m_k]\right)
$$

```mermaid
sequenceDiagram
    participant U as User Input (0ms)
    participant P as Ephemeral Rebase Queue
    participant S as Canonical Store / CRDT Log
    participant R as Remote Peer / Authority

    U->>P: Click "+1 Upvote" (op #42)
    P->>U: Render S_confirmed ⊕ [op #42] in <1ms
    P->>R: Async transmit op #42 (idempotency key)
    R-->>S: Concurrent peer op #41 arrives first!
    S->>P: Advance S_confirmed = S_0 ⊕ op #41
    P->>U: Rebase [op #42] atop S_confirmed (zero flicker)
    R-->>S: Ack op #42 committed
    S->>P: Evict op #42 from ephemeral queue
```

<tabs>
  <tab title="Surface Syntax Illusion (Naive Blob Clobber)">

```typescript
// ANTI-PATTERN: Overwrites remote fields & double-counts on network retry
async function upvoteNaive(issue: Issue) {
  const next = { ...issue, upvotes: issue.upvotes + 1 };
  setIssue(next); // Flickers & rolls back if another field changed remotely!
  await fetch(`/issues/${issue.id}`, { method: 'PUT', body: JSON.stringify(next) });
}
```

  </tab>
  <tab title="Underlying Invariant Reality (Semilattice Join)">

```typescript
// INVARIANT: Associative + Commutative + Idempotent join (a ⊔ b = b ⊔ a)
function joinPNCounter(a: Record<ReplicaId, number>, b: Record<ReplicaId, number>) {
  const merged = { ...a };
  for (const [replica, count] of Object.entries(b)) {
    merged[replica] = Math.max(merged[replica] ?? 0, count); // Monotonic max!
  }
  return merged; // Retrying 10x or arriving out-of-order yields identical state
}
```

  </tab>
</tabs>

---

## 4. Choosing the Right CRDT vs. Escape Hatches

CRDTs are not free magic; under the hood, every CRDT trades **metadata overhead** (vector clocks, causal dots, or tombstones) to buy lock-free **determinism**:

| Data Shape | CRDT Archetype | Algebraic Trick | Hidden Tax & Escape Hatch |
| :--- | :--- | :--- | :--- |
| **Counters / Likes** | **PN-Counter** | Separate per-replica `P` and `N` monotonic slots merged via `max` | $O(\text{replicas})$ map size; compact inactive peers via epoch snapshots |
| **Scalar Fields** | **LWW-Register (HLC)** | Hybrid Logical Clock `(hlc, replicaId)` total order | Loser field value is discarded; scope registers per-property, never per-document |
| **Tags / Membership** | **OR-Set (Add-Wins)** | Unique birth dots `(replica, seq)`; remove tombstones only observed dots | Prune tombstones once causal stability proves all replicas saw the delete |
| **Rich Text / Lists** | **Fugue / RGA / YATA** | Fractional causal tree IDs interleaving concurrent character runs | Compress run-length spans in WASM (`Yjs` / `Automerge`) to amortize RAM |

<cards cols="2">
  <card title="Where Commutative Sync Shines" icon="sparkles" badge="AP / Local-First">

Collaborative editors, issue trackers, shopping carts, canvas whiteboards, and offline mobile field tools where availability and zero-millisecond input trump global serialization. Pair local operation streams with [Immutable Append Logs & MVCC Time-Travel](./02-IMMUTABLE-APPEND-LOGS-AND-MVCC-TIME-TRAVEL.md) and [Server Cache vs. Client State (SWR)](./01-SERVER-CACHE-VS-CLIENT-STATE-STALE-WHILE-REVALIDATE.md) so causal history and remote leases never drift.

  </card>
  <card title="Where CRDTs Are a Leaky Abstraction" icon="shield" badge="CP / Linearizable">

**Never** model scarce inventory, bank balances, or seat reservations as an unguarded CRDT. Two offline ATMs withdrawing $\$80$ from a $\$100$ balance commute right into $-\$60$. Scarce invariants require a single source of truth with admission control—see [Queues, Contention & Little’s Law](./04-CONCURRENCY-CONTENTION-QUEUES-AND-LITTLES-LAW.md) and the [State, Caching & Sync Index](./00-README.md).

  </card>
</cards>
