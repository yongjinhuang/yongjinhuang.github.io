# Cloud SSRF, TOCTOU Race Conditions & Injection Guardrails

## 1. Cloud SSRF: AWS IMDSv2 (`HopLimit=1`) & DNS Rebinding TOCTOU

In cloud-native environments, **Server-Side Request Forgery (SSRF)** inside webhook validators, headless PDF renderers, or multimodal AI URL fetchers routinely escalates a single unauthenticated `GET` into full cloud-account compromise by targeting link-local control planes:

- **AWS EC2 Instance Metadata (`169.254.169.254`) & ECS Task Metadata (`169.254.170.2`)**: Under legacy **IMDSv1**, `GET http://169.254.169.254/latest/meta-data/iam/security-credentials/<role>` returns live `AccessKeyId`, `SecretAccessKey`, and `Token` in a single stateless response.
- **Mesh & Orchestrator Loopbacks**: Envoy Admin (`127.0.0.1:9901/config_dump`), Kubelet read-only/cadvisor ports (`10255`/`10250`), and internal VPC databases lacking mTLS.

### Why IMDSv2 + `HttpPutResponseHopLimit = 1` Stops Pod-Level SSRF

**IMDSv2** replaces stateless `GET` reads with a two-step, network-layer-constrained protocol:
1. **Stateful `PUT` Session Token**: The caller must first issue `PUT /latest/api/token` with header `X-aws-ec2-metadata-token-ttl-seconds: 21600` (blocking `GET`-only image/redirect SSRFs and rejecting any request carrying `X-Forwarded-For`).
2. **IPv4 Packet TTL Ceiling (`HopLimit = 1`)**: When an application runs inside a bridged Kubernetes container (`pod eth0` -> `veth` -> host `cni0` router -> `169.254.169.254`), the Linux host decrements the IP `TTL` across the virtual router hop. Enforcing `HttpPutResponseHopLimit = 1` on EC2 nodes causes the IMDSv2 `PUT` response (`TTL = 1`) to expire (`TTL = 0`) at the host bridge before reaching the compromised container!

### Why Pre-Fetch DNS Allowlists Fail: DNS Rebinding TOCTOU

A classic flawed SSRF defense parses the user's URL, calls `net.LookupIP(host)`, verifies the returned IP is public (`93.184.216.34`), and then invokes `http.Get(url)`. That sequence contains a fatal **Time-of-Check to Time-of-Use (TOCTOU)** race:

$$\underbrace{\text{LookupIP}(\texttt{evil.io}) \to \texttt{93.184.216.34}}_{\text{Check at } t_1 \text{ (Passes Filter!)}} \;\xrightarrow{\Delta t = 3\text{ ms (DNS TTL=0)}}\; \underbrace{\text{http.Get}(\texttt{evil.io}) \to \texttt{169.254.169.254}}_{\text{Use at } t_2 \text{ (Second DNS Query Hits IMDS!)}}$$

Attackers also bypass naive string regexes using **IPv4-mapped IPv6** (`http://[::ffff:169.254.169.254]/`), **32-bit decimal integers** (`http://2852039166/`), **octal dotted quads** (`http://0251.0376.0251.0376/`), or HTTP `302` open redirects. **The only sound defense** validates the canonicalized `netip.Addr.Unmap()` address inside the OS socket `connect()` hook (`net.Dialer.Control` in Go) so DNS resolves **exactly once**.

---

## 2. Financial TOCTOU Double-Spend Races & Idempotency Ledgers

Under PostgreSQL and MySQL's default **`READ COMMITTED`** isolation level, splitting a balance check and deduction across two SQL statements creates an instant parallel double-spend vulnerability:

```sql
-- VULNERABLE ANTI-PATTERN: 5 parallel HTTP/2 requests all read 10000 cents ($100.00) at t=0ms!
SELECT balance_cents FROM wallets WHERE wallet_id = 'w_01'; -- Returns 10000 to all 5 workers
-- Application checks: if balance_cents >= 10000 -> proceed:
UPDATE wallets SET balance_cents = 0 WHERE wallet_id = 'w_01'; -- Disburses 5 x USD 100 = USD 500!
```

### Enforcing the Solvency Invariant Under Arbitrary Concurrency

A payment ledger must satisfy $B(t) = B_0 + \sum c_i - \sum d_j \ge 0$ across arbitrary parallel bursts and network retries via three coupled primitives:

