# Design: Real-Time Live Auction System

> This is Whatnot's **core business**. The most likely system design question will touch on real-time bidding, auction state management, or concurrency at scale.

## Problem Statement

Design a real-time auction system where sellers broadcast live video and buyers bid on items in 30-60 second windows, supporting hundreds of thousands of concurrent users.

---

## Step 1: Requirements

### Functional Requirements

- Seller starts a livestream and creates auction items
- Buyers place bids in real-time during the auction window
- Support "Secret Max Bid" (proxy bidding) — system auto-bids up to user's maximum
- Auction timer with countdown (30-60 seconds per item)
- Winner determination and payment initiation
- Real-time price updates to all viewers
- "Buy It Now" fixed-price listings alongside auctions

### Non-Functional Requirements

- **Latency**: Bid processing < 100ms
- **Consistency**: No double-winning, no lost bids, correct winner
- **Availability**: 99.9% — auction downtime = lost revenue
- **Throughput**: Handle 583K concurrent viewers per stream (peak)
- **Ordering**: Bids must be processed in order (first valid bid wins ties)

### Out of Scope

- Video streaming infrastructure (see [05-LIVESTREAM-PLATFORM.md](05-LIVESTREAM-PLATFORM.md))
- Payment processing details
- Fraud detection

---

## Step 2: High-Level Design

```mermaid
flowchart TD
    Clients["Clients (iOS / Android / Web)"] -->|"WebSocket (Phoenix Channels)"| GW["API Gateway / Load Balancer"]
    GW --> Live["Live Service (Elixir)<br/>- Auction Engine<br/>- Chat<br/>- PubSub"]
    GW --> Main["Main Backend (Python)<br/>- User<br/>- Pay<br/>- Inv"]
    GW --> Admission["Admission Control (Go)"]
    Live --> Redis[("Redis<br/>(State / Lock)")]
    Main --> PG[("PostgreSQL<br/>(Persist)")]
    Live & Main --> Kafka["Kafka<br/>(Event Bus)"]
```

---

## Step 3: Deep Dive

### Auction State Machine

```mermaid
flowchart TD
    Created["CREATED"] -->|"seller starts item"| Active["ACTIVE"]
    Active -->|"first bid"| Bidding["BIDDING"]
    Bidding -->|"bid extends timer / new bid (resets timer)"| Active
    Bidding -->|"timer expires"| Closing["CLOSING<br/>(final 5s, no extensions)"]
    Closing --> Sold["SOLD"]
    Closing --> NoSale["NO_SALE"]
```

### Auction GenServer (Elixir Process)

Each auction item runs as an isolated Elixir GenServer process:

```mermaid
flowchart TD
    subgraph GenServer["Auction GenServer"]
        State["State:<br/>- item_id<br/>- current_price<br/>- current_winner<br/>- max_bids: %{user =&gt; amount}<br/>- timer_ref<br/>- bid_history: []<br/>- status: :active / :closing"]
        Messages["Messages:<br/>- {:place_bid, user, amount}<br/>- {:place_max_bid, user, max}<br/>- :timer_tick<br/>- :close_auction"]
        Messages --> State
    end
```

**Why GenServer?**

- Single-process = serialized bid processing = no race conditions
- Each auction is isolated — one crash doesn't affect others
- Erlang/OTP supervision tree auto-restarts crashed processes
- Horde distributes processes across cluster nodes

### Bid Processing Flow

```mermaid
sequenceDiagram
    participant C as "Client"
    participant G as "GenServer"
    participant P as "PubSub"
    participant A as "All Clients"

    C->>G: place_bid($50)
    Note over G: Validate bid:<br/>- bid > current_price?<br/>- user authenticated?<br/>- auction still active?
    Note over G: Check max bids:<br/>- any proxy bid beats $50?<br/>- if yes, auto-increment
    Note over G: Update state:<br/>- new_price = $51<br/>- winner = proxy_bidder<br/>- reset timer
    G->>P: broadcast
    P->>A: price_update
    P->>A: outbid_notice
    G-->>C: bid_result
```

