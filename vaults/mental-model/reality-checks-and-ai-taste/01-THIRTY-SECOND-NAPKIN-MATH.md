# Back-of-the-Napkin Math: Kill Impossible Ideas in 30 Seconds

Most doomed projects do not fail because the team lacked grit. They fail because nobody spent thirty seconds multiplying three numbers before booking six months of meetings. A slick slide deck can paper over almost anything—until physics or basic arithmetic sends the bill.

You do not need a spreadsheet to spot a dead-on-arrival pitch. Memorize **six pocket anchor numbers**, round everything aggressively (off by 20% does not matter; off by 10x kills you), and run a quick smoke test on the back of a coffee napkin before writing a line of code or signing a lease.

---

## The 6 Pocket Anchor Numbers

Human brains are awful at telling a nanosecond from a millisecond. For the first three latency anchors below, scale **100 nanoseconds up to 1 second**—about the time it takes to glance at a sticky note—so the speed gaps burn into memory forever. Pair them with three everyday traffic and AI cost anchors, and you can sanity-check almost any pitch on sight:

| Anchor | Real Number | Everyday Mental Picture | What It Kills Instantly |
| :--- | :--- | :--- | :--- |
| **1. RAM read** | ~100 ns | **1 second** (at 100ns = 1s — glance at your desk) | "Our in-memory lookup is the bottleneck" |
| **2. NVMe SSD read** | ~0.1 ms | **17 minutes** (at 100ns = 1s — walk to get coffee) | Unindexed disk scans inside a hot loop |
| **3. Cross-ocean packet** | ~150 ms | **17 days** (at 100ns = 1s — a slow cargo voyage) | Chatty multi-region apps making 10 serial round-trips |
| **4. 1M requests / day** | ~12 req / sec | **~12 orders every second** (busy lunch counter, still light for a server) | "We need Kafka + Kubernetes on day one" |
| **5. 1 boring Postgres box** | 5,000+ reads / sec | **400x that lunch counter** on one $100 box | Premature sharding before you have real traffic |
| **6. Frontier AI agent run** | ~$0.05–$0.25 / task | **Handing out $10 bills** at a $9 buffet | "Unlimited autonomous AI for $9/month!" |

A distributed cluster only **earns its keep** once real traffic pushes past what a single server can chew through; at 12 requests a second, one boring Postgres box **barely breaks a sweat**.

> **The 10x Rounding Trick:** A day has 86,400 seconds—just call it **100,000**. A working year has ~2,000 hours—call a freelancer's billable year **1,000 hours** after sales, admin, and taxes. If an idea only pencils out when you need three decimal places, it does not pencil out.

---

## The 30-Second Napkin BS Detector

Pick any of the four real-world pitches below. Every pitch starts in its usual hyped state (**RED**). Drag the sliders to see where basic physics or unit economics finally flip **GREEN**.