| Defense Layer | Exact Database / Protocol Mechanism | Failure Mode Eliminated |
| :--- | :--- | :--- |
| **1. Atomic Conditional `UPDATE`** | `UPDATE wallets SET balance_cents = balance_cents - $2 WHERE wallet_id = $1 AND balance_cents >= $2` | Postgres row-level `xmax` lock + `EvalPlanQual` re-evaluates `balance_cents >= $2` *after* prior lock holder commits! |
| **2. Hard Invariant Constraint** | `ALTER TABLE wallets ADD CONSTRAINT non_negative CHECK (balance_cents >= 0)` | Blocks negative balances even if a future code path omits the `WHERE` predicate. |
| **3. Transactional `Idempotency-Key`** | `INSERT INTO idempotency_keys (tenant_id, key, req_hash, status) ... ON CONFLICT DO NOTHING` | Distinguishes concurrent duplicate clicks (`409 In-Flight`) from network retry replays (`200 Cached`) and body tampering (`422`). |

<doc-tabs>

<doc-tab title="Go: Zero-TOCTOU net.Dialer.Control SSRF Gate">

```go
package safehttp

import (
	"errors"
	"net"
	"net/http"
	"net/netip"
	"syscall"
	"time"
)

var blockedCIDRs = []netip.Prefix{
	netip.MustParsePrefix("127.0.0.0/8"),      // IPv4 Loopback (Envoy 9901, Redis)
	netip.MustParsePrefix("10.0.0.0/8"),       // RFC 1918 VPC Internal
	netip.MustParsePrefix("172.16.0.0/12"),    // RFC 1918 Docker/K8s Pod CIDRs
	netip.MustParsePrefix("192.168.0.0/16"),   // RFC 1918 Private
	netip.MustParsePrefix("169.254.0.0/16"),   // AWS/GCP/ECS Link-Local IMDS!
	netip.MustParsePrefix("100.64.0.0/10"),    // Tailscale / Alibaba Cloud Metadata
	netip.MustParsePrefix("::1/128"),          // IPv6 Loopback
	netip.MustParsePrefix("fc00::/7"),         // IPv6 Unique Local
	netip.MustParsePrefix("fe80::/10"),        // IPv6 Link-Local
}

func NewSSRFSafeClient() *http.Client {
	dialer := &net.Dialer{
		Timeout: 4 * time.Second,
		Control: func(network, address string, _ syscall.RawConn) error {
			host, _, err := net.SplitHostPort(address)
			if err != nil {
				return err
			}
			// Unmap() collapses ::ffff:169.254.169.254 -> 169.254.169.254!
			ip, err := netip.ParseAddr(host)
			if err != nil || ip.IsUnspecified() || ip.IsMulticast() {
				return errors.New("ssrf gate: invalid or multicast ip")
			}
			canon := ip.Unmap()
			for _, cidr := range blockedCIDRs {
				if cidr.Contains(canon) {
					return errors.New("ssrf gate: blocked non-public socket destination " + canon.String())
				}
			}
			return nil
		},
	}
	return &http.Client{
		Timeout:   6 * time.Second,
		Transport: &http.Transport{DialContext: dialer.DialContext},
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= 3 || (req.URL.Scheme != "https" && req.URL.Scheme != "http") {
				return errors.New("ssrf gate: redirect limit or forbidden scheme")
			}
			return nil // Every redirect hop still passes through Dialer.Control!
		},
	}
}
```

</doc-tab>

<doc-tab title="PostgreSQL: Atomic Debit + Idempotency Ledger">

```sql
-- Executed inside a single READ COMMITTED transaction:
BEGIN;

-- Step 1: Claim (tenant_id, idempotency_key) atomically
INSERT INTO idempotency_keys (tenant_id, idem_key, req_sha256, status)
VALUES ($1, $2, $3, 'PROCESSING')
ON CONFLICT (tenant_id, idem_key) DO NOTHING
RETURNING idem_key;
-- If 0 rows returned: SELECT existing row -> return cached response (if COMPLETED & hash matches) or 409 Conflict!

-- Step 2: Atomic Conditional Debit (Postgres row lock serializes concurrent updates cleanly)
WITH debited AS (
    UPDATE wallets
    SET balance_cents = balance_cents - $5,
        version       = version + 1,
        updated_at    = now()
    WHERE wallet_id = $4
      AND tenant_id = $1           -- Enforces BOLA tenant isolation!
      AND balance_cents >= $5      -- Re-evaluated under row XMAX lock!
    RETURNING wallet_id, balance_cents
)
INSERT INTO ledger_entries (wallet_id, tenant_id, idem_key, delta_cents, balance_after)
SELECT wallet_id, $1, $2, -$5, balance_cents FROM debited
RETURNING balance_after;
-- If 0 rows returned: ROLLBACK / mark idempotency key FAILED_INSUFFICIENT_FUNDS (402)!

UPDATE idempotency_keys
SET status = 'COMPLETED', response_code = 200
WHERE tenant_id = $1 AND idem_key = $2;

COMMIT;
```