### Secret Max Bid (Proxy Bidding)

This is a key Whatnot feature. The system auto-bids on behalf of users:

```
Example:
- Alice sets max bid: $100
- Bob bids: $30
- System auto-bids for Alice: $31 (one increment above Bob)
- Carol bids: $50
- System auto-bids for Alice: $51
- Dave bids: $110
- Alice is outbid (her max was $100)
- Dave wins at $101 (one increment above Alice's max)
```

**Implementation rules:**

1. Max bids are stored privately in GenServer state (not broadcast)
2. When a new bid arrives, check all max bids for auto-response
3. New price = min(highest_max_bid, second_highest_max_bid + increment)
4. Notify outbid users immediately
5. If two users have the same max bid, earlier bid wins (FIFO ordering)

```html preview title="Elixir GenServer Live Auction & Secret Max Bid (Proxy Bidding + Anti-Sniping) Stepper"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --panel-alt: #f1f5f9;
    --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --accent: var(--docs-accent, #2563eb);
    --good: #059669; --warn: #d97706; --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
      --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
      --good: #3fb950; --warn: #d29922; --bad: #f85149;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
    --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
    --good: #3fb950; --warn: #d29922; --bad: #f85149;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px; line-height: 1.45;
  }
  .wrap { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
  .toolbar {
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px;
    padding: 10px 12px; display: flex; flex-wrap: wrap; gap: 6px;
    align-items: center; justify-content: space-between;
  }
  .btn-group { display: flex; flex-wrap: wrap; gap: 6px; }
  .btn {
    appearance: none; border: 1px solid var(--border); background: var(--panel-alt);
    color: var(--ink); border-radius: 7px; padding: 6px 10px; font-size: 12px;
    font-weight: 600; cursor: pointer; transition: all 0.15s ease;
  }
  .btn:hover:not(:disabled) { border-color: var(--accent); }
  .btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .btn.primary { background: var(--accent); color: #ffffff; border-color: var(--accent); }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 10px 12px;
  }
  .event-strip {
    margin-top: 8px; background: var(--panel-alt); border: 1px solid var(--border);
    border-radius: 8px; padding: 7px 10px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px;
    font-variant-numeric: tabular-nums;
  }
  .metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
    gap: 8px;
  }
  .kpi {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 10px; font-variant-numeric: tabular-nums;
  }
  .kpi .k-label { font-size: 11px; color: var(--muted); }
  .kpi .k-val { font-size: 16px; font-weight: 700; margin-top: 2px; }
  .kpi .k-sub { font-size: 11px; color: var(--muted); margin-top: 1px; }
  .good { color: var(--good); }
  .warn { color: var(--warn); }
  .bad { color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <div class="btn-group">
      <button class="btn primary" id="btn-step" type="button">Next Walkthrough Step (1 / 6) &rarr;</button>
      <button class="btn" id="btn-bob" type="button">Bob Manual +$10</button>
      <button class="btn" id="btn-alice" type="button">Alice Max +$30</button>
      <button class="btn" id="btn-tie" type="button">Carol Tie Top Max</button>
      <button class="btn" id="btn-snipe" type="button">Snipe at t=3s (+10s)</button>
    </div>
    <div class="btn-group">
      <button class="btn" id="btn-reset" type="button">Reset Auction</button>
    </div>
  </div>

  <div class="card">
    <svg viewBox="0 0 860 232" width="100%" height="auto" role="img" aria-label="Elixir AuctionGenServer Private State vs Public Phoenix PubSub Clearing Price">
      <defs>
        <marker id="arrA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--muted)" />
        </marker>
      </defs>

      <!-- Left: Serialized GenServer Mailbox -->
      <rect x="10" y="12" width="205" height="208" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5" />
      <text x="22" y="32" fill="var(--ink)" font-size="12" font-weight="700">1. GenServer Mailbox (FIFO)</text>
      <text x="22" y="48" fill="var(--muted)" font-size="10.5">Single BEAM PID = Zero Race Locks</text>
      <g id="mailbox-list" transform="translate(22, 62)"></g>

      <line x1="215" y1="116" x2="245" y2="116" stroke="var(--muted)" stroke-width="1.6" marker-end="url(#arrA)" />

      <!-- Center: Private GenServer State Vault (max_bids) -->
      <rect x="249" y="12" width="356" height="208" rx="8" fill="var(--panel-alt)" stroke="var(--accent)" stroke-width="1.8" />
      <text x="263" y="32" fill="var(--ink)" font-size="12" font-weight="700">2. Private GenServer State (max_bids — Never Broadcast)</text>
      <text x="263" y="48" fill="var(--muted)" font-size="10.5">Clearing Rule: min(top_max, second_max + $1) | Tie-break: earliest seq</text>
      <g id="bidders-bars" transform="translate(263, 64)"></g>

      <line x1="605" y1="116" x2="635" y2="116" stroke="var(--muted)" stroke-width="1.6" marker-end="url(#arrA)" />

      <!-- Right: Public Phoenix.PubSub Fan-Out -->
      <rect x="639" y="12" width="211" height="208" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5" />
      <text x="652" y="32" fill="var(--ink)" font-size="12" font-weight="700">3. Phoenix.PubSub (583K)</text>
      <text x="652" y="48" fill="var(--muted)" font-size="10.5">Public WebSocket Broadcast</text>

      <rect x="652" y="60" width="185" height="64" rx="7" fill="var(--panel)" stroke="var(--border)" />
      <text x="664" y="78" fill="var(--muted)" font-size="10.5">PUBLIC CLEARING PRICE</text>
      <text x="664" y="108" fill="var(--good)" font-size="24" font-weight="800" id="pub-price">$10</text>
      <text x="826" y="106" text-anchor="end" fill="var(--ink)" font-size="12" font-weight="700" id="pub-winner">No bids</text>

      <rect x="652" y="134" width="185" height="40" rx="7" fill="var(--panel)" stroke="var(--border)" />
      <text x="664" y="151" fill="var(--muted)" font-size="10.5">COUNTDOWN / ANTI-SNIPE</text>
      <text x="664" y="167" fill="var(--ink)" font-size="12.5" font-weight="700" id="pub-timer">30s remaining</text>

      <text x="652" y="196" fill="var(--warn)" font-size="11" font-weight="600" id="pub-outbid">Outbid Notice: —</text>
      <text x="652" y="211" fill="var(--muted)" font-size="10.5" id="pub-seq">Events processed: 0</text>
    </svg>

    <div class="event-strip" id="trace-line">
      [GenServer #PID&lt;0.491.0&gt;] Item "PSA 10 Charizard" active at $10 starting floor. Click "Next Walkthrough Step" to step through Secret Max Bid invariants.
    </div>
  </div>

  <div class="metrics">
    <div class="kpi">
      <div class="k-label">Public Price vs Hidden Ceiling</div>
      <div class="k-val good" id="kpi-spread">$10 / $0</div>
      <div class="k-sub" id="kpi-spread-sub">Buyer surplus protected privately</div>
    </div>
    <div class="kpi">
      <div class="k-label">Leader &amp; Sequence Priority</div>
      <div class="k-val" id="kpi-leader">None</div>
      <div class="k-sub" id="kpi-leader-sub">FIFO seq breaks exact ties</div>
    </div>
    <div class="kpi">
      <div class="k-label">Anti-Sniping Timer</div>
      <div class="k-val" id="kpi-timer">30s (ACTIVE)</div>
      <div class="k-sub" id="kpi-timer-sub">Bids at &lt;10s extend clock to 10s</div>
    </div>
    <div class="kpi">
      <div class="k-label">Self-Increment Guard</div>
      <div class="k-val good" id="kpi-guard">ENFORCED</div>
      <div class="k-sub" id="kpi-guard-sub">Leader max raise keeps price flat</div>
    </div>
  </div>
</div>

<script>
(function() {
  var state;
  var scriptSteps = [
    { user: 'Alice', bid: 100, kind: 'max', timerBefore: 26, note: 'Step 1: Alice sets Secret Max $100 -> lone bidder enters at $11 ($10 + $1), keeping $89 ceiling hidden.' },
    { user: 'Alice', bid: 120, kind: 'max', timerBefore: 22, note: 'Step 2: Alice raises own Secret Max $100 -> $120 while leading -> Public price stays $11 (NO self-increment!).' },
    { user: 'Bob', bid: 35, kind: 'manual', timerBefore: 18, note: 'Step 3: Bob bids $35 manually -> GenServer auto-increments Alice to $36 (Bob + $1) & sends Bob outbid_notice.' },
    { user: 'Carol', bid: 120, kind: 'max', timerBefore: 12, note: 'Step 4: Carol sets Max $120 tying Alice ($120) -> Price jumps to $120, but Alice KEEPS lead via earlier FIFO seq #2 < #4!' },
    { user: 'Dave', bid: 140, kind: 'max', timerBefore: 3, note: 'Step 5: Dave snipes with Max $140 at t=3s -> Dave wins lead at $121 ($120 + $1) & anti-sniping extends timer 3s -> 10s!' },
    { user: 'Bob', bid: 115, kind: 'manual', timerBefore: 8, note: 'Step 6: Bob tries $115 (<= $121 current_price) -> GenServer REJECTS invalid bid immediately without mutating state.' }
  ];

  function resetState() {
    state = {
      currentPrice: 10,
      currentWinner: null,
      maxBids: {}, // user -> { max, seq }
      seq: 0,
      stepIdx: 0,
      timer: 30,
      snipeExtended: false,
      outbidUser: '—',
      mailbox: [],
      trace: '[GenServer #PID<0.491.0>] Item "PSA 10 Charizard" active at $10 floor. Click "Next Walkthrough Step" or place custom bids.'
    };
  }

  function applyBid(user, amount, kind, forcedTimer) {
    if (typeof forcedTimer === 'number') state.timer = forcedTimer;
    var nextSeq = state.seq + 1;

    if (amount <= state.currentPrice) {
      state.mailbox.unshift({ seq: nextSeq, text: 'REJECT ' + user + ' $' + amount + ' (<= $' + state.currentPrice + ')', bad: true });
      state.mailbox = state.mailbox.slice(0, 5);
      state.seq = nextSeq;
      state.trace = '[GenServer REJECT seq#' + nextSeq + '] ' + user + ' bid $' + amount + ' rejected: must strictly exceed current_price $' + state.currentPrice + '.';
      render();
      return;
    }

    var existing = state.maxBids[user];
    if (existing && amount <= existing.max) {
      state.mailbox.unshift({ seq: nextSeq, text: 'REJECT ' + user + ' $' + amount + ' (<= own $' + existing.max + ')', bad: true });
      state.mailbox = state.mailbox.slice(0, 5);
      state.seq = nextSeq;
      state.trace = '[GenServer REJECT seq#' + nextSeq + '] ' + user + ' already holds higher/equal secret max $' + existing.max + '.';
      render();
      return;
    }

    state.seq = nextSeq;
    var prevWinner = state.currentWinner;
    var prevPrice = state.currentPrice;
    state.maxBids[user] = { max: amount, seq: nextSeq };

    var entries = Object.keys(state.maxBids).map(function(u) {
      return { user: u, max: state.maxBids[u].max, seq: state.maxBids[u].seq };
    });
    entries.sort(function(a, b) {
      if (b.max !== a.max) return b.max - a.max;
      return a.seq - b.seq; // FIFO tie-breaker
    });

    var top = entries[0];
    if (entries.length === 1) {
      if (prevWinner === top.user) {
        state.currentPrice = prevPrice; // no self-increment!
      } else {
        state.currentPrice = Math.min(top.max, prevPrice + 1);
      }
      state.currentWinner = top.user;
      state.outbidUser = '—';
    } else {
      var second = entries[1];
      state.currentPrice = Math.max(prevPrice, Math.min(second.max + 1, top.max));
      state.currentWinner = top.user;
      state.outbidUser = top.user === user ? (prevWinner && prevWinner !== user ? prevWinner : second.user) : user;
    }

    state.snipeExtended = false;
    if (state.timer < 10) {
      state.timer = 10;
      state.snipeExtended = true;
    }

    state.mailbox.unshift({
      seq: nextSeq,
      text: '#' + nextSeq + ' ' + user + (kind === 'max' ? ' max:$' : ' bid:$') + amount,
      bad: false
    });
    state.mailbox = state.mailbox.slice(0, 5);
  }

  function render() {
    var stepBtn = document.getElementById('btn-step');
    if (state.stepIdx < scriptSteps.length) {
      stepBtn.textContent = 'Next Walkthrough Step (' + (state.stepIdx + 1) + ' / ' + scriptSteps.length + ') →';
      stepBtn.disabled = false;
    } else {
      stepBtn.textContent = 'Walkthrough Complete (Use Custom Buttons)';
      stepBtn.disabled = true;
    }

    // Mailbox SVG
    var mbG = document.getElementById('mailbox-list');
    while (mbG.firstChild) mbG.removeChild(mbG.firstChild);
    if (state.mailbox.length === 0) {
      var emptyT = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      emptyT.setAttribute('x', '0');
      emptyT.setAttribute('y', '20');
      emptyT.setAttribute('fill', 'var(--muted)');
      emptyT.setAttribute('font-size', '11');
      emptyT.textContent = 'Mailbox idle — awaiting frame...';
      mbG.appendChild(emptyT);
    } else {
      state.mailbox.forEach(function(m, idx) {
        var y = idx * 29;
        var r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        r.setAttribute('x', '0');
        r.setAttribute('y', String(y));
        r.setAttribute('width', '181');
        r.setAttribute('height', '24');
        r.setAttribute('rx', '5');
        r.setAttribute('fill', 'var(--panel)');
        r.setAttribute('stroke', m.bad ? 'var(--bad)' : (idx === 0 ? 'var(--accent)' : 'var(--border)'));
        mbG.appendChild(r);

        var t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', '8');
        t.setAttribute('y', String(y + 16));
        t.setAttribute('fill', m.bad ? 'var(--bad)' : 'var(--ink)');
        t.setAttribute('font-size', '10.8');
        t.setAttribute('font-weight', idx === 0 ? '700' : '500');
        t.textContent = m.text;
        mbG.appendChild(t);
      });
    }

    // Bidders Private Vault Bars
    var bG = document.getElementById('bidders-bars');
    while (bG.firstChild) bG.removeChild(bG.firstChild);
    var entries = Object.keys(state.maxBids).map(function(u) {
      return { user: u, max: state.maxBids[u].max, seq: state.maxBids[u].seq };
    }).sort(function(a, b) {
      return b.max !== a.max ? b.max - a.max : a.seq - b.seq;
    });

    var scaleMax = Math.max(150, entries.length ? entries[0].max + 20 : 150);
    var barAreaW = 215;

    if (entries.length === 0) {
      var noB = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      noB.setAttribute('x', '0');
      noB.setAttribute('y', '24');
      noB.setAttribute('fill', 'var(--muted)');
      noB.setAttribute('font-size', '11');
      noB.textContent = 'max_bids = %{} (No proxy ceilings registered yet)';
      bG.appendChild(noB);
    } else {
      entries.slice(0, 4).forEach(function(e, i) {
        var y = i * 34;
        var isWin = e.user === state.currentWinner;
        var lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        lbl.setAttribute('x', '0');
        lbl.setAttribute('y', String(y + 17));
        lbl.setAttribute('fill', 'var(--ink)');
        lbl.setAttribute('font-size', '11.5');
        lbl.setAttribute('font-weight', isWin ? '700' : '500');
        lbl.textContent = e.user + ' (seq#' + e.seq + ')';
        bG.appendChild(lbl);

        var w = Math.max(8, (e.max / scaleMax) * barAreaW);
        var br = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        br.setAttribute('x', '92');
        br.setAttribute('y', String(y + 3));
        br.setAttribute('width', String(w));
        br.setAttribute('height', '22');
        br.setAttribute('rx', '4');
        br.setAttribute('fill', isWin ? 'var(--good)' : 'var(--muted)');
        br.setAttribute('opacity', isWin ? '0.9' : '0.55');
        bG.appendChild(br);

        var valT = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        valT.setAttribute('x', String(98 + w));
        valT.setAttribute('y', String(y + 18));
        valT.setAttribute('fill', isWin ? 'var(--good)' : 'var(--ink)');
        valT.setAttribute('font-size', '11');
        valT.setAttribute('font-weight', '700');
        valT.textContent = '$' + e.max;
        bG.appendChild(valT);
      });

      // Vertical dashed line showing Public Clearing Price across private ceilings
      var pubX = 92 + (state.currentPrice / scaleMax) * barAreaW;
      var pLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      pLine.setAttribute('x1', String(pubX));
      pLine.setAttribute('y1', '0');
      pLine.setAttribute('x2', String(pubX));
      pLine.setAttribute('y2', '136');
      pLine.setAttribute('stroke', 'var(--warn)');
      pLine.setAttribute('stroke-width', '2');
      pLine.setAttribute('stroke-dasharray', '4 2');
      bG.appendChild(pLine);

      var pCap = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      pCap.setAttribute('x', String(Math.min(240, Math.max(92, pubX - 20))));
      pCap.setAttribute('y', '149');
      pCap.setAttribute('fill', 'var(--warn)');
      pCap.setAttribute('font-size', '10.5');
      pCap.setAttribute('font-weight', '700');
      pCap.textContent = 'Clearing Price = $' + state.currentPrice;
      bG.appendChild(pCap);
    }

    // Public Broadcast Card
    document.getElementById('pub-price').textContent = '$' + state.currentPrice;
    document.getElementById('pub-winner').textContent = state.currentWinner ? state.currentWinner + ' leads' : 'No bids';
    var tEl = document.getElementById('pub-timer');
    tEl.textContent = state.snipeExtended ? state.timer + 's (+ANTI-SNIPE!)' : state.timer + 's remaining';
    tEl.setAttribute('fill', state.snipeExtended ? 'var(--warn)' : 'var(--ink)');
    document.getElementById('pub-outbid').textContent = 'Outbid Notice: ' + state.outbidUser;
    document.getElementById('pub-seq').textContent = 'Events processed: ' + state.seq;

    document.getElementById('trace-line').textContent = state.trace;

    var topMax = entries.length ? entries[0].max : 0;
    document.getElementById('kpi-spread').textContent = '$' + state.currentPrice + ' / $' + topMax;
    document.getElementById('kpi-spread-sub').textContent = topMax > state.currentPrice
      ? '$' + (topMax - state.currentPrice) + ' proxy headroom hidden'
      : 'At full ceiling or floor';

    document.getElementById('kpi-leader').textContent = state.currentWinner
      ? state.currentWinner + ' (seq#' + state.maxBids[state.currentWinner].seq + ')'
      : 'None';
    document.getElementById('kpi-timer').textContent = state.snipeExtended ? '10s (EXTENDED)' : state.timer + 's (ACTIVE)';
    document.getElementById('kpi-timer').className = 'k-val ' + (state.snipeExtended ? 'warn' : '');
  }

  document.getElementById('btn-step').addEventListener('click', function() {
    if (state.stepIdx >= scriptSteps.length) return;
    var s = scriptSteps[state.stepIdx];
    state.stepIdx += 1;
    applyBid(s.user, s.bid, s.kind, s.timerBefore);
    state.trace = '[Walkthrough ' + state.stepIdx + '/' + scriptSteps.length + '] ' + s.note;
    render();
  });

  document.getElementById('btn-bob').addEventListener('click', function() {
    var amt = state.currentPrice + 10;
    applyBid('Bob', amt, 'manual', Math.max(12, state.timer - 2));
    state.trace = '[Manual Bid] Bob bid $' + amt + ' -> Winner is ' + state.currentWinner + ' at clearing price $' + state.currentPrice + '.';
    render();
  });

  document.getElementById('btn-alice').addEventListener('click', function() {
    var base = state.maxBids.Alice ? state.maxBids.Alice.max : state.currentPrice;
    var amt = Math.max(state.currentPrice + 20, base + 30);
    var wasLeading = state.currentWinner === 'Alice';
    applyBid('Alice', amt, 'max', Math.max(12, state.timer - 2));
    state.trace = wasLeading
      ? '[Secret Max Raise] Alice raised own max to $' + amt + ' while leading -> Public price stayed $' + state.currentPrice + ' (zero self-increment!).'
      : '[Secret Max Bid] Alice registered secret max $' + amt + ' -> Public clearing price is $' + state.currentPrice + '.';
    render();
  });

  document.getElementById('btn-tie').addEventListener('click', function() {
    var topMax = state.currentPrice + 25;
    Object.keys(state.maxBids).forEach(function(u) {
      if (state.maxBids[u].max > topMax) topMax = state.maxBids[u].max;
    });
    var challenger = state.currentWinner === 'Carol' ? 'Eve' : 'Carol';
    applyBid(challenger, topMax, 'max', Math.max(12, state.timer - 2));
    state.trace = '[FIFO Tie-Break] ' + challenger + ' matched top secret max $' + topMax + ' -> Price moved to $' + state.currentPrice + ', earlier seq holder (' + state.currentWinner + ') keeps the lead!';
    render();
  });

  document.getElementById('btn-snipe').addEventListener('click', function() {
    var topMax = state.currentPrice;
    Object.keys(state.maxBids).forEach(function(u) {
      if (state.maxBids[u].max > topMax) topMax = state.maxBids[u].max;
    });
    var amt = topMax + 15;
    applyBid('Dave', amt, 'max', 3);
    state.trace = '[Anti-Snipe Triggered] Dave bid $' + amt + ' with 3s left -> Timer extended back to 10s so rival bidders on Phoenix Channels can respond!';
    render();
  });

  document.getElementById('btn-reset').addEventListener('click', function() {
    resetState();
    render();
  });

  resetState();
  render();
})();
</script>
</body>
</html>
```

