# Beyond Unit Tests: Property Testing, DST & Chaos

A test suite with 96% line coverage built on `jest.mock()` or `unittest.mock` mostly verifies that a developer's mental model agrees with itself. When production pages at 03:00 UTC, the root cause almost never lives inside a pure helper function—it lives at **boundary interactions**: PostgreSQL `READ COMMITTED` write skew, non-idempotent webhook retries, asymmetric network partitions, or wall-clock monotonic drift across lease holders.

Modern high-reliability verification replaces brittle mock choreography with four escalating levels of mechanical falsification:

| Verification Tier | Target Bug Class | Determinism | Execution Speed |
| :--- | :--- | :---: | :--- |
| **1. Testcontainers Integration** | SQL isolation, constraints, Redis Lua, wire codecs | High | $150\text{--}500\text{ tests/sec}$ (tmpfs) |
| **2. Property-Based Shrinking** | Edge inputs, conservation laws, stateful sequences | Seeded ($100\%$) | $1{,}000\text{ cases in } < 2\text{ s}$ |
| **3. Deterministic Simulation (DST)** | Split-brain, packet reorder, crash/disk corruption, clock skew | Seeded ($100\%$) | $10{,}000\times$ virtual-clock speedup |
| **4. Production Chaos Game Days** | Cloud IAM drift, load-balancer timeouts, human runbooks | Live traffic | Scheduled quarterly / continuous |

---

## 1. Hermetic Real-Engine Tests with Testcontainers

Never mock SQL queries, transactions, or Redis scripts. Spin up real ephemeral containers once per test suite and isolate parallel test workers via **PostgreSQL Template Databases** rather than re-running migrations on every test:

1. Boot `postgres:17-alpine` mounted on RAM (`--tmpfs /var/lib/postgresql/data:rw`) with `-c fsync=off -c synchronous_commit=off -c full_page_writes=off`.
2. Run your full production schema migration suite **once** against `seed_template`, then mark `UPDATE pg_database SET datistemplate = TRUE WHERE datname = 'seed_template'`.
3. Each parallel test worker executes `CREATE DATABASE test_w4 TEMPLATE seed_template`—copying catalog blocks in **$\sim 28\text{ ms}$** with real foreign keys, partial unique indexes, exclusion constraints, and `SERIALIZABLE` / `SELECT ... FOR UPDATE SKIP LOCKED` semantics intact.

> [!TIP]
> **Why Transaction-Rollback Test Wrappers Aren't Always Enough**: Wrapping each test in `BEGIN ... ROLLBACK` is fast ($\sim 1\text{ ms}$), but **masks bugs inside application `COMMIT` hooks**, deferred constraint checks (`DEFERRABLE INITIALLY DEFERRED`), and retry loops after `40001` serialization failures. Always test commit/retry paths against real committed transactions.

---

## 2. Property-Based Testing & Shrinking Trees

Example-based tests check 4 inputs you thought of; **Property-Based Testing** (`Hypothesis` in Python, `fast-check` in TypeScript, `proptest` in Rust) generates thousands of adversarial inputs biased toward boundary values (`0`, `-0`, `MAX_SAFE_INTEGER`, surrogate Unicode pairs, empty slices, duplicate keys) and checks universal **algebraic invariants**:

<doc-tabs>
<doc-tab title="5 High-Yield Invariant Patterns">

1. **Round-Trip Invertibility**: $\forall x \in \mathcal{D}: \text{parse}(\text{format}(x)) \equiv x$ (codecs, pagination cursors, AST serializers).
2. **Idempotence under Replay**: $\forall s, m: \text{apply}(\text{apply}(s, m), m) \equiv \text{apply}(s, m)$ (Kafka consumers, Stripe webhook handlers).
3. **Conservation / Accounting Law**: Across any sequence of concurrent transfers, $\sum_{i} \text{balance}_t(a_i) + \text{fees}_t = \text{const}$, and no account enters negative balance without overdraft authorization.
4. **Metamorphic Relations**: Even when exact output is hard to compute, transforming input predictably transforms output—e.g., adding a restrictive `AND` filter to a search query must satisfy $|\text{Result}(Q \land P)| \le |\text{Result}(Q)|$.
5. **Stateful Model-Based Oracle**: Drive both your optimized implementation (e.g., an LSM-tree or sliding-window rate limiter) and a trivial 25-line in-memory `Map` oracle with the same random command stream `[Put, Delete, AdvanceClock, Compact]` and assert observational equivalence after every step.