```html preview title="30-Second Napkin BS Detector"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root { --panel:#fff; --subtle:#f1f5f9; --ink:#0f172a; --muted:#64748b; --border:#cbd5e1; --blue:#0284c7; --green:#059669; --green-bg:#ecfdf5; --rose:#e11d48; --rose-bg:#fff1f2; }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) { --panel:#111827; --subtle:#1e293b; --ink:#f1f5f9; --muted:#94a3b8; --border:#334155; --blue:#38bdf8; --green:#34d399; --green-bg:#064e3b; --rose:#fb7185; --rose-bg:#4c0519; }
  }
  :root[data-theme="dark"], .dark { --panel:#111827; --subtle:#1e293b; --ink:#f1f5f9; --muted:#94a3b8; --border:#334155; --blue:#38bdf8; --green:#34d399; --green-bg:#064e3b; --rose:#fb7185; --rose-bg:#4c0519; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .pitches { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  @media (max-width: 400px) { .pitches { grid-template-columns: 1fr; } }
  .pbtn { padding: 8px 10px; border-radius: 9px; border: 1.5px solid var(--border); background: var(--subtle); color: var(--muted); font-size: 12px; font-weight: 700; cursor: pointer; text-align: left; line-height: 1.25; }
  .pbtn.on { background: var(--blue); border-color: var(--blue); color: #fff; }
  .banner { border-radius: 10px; padding: 9px 11px; border: 1.5px solid var(--rose); background: var(--rose-bg); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; }
  .banner.pass { border-color: var(--green); background: var(--green-bg); }
  .btitle { font-size: 13px; font-weight: 800; color: var(--ink); }
  .badge { font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 999px; background: var(--rose); color: #fff; letter-spacing: 0.02em; }
  .banner.pass .badge { background: var(--green); }
  .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  @media (max-width: 360px) { .kpis { grid-template-columns: 1fr; } }
  .kpi { background: var(--subtle); border: 1px solid var(--border); border-radius: 8px; padding: 7px 8px; text-align: center; min-width: 0; }
  .kpi span { display: block; font-size: 10.5px; color: var(--muted); font-weight: 600; }
  .kpi strong { font-size: 14px; display: block; margin-top: 2px; }
  .track { height: 10px; border-radius: 999px; background: var(--subtle); border: 1px solid var(--border); overflow: hidden; }
  .fill { height: 100%; border-radius: 999px; transition: width 0.2s ease, background 0.2s ease; }
  .box { background: var(--subtle); border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 9px; }
  .ctrl { display: flex; flex-direction: column; gap: 3px; }
  .ctrl-h { display: flex; justify-content: space-between; gap: 6px; font-size: 12px; font-weight: 700; }
  .ctrl-h em { font-style: normal; color: var(--blue); }
  .ctrl input[type="range"] { width: 100%; accent-color: var(--blue); cursor: pointer; }
  .eq { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; background: var(--panel); border: 1px dashed var(--border); border-radius: 7px; padding: 6px 8px; color: var(--ink); overflow-wrap: anywhere; }
  .note { font-size: 12px; line-height: 1.45; color: var(--muted); }
  .note b { color: var(--ink); }
  .good { color: var(--green); } .bad { color: var(--rose); }
</style>
</head>
<body>
<div class="card">
  <div class="pitches" id="pitchBar">
    <button type="button" class="pbtn on" data-id="k8s">1. Kafka + K8s (50k DAU)</button>
    <button type="button" class="pbtn" data-id="ai">2. $9/mo Unlimited AI Agent</button>
    <button type="button" class="pbtn" data-id="rpc">3. 40 RPC Hops &lt; 100ms</button>
    <button type="button" class="pbtn" data-id="rate">4. Freelance Rate Check</button>
  </div>

  <div class="banner" id="banner">
    <span class="btitle" id="bTitle"></span>
    <span class="badge" id="bBadge"></span>
  </div>

  <div class="kpis">
    <div class="kpi"><span id="k0L"></span><strong id="k0V"></strong></div>
    <div class="kpi"><span id="k1L"></span><strong id="k1V"></strong></div>
    <div class="kpi"><span id="k2L"></span><strong id="k2V"></strong></div>
  </div>

  <div class="track"><div class="fill" id="meterFill"></div></div>

  <div class="box">
    <div class="ctrl"><div class="ctrl-h"><span id="s0L"></span><em id="s0V"></em></div><input type="range" id="s0" /></div>
    <div class="ctrl"><div class="ctrl-h"><span id="s1L"></span><em id="s1V"></em></div><input type="range" id="s1" /></div>
    <div class="ctrl"><div class="ctrl-h"><span id="s2L"></span><em id="s2V"></em></div><input type="range" id="s2" /></div>
    <div class="eq" id="eqBox"></div>
    <div class="note" id="verdict"></div>
  </div>
</div>
<script>
(function() {
  var el = function(id) { return document.getElementById(id); };
  function fmtK(k) { return k >= 1000 ? (k / 1000).toFixed(1) + "M" : k + "k"; }

  var SCENARIOS = {
    k8s: {
      title: "Kafka + K8s for 50k Daily Users",
      sliders: [
        { label: "Daily active users", min: 10, max: 5000, step: 10, val: 50, fmt: function(v) { return fmtK(v) + " users"; } },
        { label: "Requests per user / day", min: 5, max: 200, step: 5, val: 20, fmt: function(v) { return v + " req/day"; } },
        { label: "Peak traffic burst", min: 1, max: 15, step: 1, val: 3, fmt: function(v) { return v + "x avg"; } }
      ],
      calc: function(v) {
        var avg = (v[0] * 1000 * v[1]) / 86400, peak = avg * v[2], pct = (peak / 5000) * 100, pass = peak >= 2000;
        return {
          pass: pass, badge: pass ? "GREEN — SCALE JUSTIFIED" : "RED — MASSIVE OVERKILL",
          kpis: [["Avg Traffic", (avg < 10 ? avg.toFixed(1) : Math.round(avg).toLocaleString()) + " req/s", ""], ["Peak Traffic", Math.round(peak).toLocaleString() + " req/s", pass ? "good" : "bad"], ["1 Postgres Box", (pct < 1 ? pct.toFixed(1) : Math.round(pct)) + "%", pass ? "good" : "bad"]],
          meter: Math.min(100, Math.max(4, pct)),
          eq: fmtK(v[0]) + " x " + v[1] + " / 86,400 x " + v[2] + "x = " + Math.round(peak).toLocaleString() + " req/s vs 5,000 req/s (1 Postgres)",
          note: pass ? "<b>Cluster earned its keep:</b> Peak load crosses 40% of one Postgres box—now queues, replicas, and orchestration pay off." : "<b>Killed in 30 seconds:</b> One boring $100/mo Postgres box barely breaks a sweat here. Kafka + K8s just burns months on theater."
        };
      }
    },
    ai: {
      title: "$9/mo Unlimited Frontier AI Agent",
      sliders: [
        { label: "Monthly subscription price", min: 5, max: 100, step: 1, val: 9, fmt: function(v) { return "$" + v + "/mo"; } },
        { label: "Agent runs per user / day", min: 1, max: 40, step: 1, val: 12, fmt: function(v) { return v + " runs/day"; } },
        { label: "Token cost per agent run", min: 1, max: 30, step: 1, val: 8, fmt: function(v) { return "$" + (v / 100).toFixed(2); } }
      ],
      calc: function(v) {
        var cost = v[1] * 30 * (v[2] / 100), net = v[0] - cost, pass = net >= 0;
        return {
          pass: pass, badge: pass ? "GREEN — MARGIN HOLDS" : "RED — BLEEDING CASH",
          kpis: [["Monthly Price", "$" + v[0], ""], ["AI Token Bill", "$" + cost.toFixed(2), pass ? "good" : "bad"], ["Net / User", (net >= 0 ? "+$" : "-$") + Math.abs(net).toFixed(2), pass ? "good" : "bad"]],
          meter: Math.min(100, Math.max(5, pass ? (net / v[0]) * 100 : (cost / v[0]) * 100)),
          eq: v[1] + " runs x 30d x $" + (v[2] / 100).toFixed(2) + " = $" + cost.toFixed(2) + " token bill vs $" + v[0] + ".00 flat fee",
          note: pass ? "<b>Unit economics survive:</b> Each active user covers their token bill with $" + net.toFixed(2) + "/mo left over for hosting and profit." : "<b>Dead on arrival:</b> Your happiest power users bankrupt you. Raise the price, cap runs, or route 80% of steps to a cheaper model."
        };
      }
    },
    rpc: {
      title: "40 Sequential RPC Hops Under 100ms",
      sliders: [
        { label: "Sequential network hops", min: 1, max: 60, step: 1, val: 40, fmt: function(v) { return v + " hops"; } },
        { label: "Round-trip time per hop", min: 1, max: 25, step: 1, val: 4, fmt: function(v) { return v + " ms"; } },
        { label: "Total latency SLA budget", min: 50, max: 400, step: 10, val: 100, fmt: function(v) { return v + " ms"; } }
      ],
      calc: function(v) {
        var wire = v[0] * v[1], left = v[2] - wire, pass = left >= 15;
        return {
          pass: pass, badge: pass ? "GREEN — PHYSICS ALLOWS IT" : "RED — BREAKS PHYSICS",
          kpis: [["Wire Time Only", wire + " ms", pass ? "good" : "bad"], ["SLA Budget", v[2] + " ms", ""], ["Left for Code", (left >= 0 ? "+" : "") + left + " ms", pass ? "good" : "bad"]],
          meter: Math.min(100, Math.max(5, (wire / v[2]) * 100)),
          eq: v[0] + " serial hops x " + v[1] + " ms = " + wire + " ms wire time (before CPU or DB runs)",
          note: pass ? "<b>Budget intact:</b> Wire overhead stays under budget with " + left + " ms left for queries and serialization." : "<b>Impossible before you code:</b> Even zero-microsecond code blows the " + v[2] + " ms SLA. Batch calls, cache locally, or run hops in parallel."
        };
      }
    },
    rate: {
      title: "Freelance Rate Reality Check",
      sliders: [
        { label: "Hourly billing rate", min: 40, max: 250, step: 5, val: 75, fmt: function(v) { return "$" + v + "/hr"; } },
        { label: "Billable hours / week", min: 10, max: 40, step: 1, val: 22, fmt: function(v) { return v + " hrs/wk"; } },
        { label: "Target take-home / year", min: 50, max: 200, step: 5, val: 100, fmt: function(v) { return "$" + v + "k/yr"; } }
      ],
      calc: function(v) {
        var gross = v[0] * v[1] * 48, net = gross * 0.65, goal = v[2] * 1000, diff = net - goal, pass = diff >= 0;
        return {
          pass: pass, badge: pass ? "GREEN — HITS TAKE-HOME" : "RED — UNDERPRICED",
          kpis: [["Gross Billed", "$" + (gross / 1000).toFixed(1) + "k", ""], ["Real Take-Home", "$" + (net / 1000).toFixed(1) + "k", pass ? "good" : "bad"], ["Vs Goal", (diff >= 0 ? "+$" : "-$") + (Math.abs(diff) / 1000).toFixed(1) + "k", pass ? "good" : "bad"]],
          meter: Math.min(100, Math.max(5, (net / goal) * 100)),
          eq: "$" + v[0] + " x " + v[1] + "h x 48w x 0.65 (after 35% tax/health) = $" + (net / 1000).toFixed(1) + "k vs $" + v[2] + "k",
          note: pass ? "<b>Numbers pencil out:</b> Your rate covers unbillable sales hours, vacations, taxes, and health insurance with room to spare." : "<b>Salary-rate trap:</b> Charging an employee hourly rate while billing " + v[1] + " hrs/week leaves you $" + (Math.abs(diff) / 1000).toFixed(1) + "k short."
        };
      }
    }
  };

  var active = "k8s";
  var vals = [50, 20, 3];

  function loadScenario(id) {
    active = id;
    var s = SCENARIOS[id];
    vals = s.sliders.map(function(x) { return x.val; });
    for (var i = 0; i < 3; i++) {
      var cfg = s.sliders[i], inp = el("s" + i);
      el("s" + i + "L").textContent = cfg.label;
      inp.min = cfg.min; inp.max = cfg.max; inp.step = cfg.step; inp.value = cfg.val;
    }
    var btns = el("pitchBar").querySelectorAll(".pbtn");
    for (var j = 0; j < btns.length; j++) btns[j].classList.toggle("on", btns[j].getAttribute("data-id") === id);
    render();
  }

  function render() {
    var s = SCENARIOS[active];
    for (var i = 0; i < 3; i++) el("s" + i + "V").textContent = s.sliders[i].fmt(vals[i]);
    var r = s.calc(vals);
    el("bTitle").textContent = s.title;
    el("bBadge").textContent = r.badge;
    el("banner").classList.toggle("pass", r.pass);
    for (var k = 0; k < 3; k++) {
      el("k" + k + "L").textContent = r.kpis[k][0];
      el("k" + k + "V").textContent = r.kpis[k][1];
      el("k" + k + "V").className = r.kpis[k][2];
    }
    el("meterFill").style.width = r.meter.toFixed(1) + "%";
    el("meterFill").style.background = r.pass ? "var(--green)" : "var(--rose)";
    el("eqBox").textContent = r.eq;
    el("verdict").innerHTML = r.note;
  }

  el("pitchBar").addEventListener("click", function(e) {
    var btn = e.target.closest(".pbtn");
    if (btn) loadScenario(btn.getAttribute("data-id"));
  });
  for (var i = 0; i < 3; i++) {
    (function(idx) {
      el("s" + idx).addEventListener("input", function() {
        vals[idx] = Number(el("s" + idx).value);
        render();
      });
    })(i);
  }
  loadScenario("k8s");
})();
</script>
</body>
</html>
```