### Data Model

```sql
-- Auction items
CREATE TABLE auction_items (
    id           UUID PRIMARY KEY,
    stream_id    UUID NOT NULL REFERENCES streams(id),
    seller_id    UUID NOT NULL REFERENCES users(id),
    title        VARCHAR(255) NOT NULL,
    description  TEXT,
    starting_bid INTEGER NOT NULL DEFAULT 1,  -- cents
    current_bid  INTEGER,
    winner_id    UUID REFERENCES users(id),
    status       VARCHAR(20) NOT NULL DEFAULT 'created',
    started_at   TIMESTAMPTZ,
    ended_at     TIMESTAMPTZ,
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Bid history (append-only event log)
CREATE TABLE bids (
    id           UUID PRIMARY KEY,
    item_id      UUID NOT NULL REFERENCES auction_items(id),
    user_id      UUID NOT NULL REFERENCES users(id),
    amount       INTEGER NOT NULL,  -- cents
    bid_type     VARCHAR(20) NOT NULL,  -- 'manual', 'proxy', 'buy_now'
    created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_bids_item_time ON bids(item_id, created_at);

-- Secret max bids (private)
CREATE TABLE max_bids (
    id           UUID PRIMARY KEY,
    item_id      UUID NOT NULL REFERENCES auction_items(id),
    user_id      UUID NOT NULL REFERENCES users(id),
    max_amount   INTEGER NOT NULL,  -- cents
    created_at   TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(item_id, user_id)
);
```