</doc-tab>
<doc-tab title="Stateful Model Test (fast-check)">

```typescript
import fc from 'fast-check';

type WalletModel = Map<string, bigint>; // Trivial ground-truth oracle

class CreditCommand implements fc.Command<WalletModel, LedgerEngine> {
  constructor(readonly acct: string, readonly amount: bigint, readonly idemKey: string) {}
  check = () => true;
  run(model: WalletModel, real: LedgerEngine): void {
    const applied = real.creditIdempotent(this.acct, this.amount, this.idemKey);
    if (applied) {
      model.set(this.acct, (model.get(this.acct) ?? 0n) + this.amount);
    }
    // Conservation & exact state parity after every operation:
    if (real.getBalance(this.acct) !== (model.get(this.acct) ?? 0n)) {
      throw new Error(`Oracle divergence on ${this.acct} after key=${this.idemKey}`);
    }
  }
  toString = () => `Credit(${this.acct}, ${this.amount}n, key=${this.idemKey})`;
}

// fast-check explores 500 command permutations & shrinks failures to minimal repro!
fc.assert(
  fc.property(
    fc.commands([
      fc.record({
        acct: fc.constantFrom('A', 'B'),
        amt: fc.bigInt({ min: 1n, max: 10_000n }),
        key: fc.constantFrom('k1', 'k2', 'k3'), // Deliberate key collisions test idempotency!
      }).map(({ acct, amt, key }) => new CreditCommand(acct, amt, key)),
    ], { maxCommands: 60 }),
    (cmds) => {
      fc.modelRun(() => ({ model: new Map(), real: new LedgerEngine() }), cmds);
    }
  ),
  { seed: 20270419 }
);
```

</doc-tab>
</doc-tabs>

### How Integrated Shrinking Isolates Minimal Counterexamples

When random generation finds a failure on a 180-command trace with 40-character strings, raw output is unreadable. Modern engines (`Hypothesis`, `fast-check`) implement **internal choice-sequence shrinking**: every generator draw consumes bytes from a recorded choice buffer $\sigma \in \mathbb{N}^*$. Upon failure, the shrinker performs binary/greedy delta reduction over $\sigma$—deleting chunks, zeroing integers, and replacing keys with `'A'`—retaining any candidate $\sigma'$ where $\text{len}(\sigma') < \text{len}(\sigma)$ **and** the invariant still fails. A 180-step mess automatically collapses to the exact 3-step sequence that breaks your code.

---

## 3. Deterministic Simulation Testing (DST)

Pioneered by **FoundationDB** (`flow`), refined by **TigerBeetle** (`VOPR`), and brought to Rust/Go/TypeScript via `madsim`, `turmoil`, and custom event loops, **Deterministic Simulation Testing** runs an entire multi-node distributed cluster inside a **single OS thread** controlled by one 64-bit PRNG seed $S_0$.

To achieve strict determinism, production code never calls ambient OS globals (`Date.now()`, `Math.random()`, raw TCP sockets, `fs.write`). Instead, every side-effecting subsystem sits behind a narrow runtime interface:

$$
\text{State}_{t+1} = \delta\big(\text{State}_t, \text{Event}_t(S_0)\big)
$$