---

## Same 30-Second Math on Salaries, Mortgages & Side Projects

Napkin math is not just for server racks. The exact same habit protects your bank account when real-world pitches lean on optimism instead of arithmetic:

- **Salaries vs. Freelance Rates (The Divide-by-1,000 Rule):** A $120,000 full-time job works out to **$60/hr** (`$120k / 2,000 hrs`). Do *not* quote $60/hr when you go solo. Once you strip out unpaid marketing, admin, sick days, health insurance, and self-employment tax, you bill roughly **1,000 net-equivalent hours** a year—so you need **$120/hr** just to break even with that old paycheck.
- **Mortgages & Leases (The $600-Per-$100k Rule):** At ~6% over 30 years, every **$100,000 borrowed costs ~$600/month** in principal and interest, plus another **1.5%–2% of the home's price per year** for taxes, insurance, and repairs. On a $700k loan for an $850k house, your 15-second napkin total is `$4,200 + $1,200 = $5,400/month` *before* utilities. Compare that straight against local rent before falling in love with the kitchen island.
- **Side Projects & Indie SaaS (The 1,000-Strangers Trap):** A "$9/month consumer tool" sounds easy to sell until you divide **$10,000/month by $9** and stare at **1,111 paying strangers** you must find, support, and replace every time churn bites. Raising to a **$99/month** painkiller for small teams shrinks that mountain to **101 buyers**—and gives you margin to absorb AI API costs without bleeding out.

---

## The 3-Line Napkin Equation

Before spinning up a new service, pricing an AI feature, quoting a contract rate, or signing a lease, scribble three rounded lines on scrap paper:

```text
VOLUME:     [users / tasks / hours per day or month]  (round to nearest 10x)
UNIT COST:  × [ms per hop  OR  $ per run  OR  real hourly net]
REALITY:    vs. [hard ceiling: 100ms SLA / 5,000 req/s / flat fee / rent]
```

If the rough product misses the ceiling by **3x or 10x**, do not "explore it for a sprint" or **throw good money after bad**. Kill the pitch or reshape the pricing right there—in thirty seconds flat.