### API Design

```graphql
# Mutations
mutation PlaceBid($itemId: ID!, $amount: Int!) {
  placeBid(itemId: $itemId, amount: $amount) {
    success
    currentPrice
    isWinning
    error
  }
}

mutation PlaceMaxBid($itemId: ID!, $maxAmount: Int!) {
  placeMaxBid(itemId: $itemId, maxAmount: $maxAmount) {
    success
    currentPrice
    isWinning
    error
  }
}

# Subscriptions (via Phoenix Channels / WebSocket)
subscription AuctionUpdates($streamId: ID!) {
  auctionUpdate(streamId: $streamId) {
    itemId
    currentPrice
    currentWinner # display name only
    timeRemaining
    status
    bidCount
  }
}
```

---

## Step 4: Scaling & Trade-offs

### Scaling Strategies

**Horizontal scaling of GenServers:**

- Horde distributes auction processes across Elixir cluster nodes
- Each node handles subset of active auctions
- Process migration on node failure via Horde handoff

**Read scaling (viewer fan-out):**

- 583K viewers don't all connect to the auction GenServer
- Phoenix PubSub broadcasts state changes to all subscribers
- PubSub shards across nodes to distribute fan-out load
- Consider tiered fan-out: GenServer → PubSub nodes → edge nodes → clients