1. **Simulated Virtual Clock**: There is no `sleep()`. Events sit in a deterministic min-heap ordered by `(virtualTimestampNs, tieBreakerId)`. Jumping across a 30-second leader election timeout takes **one heap pop ($\sim 10\text{ ns}$)**, compressing 24 hours of cluster execution into ~200 milliseconds.
2. **Adversarial Network Matrix**: The simulator intercepts every RPC packet between nodes $(u, v)$ and draws from the seeded PRNG to drop packets, delay packets up to $\Delta_{\max}$, reorder out-of-sequence frames, or create **asymmetric partitions** ($A \to B$ blackholed while $B \to C \to A$ remains healthy—the classic Raft/Paxos killer).
3. **Clock Skew & Storage Faults**: Individual nodes experience simulated NTP jumps or crystal drift $\hat{t}_u(t) = (1 + \epsilon_u)t + \delta_u$, exposing systems that mistakenly rely on wall-clock leases without **monotonic fencing tokens**!
4. **Swarm Testing (`BUGGIFY`)**: Instead of running mild uniform faults every run (which rarely hits deep corner cases), each seed randomly draws an extreme fault profile (e.g., Seed A = 45% asymmetric drop + zero disk faults; Seed B = 0% drop + frequent fsync torn writes). Any failure logs `SEED=0x5EED0404`, reproducing **instruction-for-instruction** on any developer laptop.

---

## 4. Interactive Blueprint: Seeded DST & Fault-Schedule Shrinker

Select a deterministic **PRNG Seed** (or roll a new one), adjust **Clock Drift Skew** and **Packet Fault Probability**, toggle **Storage Fencing Tokens**, and run **Delta-Debug Shrink** to reduce a noisy fault storm down to the minimal split-brain counterexample.