</doc-tab>

</doc-tabs>

---

## 3. BOLA Defense-in-Depth & AST Parameterization

- **Eliminating BOLA via Postgres Row-Level Security (`RLS`)**: Application bugs frequently omit `AND tenant_id = $1` on secondary joins. Setting `SET LOCAL app.tenant_id = '...'` at transaction start and enabling `ALTER TABLE invoices ENABLE ROW LEVEL SECURITY; ALTER TABLE invoices FORCE ROW LEVEL SECURITY;` with policy `USING (tenant_id = current_setting('app.tenant_id')::uuid)` enforces multi-tenant isolation inside the storage engine.
- **AST-Level Injection Immunity**: SQL prepared statements (`Parse` vs `Bind` wire frames) and `execFile(bin, argvArray)` separate code syntax trees from untrusted data bytes. For **LLM Tool Execution**, enforce strict JSON Schema validation (`additionalProperties: false`), never pass model-generated strings to `sh -c` or raw SQL templates, and require cryptographic user confirmation before executing mutating side effects.

---

## 4. Interactive Simulator: Parallel Double-Spend Race & DNS Rebinding Gate

Fire a **5-worker HTTP/2 double-spend burst** against a `USD 100.00` wallet or trigger a **`TTL=0` DNS-Rebinding webhook exploit** on the left, and compare vulnerable execution timelines against hardened SQL row-lock and `Dialer.Control` socket gates on the right.