```mermaid
flowchart TD
    Auction["Auction GenServer"] -->|"broadcast"| N1["PubSub Node 1<br/>(200K connections)"]
    Auction -->|"broadcast"| N2["PubSub Node 2<br/>(200K connections)"]
    Auction -->|"broadcast"| N3["PubSub Node 3<br/>(183K connections)"]
```

### Failure Handling

| Failure           | Solution                                                            |
| ----------------- | ------------------------------------------------------------------- |
| GenServer crash   | OTP supervisor restarts, recovers state from Redis snapshot         |
| Node failure      | Horde migrates processes to healthy nodes                           |
| Network partition | Auction pauses, resumes when healed (consistency over availability) |
| Redis failure     | Fall back to GenServer in-memory state + PostgreSQL event log       |
| Duplicate bids    | Idempotency key per bid (user_id + item_id + amount + timestamp)    |

### Trade-offs Discussed

| Decision                      | Choice                           | Why                                                     |
| ----------------------------- | -------------------------------- | ------------------------------------------------------- |
| Consistency vs Availability   | **Consistency**                  | Wrong winner is worse than brief downtime               |
| Single process vs distributed | **Single GenServer** per auction | Serialized bids eliminate race conditions               |
| In-memory vs persistent       | **Both**                         | In-memory for speed, persist to Kafka/DB for durability |
| WebSocket vs polling          | **WebSocket**                    | Real-time requirements demand push, not pull            |
| SQL vs NoSQL for bids         | **SQL (append-only)**            | Audit trail, ACID guarantees for financial data         |

### Monitoring & Observability

- **Bid latency percentiles**: p50, p95, p99 (target: p99 < 100ms)
- **Auction completion rate**: % of auctions that result in a sale
- **GenServer mailbox depth**: Early warning for processing backlog
- **WebSocket connection count**: Per-node and per-stream
- **Bid conflict rate**: How often proxy bids trigger (measure feature usage)