```html preview title="DWG SCR-02 // Deterministic Simulation Space-Time & Fault-Shrink Console"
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
    --grid: color-mix(in srgb, var(--border) 34%, transparent);
    --ok: #059669;
    --warn: #d97706;
    --danger: #dc2626;
  }
  html.dark, html[data-theme="dark"] {
    --ok: #34d399;
    --warn: #fbbf24;
    --danger: #f87171;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 14px;
    background-color: var(--bg);
    background-image:
      linear-gradient(to right, var(--grid) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid) 1px, transparent 1px);
    background-size: 20px 20px;
    color: var(--fg);
    font-family: ui-monospace, 'JetBrains Mono', SFMono-Regular, Menlo, monospace;
    font-size: 12px;
  }
  .console {
    border: 1.5px solid var(--border);
    background: color-mix(in srgb, var(--bg) 95%, transparent);
  }
  .top-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    padding: 10px 14px;
    border-bottom: 1.5px solid var(--border);
    background: var(--panel);
  }
  .serif { font-family: Georgia, 'Times New Roman', serif; font-size: 16px; font-weight: 700; color: var(--head); }
  .meta { font-size: 10.5px; color: var(--muted); letter-spacing: 0.08em; }
  .seed-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 9px 14px;
    border-bottom: 1px solid var(--border);
    align-items: center;
  }
  .btn {
    appearance: none;
    background: transparent;
    border: 1px solid var(--border);
    color: var(--fg);
    font-family: inherit;
    font-size: 11px;
    padding: 4px 9px;
    cursor: pointer;
  }
  .btn.active {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    color: var(--head);
    font-weight: 700;
  }
  .btn.guard-on {
    border-color: var(--ok);
    background: color-mix(in srgb, var(--ok) 15%, transparent);
    color: var(--ok);
    font-weight: 700;
  }
  .sliders-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    border-bottom: 1.5px solid var(--border);
  }
  .s-cell {
    padding: 8px 14px;
    border-right: 1px solid var(--border);
  }
  .s-cell:last-child { border-right: none; }
  .s-lbl { display: flex; justify-content: space-between; font-size: 10.5px; color: var(--muted); margin-bottom: 4px; }
  .s-lbl b { color: var(--head); }
  input[type="range"] { width: 100%; accent-color: var(--accent); }
  .timeline-pane { padding: 10px 14px; border-bottom: 1px solid var(--border); }
  svg { width: 100%; height: auto; display: block; }
  .log-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 14px;
    background: var(--panel);
    font-size: 11px;
  }
  .verdict { font-weight: 700; }
</style>
</head>
<body>
<div class="console">
  <div class="top-bar">
    <div class="serif">Seeded Deterministic Simulation Timeline (Virtual Clock + Fault Shrinker)</div>
    <div class="meta" id="seedHeader">SEED = 0x5EED0404 // DETERMINISTIC REPLAY</div>
  </div>

  <div class="seed-bar">
    <span style="color:var(--muted);font-size:10.5px;">PRESET SEEDS:</span>
    <button type="button" class="btn active" data-seed="1592591364" data-drop="42" data-skew="4">0x5EED0404 (Split-Brain)</button>
    <button type="button" class="btn" data-seed="2343432205" data-drop="35" data-skew="3">0x8BADF00D (Delayed Append)</button>
    <button type="button" class="btn" data-seed="3405643842" data-drop="15" data-skew="0">0xCAFE0042 (Clean Quorum)</button>
    <button type="button" class="btn" id="btnRand">Roll New Seed</button>
    <button type="button" class="btn" id="btnShrink">Shrink Fault Schedule</button>
    <button type="button" class="btn" id="btnFence">Fencing Token Guard: OFF</button>
  </div>

  <div class="sliders-row">
    <div class="s-cell">
      <div class="s-lbl"><span>Asymmetric Packet Drop / Delay</span><b id="lblDrop">42%</b></div>
      <input type="range" id="slDrop" min="0" max="75" step="1" value="42" />
    </div>
    <div class="s-cell">
      <div class="s-lbl"><span>Node-0 Local Clock Pause / Drift</span><b id="lblSkew">+4 ticks</b></div>
      <input type="range" id="slSkew" min="0" max="6" step="1" value="4" />
    </div>
  </div>

  <div class="timeline-pane">
    <svg id="svgSim" viewBox="0 0 680 220" aria-label="Space-Time Distributed Simulation"></svg>
  </div>

  <div class="log-bar">
    <div id="verdictText" class="verdict">--</div>
    <div id="faultCountText" style="color:var(--muted);">--</div>
  </div>
</div>

<script>
(function() {
  var state = {
    seed: 0x5EED0404,
    dropPct: 42,
    skewTicks: 4,
    fencingOn: false,
    shrunkMask: null
  };

  function mulberry32(a) {
    return function() {
      var t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Simulate 20 virtual ticks across Node 0 (Initial Leader, Epoch 1), Node 1, Node 2, and Shared Storage
  function runSimulation(seed, dropPct, skewTicks, fencingOn, faultMask) {
    var rng = mulberry32(seed >>> 0);
    var TICKS = 20;
    // Generate candidate network events at ticks 2, 5, 8, 11, 13, 16
    var candidateTicks = [2, 5, 8, 11, 14, 17];
    var faults = [];
    var messages = [];

    for (var i = 0; i < candidateTicks.length; i++) {
      var t = candidateTicks[i];
      var r1 = rng();
      var r2 = rng();
      var dropN0toN1 = (r1 * 100 < dropPct);
      var delayWrite = (r2 * 100 < dropPct * 0.85) ? 3 : 0;
      if (faultMask && !faultMask[i]) {
        dropN0toN1 = false;
        delayWrite = 0;
      }
      faults.push({ idx: i, t: t, dropHb: dropN0toN1, delayWrite: delayWrite });
    }

    // Track leader epochs & lease beliefs
    // Node 0 holds lease until virtual tick (10 + skewTicks) due to local slow monotonic clock!
    // Node 1 & Node 2 time out Node 0 if 2 consecutive heartbeats (t=5, t=8 or t=8, t=11) drop!
    var missedHb = 0;
    var n1ElectionTick = -1;
    var n0LeaseEnd = 10 + skewTicks;

    faults.forEach(function(f) {
      if (f.t <= 14) {
        if (f.dropHb) {
          missedHb++;
          messages.push({ from: 0, to: 1, tSend: f.t, tRecv: f.t + 1, kind: 'hb', dropped: true });
          if (missedHb >= 2 && n1ElectionTick < 0) {
            n1ElectionTick = f.t + 2;
          }
        } else {
          missedHb = 0;
          messages.push({ from: 0, to: 1, tSend: f.t, tRecv: f.t + 1, kind: 'hb', dropped: false });
        }
      }
    });

    // Storage max_epoch starts at 1; if N1 elected at n1ElectionTick, N1 bumps storage max_epoch=2 at n1ElectionTick+1
    var storeEpoch2At = n1ElectionTick > 0 ? n1ElectionTick + 1 : 999;
    var violation = null;
    var fencedBlocked = null;

    // Check writes from N0 (Epoch 1) during ticks where N0 still believes its lease is valid (t <= n0LeaseEnd)
    faults.forEach(function(f) {
      if (f.t <= n0LeaseEnd && f.t >= 8) {
        var arrival = f.t + 1 + f.delayWrite;
        if (arrival <= 19) {
          var staleWrite = (n1ElectionTick > 0 && arrival > storeEpoch2At);
          if (staleWrite) {
            if (fencingOn) {
              fencedBlocked = { tSend: f.t, tArrive: arrival };
              messages.push({ from: 0, to: 3, tSend: f.t, tRecv: arrival, kind: 'fenced', dropped: false });
            } else {
              if (!violation) violation = { tSend: f.t, tArrive: arrival, n1Start: n1ElectionTick };
              messages.push({ from: 0, to: 3, tSend: f.t, tRecv: arrival, kind: 'corrupt', dropped: false });
            }
          } else {
            messages.push({ from: 0, to: 3, tSend: f.t, tRecv: arrival, kind: 'write1', dropped: false });
          }
        }
      }
    });

    if (n1ElectionTick > 0 && storeEpoch2At <= 19) {
      messages.push({ from: 1, to: 2, tSend: n1ElectionTick, tRecv: n1ElectionTick + 1, kind: 'vote', dropped: false });
      messages.push({ from: 1, to: 3, tSend: n1ElectionTick, tRecv: storeEpoch2At, kind: 'write2', dropped: false });
    }

    var activeFaultCount = faults.filter(function(f) { return f.dropHb || f.delayWrite > 0; }).length;
    if (skewTicks > 0 && (!faultMask || faultMask.skew !== false)) activeFaultCount += 1;

    return {
      n0LeaseEnd: Math.min(TICKS - 1, n0LeaseEnd),
      n1ElectionTick: n1ElectionTick,
      storeEpoch2At: storeEpoch2At,
      messages: messages,
      violation: violation,
      fencedBlocked: fencedBlocked,
      faults: faults,
      activeFaultCount: activeFaultCount
    };
  }

  function shrinkSchedule() {
    var base = runSimulation(state.seed, state.dropPct, state.skewTicks, false, null);
    if (!base.violation) {
      state.shrunkMask = null;
      render();
      return;
    }
    var mask = [true, true, true, true, true, true];
    for (var i = 0; i < mask.length; i++) {
      var trial = mask.slice();
      trial[i] = false;
      var res = runSimulation(state.seed, state.dropPct, state.skewTicks, false, trial);
      if (res.violation) {
        mask = trial;
      }
    }
    // Also minimize skewTicks to minimal needed
    for (var sk = 0; sk < state.skewTicks; sk++) {
      var resSk = runSimulation(state.seed, state.dropPct, sk, false, mask);
      if (resSk.violation) {
        state.skewTicks = sk;
        document.getElementById('slSkew').value = String(sk);
        break;
      }
    }
    state.shrunkMask = mask;
    render();
  }

  document.querySelectorAll('[data-seed]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      state.seed = parseInt(btn.getAttribute('data-seed'), 10) >>> 0;
      state.dropPct = parseInt(btn.getAttribute('data-drop'), 10);
      state.skewTicks = parseInt(btn.getAttribute('data-skew'), 10);
      state.shrunkMask = null;
      document.getElementById('slDrop').value = String(state.dropPct);
      document.getElementById('slSkew').value = String(state.skewTicks);
      document.querySelectorAll('[data-seed]').forEach(function(b) { b.classList.toggle('active', b === btn); });
      render();
    });
  });

  document.getElementById('btnRand').addEventListener('click', function() {
    state.seed = ((Math.random() * 0xFFFFFFFF) >>> 0) || 0x1337BEEF;
    state.shrunkMask = null;
    document.querySelectorAll('[data-seed]').forEach(function(b) { b.classList.remove('active'); });
    render();
  });

  document.getElementById('btnShrink').addEventListener('click', shrinkSchedule);

  document.getElementById('btnFence').addEventListener('click', function() {
    state.fencingOn = !state.fencingOn;
    this.textContent = 'Fencing Token Guard: ' + (state.fencingOn ? 'ON (Epoch CAS)' : 'OFF');
    this.classList.toggle('guard-on', state.fencingOn);
    render();
  });

  document.getElementById('slDrop').addEventListener('input', function() {
    state.dropPct = parseInt(this.value, 10);
    state.shrunkMask = null;
    render();
  });

  document.getElementById('slSkew').addEventListener('input', function() {
    state.skewTicks = parseInt(this.value, 10);
    state.shrunkMask = null;
    render();
  });

  function render() {
    document.getElementById('lblDrop').textContent = state.dropPct + '%';
    document.getElementById('lblSkew').textContent = '+' + state.skewTicks + ' ticks';
    var hex = '0x' + (state.seed >>> 0).toString(16).toUpperCase().padStart(8, '0');
    document.getElementById('seedHeader').textContent =
      'SEED = ' + hex + (state.shrunkMask ? ' // SHRUNK MINIMAL SCHEDULE' : ' // DETERMINISTIC REPLAY');

    var sim = runSimulation(state.seed, state.dropPct, state.skewTicks, state.fencingOn, state.shrunkMask);

    var svg = document.getElementById('svgSim');
    var L = 112, R = 656, W = R - L;
    var lanes = [
      { y: 38, name: 'Node 0 (Leader e1)' },
      { y: 88, name: 'Node 1 (Candidate)' },
      { y: 138, name: 'Node 2 (Voter)' },
      { y: 188, name: 'Storage (KV Log)' }
    ];
    function xOf(t) { return L + (t / 20) * W; }

    var out = [];
    // Vertical tick markers
    for (var t = 0; t <= 20; t += 2) {
      var tx = xOf(t);
      out.push('<line x1="' + tx + '" y1="18" x2="' + tx + '" y2="202" stroke="var(--border)" stroke-dasharray="2,3" stroke-width="0.7"/>');
      out.push('<text x="' + tx + '" y="13" text-anchor="middle" fill="var(--muted)" font-size="8.5">t=' + t + '</text>');
    }

    // Lease bars
    out.push('<rect x="' + xOf(0) + '" y="31" width="' + (xOf(sim.n0LeaseEnd) - xOf(0)) + '" height="14" fill="var(--accent)" opacity="0.22" stroke="var(--accent)" stroke-width="1"/>');
    if (state.skewTicks > 0) {
      out.push('<rect x="' + xOf(10) + '" y="31" width="' + (xOf(sim.n0LeaseEnd) - xOf(10)) + '" height="14" fill="var(--warn)" opacity="0.32" stroke="var(--warn)" stroke-dasharray="2,2"/>');
      out.push('<text x="' + xOf(10.2) + '" y="27" fill="var(--warn)" font-size="8">CLOCK DRIFT LEASE OVERRUN</text>');
    }

    if (sim.n1ElectionTick > 0) {
      out.push('<rect x="' + xOf(sim.n1ElectionTick) + '" y="81" width="' + (xOf(20) - xOf(sim.n1ElectionTick)) + '" height="14" fill="var(--ok)" opacity="0.22" stroke="var(--ok)" stroke-width="1"/>');
      out.push('<text x="' + xOf(sim.n1ElectionTick) + '" y="77" fill="var(--ok)" font-size="8.5" font-weight="700">ELECTED EPOCH 2</text>');
    }

    lanes.forEach(function(ln) {
      out.push('<text x="8" y="' + (ln.y + 4) + '" fill="var(--head)" font-size="10" font-weight="600">' + ln.name + '</text>');
      out.push('<line x1="' + L + '" y1="' + ln.y + '" x2="' + R + '" y2="' + ln.y + '" stroke="var(--fg)" stroke-width="1.1"/>');
    });

    // Messages
    sim.messages.forEach(function(m) {
      var x1 = xOf(m.tSend), y1 = lanes[m.from].y;
      var x2 = xOf(m.tRecv), y2 = lanes[m.to].y;
      if (m.dropped) {
        var xm = (x1 + x2) / 2, ym = (y1 + y2) / 2;
        out.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + xm + '" y2="' + ym + '" stroke="var(--danger)" stroke-dasharray="3,2" stroke-width="1.3"/>');
        out.push('<text x="' + xm + '" y="' + (ym + 4) + '" text-anchor="middle" fill="var(--danger)" font-size="10" font-weight="700">&times;</text>');
      } else {
        var col = m.kind === 'corrupt' ? 'var(--danger)' :
                  m.kind === 'fenced'  ? 'var(--warn)' :
                  m.kind === 'write2'  ? 'var(--ok)' : 'var(--accent)';
        var sw = (m.kind === 'corrupt' || m.kind === 'fenced') ? 2.1 : 1.2;
        out.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + sw + '"/>');
        out.push('<circle cx="' + x2 + '" cy="' + y2 + '" r="3" fill="' + col + '"/>');
      }
    });

    if (sim.violation) {
      var vx = xOf(sim.violation.tArrive);
      out.push('<circle cx="' + vx + '" cy="188" r="8" fill="none" stroke="var(--danger)" stroke-width="2"/>');
      out.push('<text x="' + vx + '" y="213" text-anchor="middle" fill="var(--danger)" font-size="9" font-weight="700">STALE EPOCH-1 OVERWRITE!</text>');
    } else if (sim.fencedBlocked) {
      var fx = xOf(sim.fencedBlocked.tArrive);
      out.push('<rect x="' + (fx - 6) + '" y="182" width="12" height="12" fill="var(--bg)" stroke="var(--ok)" stroke-width="2"/>');
      out.push('<text x="' + fx + '" y="213" text-anchor="middle" fill="var(--ok)" font-size="9" font-weight="700">FENCED (1 &lt; max_epoch=2)</text>');
    }

    svg.innerHTML = out.join('');

    var vEl = document.getElementById('verdictText');
    if (sim.violation) {
      vEl.style.color = 'var(--danger)';
      vEl.textContent = 'INVARIANT VIOLATED at t=' + sim.violation.tArrive +
        ': Node 0 (expired Epoch 1 + clock skew) overwrote Epoch 2 data on Storage!';
    } else if (sim.fencedBlocked) {
      vEl.style.color = 'var(--ok)';
      vEl.textContent = 'LINEARIZABILITY PRESERVED: Storage rejected stale Epoch-1 packet at t=' +
        sim.fencedBlocked.tArrive + ' via monotonic fencing token.';
    } else {
      vEl.style.color = 'var(--ok)';
      vEl.textContent = 'SAFE TRACE: Single-leader lease invariant held across all 20 virtual ticks.';
    }

    document.getElementById('faultCountText').textContent =
      'Active Injected Faults: ' + sim.activeFaultCount + (state.shrunkMask ? ' (Minimal Counterexample)' : '');
  }

  render();
})();
</script>
</body>
</html>
```

---

## 5. Chaos Engineering & Production Game Days

Once DST has mathematically hardened your state machines against packet loss and clock drift, **Production Chaos Game Days** validate what simulation cannot: real AWS/GCP IAM permissions, Kubernetes `PodDisruptionBudget` misconfigurations, Envoy retry amplification storms, and human on-call diagnostic muscle memory.

Every production chaos experiment requires three non-negotiable guardrails before injection:
1. **Quantitative Steady-State Hypothesis**: Define measurable business metrics (e.g., `checkout_success_rate >= 99.92%` and `p99_latency_ms <= 280`), not just pod health checks.
2. **Scoped Blast Radius**: Inject faults onto a single availability zone, canary cell, or synthetic tenant header (`x-chaos-cohort: internal-canary`) first.
3. **Automated Dead-Man Kill Switch**: If error-budget burn exceeds $3\times$ baseline for $30\text{ s}$, an out-of-band watchdog immediately terminates fault injection without waiting for human intervention.