```html preview title="Red-Team DNS-Rebinding & Parallel Double-Spend Race Simulator"
<style>
  :root {
    --nb-bg: var(--docs-bg, #ffffff);
    --nb-fg: var(--docs-fg, #0f172a);
    --nb-border: var(--docs-fg, #0f172a);
    --nb-accent: var(--docs-accent, #0ea5e9);
    --nb-card: #f8fafc;
    --nb-red: #ef4444;
    --nb-red-bg: #fef2f2;
    --nb-green: #10b981;
    --nb-green-bg: #ecfdf5;
    --nb-term: #090d16;
  }
  html[data-theme="dark"], html.dark {
    --nb-card: #111827;
    --nb-border: #e2e8f0;
    --nb-red-bg: rgba(239, 68, 68, 0.15);
    --nb-green-bg: rgba(16, 185, 129, 0.15);
  }
  .sim {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    border: 2px solid var(--nb-border);
    box-shadow: 4px 4px 0 var(--nb-accent);
    background: var(--nb-bg);
    color: var(--nb-fg);
  }
  .sim-hdr {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    padding: 9px 13px;
    border-bottom: 2px solid var(--nb-border);
    background: var(--nb-card);
    font-size: 11.5px;
    font-weight: 900;
  }
  .stamp { padding: 2px 8px; border: 2px solid var(--nb-border); font-size: 11px; font-weight: 900; }
  .sim-grid {
    display: grid;
    grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.25fr);
  }
  @media (max-width: 750px) { .sim-grid { grid-template-columns: 1fr; } }
  .red-pane {
    background: var(--nb-term);
    color: #e2e8f0;
    padding: 13px;
    border-right: 2px solid var(--nb-border);
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  @media (max-width: 750px) { .red-pane { border-right: none; border-bottom: 2px solid var(--nb-border); } }
  .blue-pane {
    padding: 13px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .tab-btn {
    background: #131b2e;
    color: #f8fafc;
    border: 2px solid #475569;
    padding: 7px 9px;
    font-size: 11px;
    font-weight: 800;
    cursor: pointer;
    text-align: left;
    box-shadow: 3px 3px 0 #ef4444;
  }
  .tab-btn.active { background: #2c1019; border-color: #ef4444; color: #fecaca; }
  .tab-btn:active, .mode-pill:active { transform: translate(2px, 2px); }
  .mode-row { display: flex; gap: 8px; flex-wrap: wrap; }
  .mode-pill {
    border: 2px solid var(--nb-border);
    background: var(--nb-card);
    color: var(--nb-fg);
    padding: 5px 9px;
    font-size: 11px;
    font-weight: 800;
    cursor: pointer;
    box-shadow: 3px 3px 0 var(--nb-accent);
  }
  .mode-pill.on {
    background: var(--nb-green-bg);
    color: var(--nb-green);
    border-color: var(--nb-green);
  }
  .lane-box {
    border: 2px solid var(--nb-border);
    background: var(--nb-card);
    padding: 8px 10px;
    font-size: 11px;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .lane {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 4px 6px;
    border: 1.5px solid var(--docs-border, #cbd5e1);
    background: var(--nb-bg);
  }
  .ledger-bar {
    border: 2px solid var(--nb-border);
    padding: 8px 10px;
    font-size: 11.5px;
    font-weight: 900;
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>

<div class="sim">
  <div class="sim-hdr">
    <span>TOCTOU CONCURRENCY & SOCKET-LEVEL SSRF SIMULATOR</span>
    <span id="simStamp" class="stamp">BREACH // DOUBLE-SPEND DRAINED USD 500</span>
  </div>
  <div class="sim-grid">
    <div class="red-pane">
      <div style="font-size:11px;font-weight:900;color:#f87171;border:2px solid #f87171;padding:2px 6px;width:fit-content;">
        RED-TEAM EXPLOIT HARNESS
      </div>
      <button type="button" class="tab-btn active" id="hRace">
        [HARNESS 01] Fire 5x Concurrent HTTP/2 Withdrawals (5 x USD 100)
      </button>
      <button type="button" class="tab-btn" id="hIdem">
        [HARNESS 02] Network Retry Storm (Same Idempotency-Key: ik_99a)
      </button>
      <button type="button" class="tab-btn" id="hSsrf">
        [HARNESS 03] Trigger TTL=0 DNS Rebind -> ::ffff:169.254.169.254
      </button>
      <div id="redCmd" style="background:#05080f;border:2px solid #334155;padding:8px;font-size:10.5px;line-height:1.45;white-space:pre-wrap;color:#cbd5e1;"></div>
    </div>

    <div class="blue-pane">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <span style="font-size:11px;font-weight:900;color:var(--nb-accent);border:2px solid var(--nb-accent);padding:2px 6px;">
          BLUE-TEAM KERNEL / SQL GATE
        </span>
        <div class="mode-row">
          <button type="button" class="mode-pill" id="btnVulnMode">VULNERABLE (TOCTOU)</button>
          <button type="button" class="mode-pill on" id="btnHardMode">HARDENED (ATOMIC / DIALER)</button>
        </div>
      </div>

      <div class="lane-box" id="laneContainer"></div>
      <div class="ledger-bar" id="summaryBar"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var state = { harness: 'race', hardened: false };

  function el(id) { return document.getElementById(id); }

  function render() {
    el('btnHardMode').classList.toggle('on', state.hardened);
    el('btnVulnMode').classList.toggle('on', !state.hardened);

    var lanesHtml = '';
    var summary = '';
    var pwned = !state.hardened;

    if (state.harness === 'race') {
      el('redCmd').textContent =
        '$ h2load -n 5 -c 5 -d \'{"amt":100}\' https://api.corp/withdraw\n' +
        'Initial Wallet Balance: USD 100.00 (10,000 cents)\n' +
        'All 5 multiplexed streams arrive within t = 0.4ms!';
      for (var i = 1; i <= 5; i++) {
        if (!state.hardened) {
          lanesHtml += '<div class="lane"><span>Worker #' + i + ' (t=0.' + i + 'ms)</span>' +
            '<span style="color:var(--nb-red);font-weight:800;">SELECT=100 -> UPDATE (-100) [200 OK]</span></div>';
        } else if (i === 1) {
          lanesHtml += '<div class="lane"><span>Worker #1 (Acquires XMAX Lock)</span>' +
            '<span style="color:var(--nb-green);font-weight:800;">WHERE bal>=100 -> 1 row (Bal: USD 0) [200 OK]</span></div>';
        } else {
          lanesHtml += '<div class="lane"><span>Worker #' + i + ' (EvalPlanQual Re-Check)</span>' +
            '<span style="color:var(--nb-green);font-weight:800;">bal=0 < 100 -> 0 rows updated [402 REJECTED]</span></div>';
        }
      }
      summary = state.hardened
        ? '<span>DISBURSED: USD 100.00</span><span style="color:var(--nb-green);">FINAL LEDGER: USD 0.00 (SOLVENCY HELD)</span>'
        : '<span>DISBURSED: USD 500.00</span><span style="color:var(--nb-red);">FINAL LEDGER: USD -400.00 (SOLVENCY BREACH!)</span>';
    } else if (state.harness === 'idem') {
      el('redCmd').textContent =
        '$ for i in 1 2 3; do curl -H "Idempotency-Key: ik_99a" /withdraw; done\n' +
        'Initial Wallet Balance: USD 300.00 | Single Intended Debit: USD 100.00';
      for (var r = 1; r <= 3; r++) {
        if (!state.hardened) {
          lanesHtml += '<div class="lane"><span>Attempt #' + r + ' (Key ik_99a Ignored)</span>' +
            '<span style="color:var(--nb-red);font-weight:800;">DEBITED USD 100.00 AGAIN [200 OK]</span></div>';
        } else if (r === 1) {
          lanesHtml += '<div class="lane"><span>Attempt #1 (INSERT ik_99a -> 1 row)</span>' +
            '<span style="color:var(--nb-green);font-weight:800;">DEBITED USD 100.00 & CACHED [200 OK]</span></div>';
        } else {
          lanesHtml += '<div class="lane"><span>Attempt #' + r + ' (ON CONFLICT ik_99a)</span>' +
            '<span style="color:var(--nb-green);font-weight:800;">0 NEW DEBITS // REPLAYED CACHED 200</span></div>';
        }
      }
      summary = state.hardened
        ? '<span>TOTAL CHARGED: USD 100.00</span><span style="color:var(--nb-green);">REMAINING: USD 200.00 (EXACTLY-ONCE)</span>'
        : '<span>TOTAL CHARGED: USD 300.00</span><span style="color:var(--nb-red);">REMAINING: USD 0.00 (TRIPLE-CHARGED!)</span>';
    } else {
      el('redCmd').textContent =
        'Webhook URL: http://hook.evil-rebind.net/latest/meta-data/iam/\n' +
        'DNS Query #1 (TTL=0): 93.184.216.34 (Public IP)\n' +
        'DNS Query #2 (3ms later): ::ffff:169.254.169.254 (AWS IMDS)';
      if (!state.hardened) {
        lanesHtml =
          '<div class="lane"><span>Step 1: Pre-Fetch LookupIP()</span><span style="color:var(--nb-green);">93.184.216.34 == PUBLIC (ALLOW)</span></div>' +
          '<div class="lane"><span>Step 2: http.Transport Second DNS</span><span style="color:var(--nb-red);font-weight:800;">Rebound -> 169.254.169.254!</span></div>' +
          '<div class="lane"><span>Step 3: AWS IMDSv1 GET Response</span><span style="color:var(--nb-red);font-weight:800;">LEAKED ASIA... SECRET ACCESS KEY!</span></div>';
        summary = '<span>SOCKET DEST: 169.254.169.254:80</span><span style="color:var(--nb-red);">IAM ROLE CREDENTIALS EXFILTRATED!</span>';
      } else {
        lanesHtml =
          '<div class="lane"><span>Step 1: Single DialContext Lookup</span><span>Resolved ::ffff:169.254.169.254</span></div>' +
          '<div class="lane"><span>Step 2: Dialer.Control(ip.Unmap())</span><span style="color:var(--nb-green);font-weight:800;">MATCHED 169.254.0.0/16 -> ABORT SOCKET!</span></div>' +
          '<div class="lane"><span>Step 3: IMDSv2 HopLimit=1 Backstop</span><span style="color:var(--nb-green);font-weight:800;">ZERO TCP SYN PACKETS SENT</span></div>';
        summary = '<span>SOCKET ABORTED PRE-CONNECT</span><span style="color:var(--nb-green);">IMDS ISOLATED // ZERO TOCTOU GAP</span>';
      }
    }

    el('laneContainer').innerHTML = lanesHtml;
    el('summaryBar').innerHTML = summary;

    var st = el('simStamp');
    st.textContent = pwned ? 'PWNED // TOCTOU EXPLOIT SUCCEEDED' : 'CONTAINED // ATOMIC GATE LOCKED';
    st.style.background = pwned ? 'var(--nb-red-bg)' : 'var(--nb-green-bg)';
    st.style.color = pwned ? 'var(--nb-red)' : 'var(--nb-green)';
  }

  function setHarness(h, btnId) {
    state.harness = h;
    var btns = ['hRace', 'hIdem', 'hSsrf'];
    for (var i = 0; i < btns.length; i++) el(btns[i]).classList.toggle('active', btns[i] === btnId);
    render();
  }

  el('hRace').addEventListener('click', function() { setHarness('race', 'hRace'); });
  el('hIdem').addEventListener('click', function() { setHarness('idem', 'hIdem'); });
  el('hSsrf').addEventListener('click', function() { setHarness('ssrf', 'hSsrf'); });
  el('btnVulnMode').addEventListener('click', function() { state.hardened = false; render(); });
  el('btnHardMode').addEventListener('click', function() { state.hardened = true; render(); });

  render();
})();
</script>
```
