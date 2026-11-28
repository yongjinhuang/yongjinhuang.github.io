# Applied Cryptography, AppSec & Enterprise Zero-Trust Architecture

## Why Castle-and-Moat Security Collapsed

Legacy enterprise security rested on a single topological assumption: packets originating inside a corporate VLAN or AWS VPC (`10.0.0.0/8`) were trustworthy, while packets crossing the perimeter firewall were hostile. By 2027, four architectural shifts rendered network-location trust obsolete:

1. **Ephemeral Multi-Cloud & Serverless Compute**: Kubernetes pods, Firecracker microVMs, and edge workers churn IP addresses every few minutes, invalidating static IP allowlists and stateful firewall rules.
2. **Autonomous AI Agents as Confused Deputies**: Production LLM agents hold tool-calling permissions across GitHub, Jira, S3, and internal RPCs. A single indirect prompt injection inside an untrusted document turns an internal agent with an over-scoped bearer token into an automated insider threat.
3. **API-First Lateral Movement**: Over 80% of modern cloud breaches chain an unprivileged ingress foothold—such as Server-Side Request Forgery (SSRF) against `169.254.169.254` or a stolen CI/CD OIDC token—into cross-service privilege escalation, averaging USD 4.88M to USD 25M+ in blast-radius cost.
4. **Cryptographic Composition Footguns**: Engineers rarely break AES or SHA-256 mathematically; systems get compromised through **nonce reuse in `AES-256-GCM`**, **unbound KMS ciphertexts**, **bearer token replay**, and **time-of-check to time-of-use (TOCTOU) race conditions**.

**Zero-Trust Architecture (NIST SP 800-207)** replaces implicit network trust with a strict per-request cryptographic invariant: every RPC—whether ingress from the public internet or east-west between two pods on the same host—must carry **cryptographic proof of workload/user identity, sender possession, explicit audience/scope narrowing, and fine-grained resource authorization**.

---

## 1. First-Principles Threat Modeling: STRIDE & Attack Tree Algebra

Before writing code or selecting cipher suites, Staff security engineers decompose every trust boundary (Data Flow Diagram edge crossing privilege zones) systematically using **STRIDE-per-Element** paired with quantitative **Attack Trees**.

| STRIDE Category | Violated Property | Modern Cloud / AI Failure Mode | Hardened Zero-Trust Architectural Control |
| :--- | :--- | :--- | :--- |
| **S — Spoofing** | Authentication | Phished TOTP session; forged JWT `alg: HS256` confusion; stolen Bearer token replay. | FIDO2 Passkeys (`WebAuthn` origin binding), SPIFFE/SPIRE X.509 mTLS, RFC 9449 `DPoP` proof-of-possession. |
| **T — Tampering** | Integrity | Modified S3 ciphertext / webhook body; hijacked mutable GitHub Action tag `@v4`. | Monolithic AEAD (`AES-256-GCM`, `XChaCha20-Poly1305`), 40-char SHA pinning, Sigstore Rekor Merkle proofs. |
| **R — Repudiation** | Accountability | Compromised admin or AI agent mutates production permissions without verifiable attribution. | RFC 8693 `act` (actor) claim chaining, append-only transparency logs, WORM S3 Object Lock audit trails. |
| **I — Information Disclosure** | Confidentiality | `AES-GCM` nonce reuse ($P_1 \oplus P_2$); SSRF reading AWS IMDSv1 IAM credentials; cross-tenant BOLA. | `XChaCha20-Poly1305` / `AES-GCM-SIV`, KMS `EncryptionContext` AAD, IMDSv2 `HopLimit=1`, Postgres RLS. |
| **D — Denial of Service** | Availability | Unbounded `Argon2id` login concurrency exhausting RAM; GraphQL nested query amplification. | Edge QUIC/SYN retry tokens, pre-auth token-bucket rate limiting, bounded semaphore pools around KDFs. |
| **E — Elevation of Privilege** | Authorization | Prompt-injected agent calls `/admin/wire`; parallel double-spend race under `READ COMMITTED`. | RFC 8693 On-Behalf-Of scope downscoping, Zanzibar Zookie-consistent ReBAC, atomic conditional SQL `UPDATE`. |

### Attack Tree Conjunction Math: Turning `OR` Choices into `AND` Barriers

Bruce Schneier's **Attack Trees** model an adversary's goal (e.g., *Exfiltrate Decrypted Customer PII*) as a root node decomposed into `OR` gates (any single exploit succeeds) and `AND` gates (every sub-goal must succeed simultaneously). Let $c_i$ be the attacker's economic/operational cost and $p_i \in [0,1]$ be the probability of success for leaf step $i$:

$$\text{Cost}\!\left(\bigvee_{i=1}^{k} e_i\right) = \min_{1 \le i \le k} c_i, \qquad \text{Cost}\!\left(\bigwedge_{i=1}^{k} e_i\right) = \sum_{i=1}^{k} c_i, \qquad P\!\left(\bigwedge_{i=1}^{k} e_i\right) = \prod_{i=1}^{k} p_i$$

- **Vulnerable Perimeter (`OR`-Dominated)**: Steal static CI AWS key ($p = 0.15$) $\lor$ SSRF IMDSv1 ($p = 0.25$) $\lor$ SQLi ($p = 0.05$). Because a single IAM role holds raw S3 + KMS wildcard decrypt, compromising *any* node yields total data exfiltration.
- **Zero-Trust Defense-in-Depth (`AND`-Dominated)**: Even if an attacker compromises an ingress pod ($p_1 = 0.10$), they must *simultaneously* bypass `Dialer.Control` SSRF socket pinning ($p_2 = 0.01$) $\land$ extract a hardware-bound DPoP/SPIFFE key ($p_3 = 0.005$) $\land$ forge a KMS `EncryptionContext` bound to a per-user Zanzibar-verified session ($p_4 = 0.002$), collapsing joint breach probability to $\prod p_i = 10^{-8}$.

---

## 2. The Cryptographic Doom Principle & Zero-Trust Gate Order

Moxie Marlinspike formulated the single highest-leverage law in applied cryptography:

> [!WARNING] The Cryptographic Doom Principle
> *"If you have to perform **any** cryptographic operation—or parse **any** untrusted structure—before verifying the MAC / AEAD authentication tag on a message you've received, it will somehow inevitably lead to doom."*

Every historical protocol catastrophe—SSL 3.0 POODLE, TLS CBC Vaudenay padding oracles, XML Encryption adaptive chosen-ciphertext attacks, and JWT `kid` SQL/path-traversal exploits—violated this exact ordering by decrypting, decompressing, or parsing untrusted header fields *prior* to constant-time MAC verification.

<doc-steps>

<doc-step title="Gate 1: Transport & Sender Possession Verification (Edge / Mesh)">

Terminate TLS 1.3 (`X25519MLKEM768` hybrid post-quantum key exchange where supported) and verify **sender-constrained proof** (`mTLS` SPIFFE SVID for service-to-service, or `DPoP` RFC 9449 signature matching `cnf.jkt` for browser/CLI clients) *before* routing the payload upstream.

</doc-step>

<doc-step title="Gate 2: Constant-Time Cryptographic Tag Check Before Deserialization">

Verify webhook HMACs (`crypto.subtle.timingSafeEqual` / `hmac.Equal`), pinned JWS algorithm allowlists (`EdDSA` / `ES256` only—never dynamic `alg` dispatch), or AEAD authentication tags *before* invoking JSON/Protobuf/YAML parsers.

</doc-step>

<doc-step title="Gate 3: Audience-Pinned OBO Delegation & Zanzibar ReBAC Check">

Validate exact `iss` and `aud` claims. When forwarding work to downstream microservices or AI agents, exchange the caller's token via **RFC 8693 Token Exchange** for a short-lived, scope-narrowed token, and evaluate fine-grained `(object, relation, subject)` tuples at a fresh consistency token (`Zookie`).

</doc-step>

<doc-step title="Gate 4: Context-Bound Storage & KMS Envelope Decryption">

Bind database queries to tenant predicates (`Row-Level Security`) and pass immutable tenant/record identifiers inside KMS `EncryptionContext` (AEAD Additional Authenticated Data) so stolen ciphertexts cannot be decrypted across tenant boundaries.

</doc-step>

</doc-steps>

---

## 3. Interactive Arena: Red-Team Exploit Chain vs Blue-Trust Gate Circuit

Trigger real multi-stage cloud attack chains from the **Red-Team Exploit Console** on the left, then flip **Blue-Team Cryptographic Gates** on the right to observe how zero-trust invariants sever lateral movement and multiply attacker conjunction cost.

```html preview title="Neo-Brutalist Exploit Chain vs Zero-Trust Gate Matrix"
<style>
  :root {
    --nb-bg: var(--docs-bg, #ffffff);
    --nb-fg: var(--docs-fg, #0f172a);
    --nb-head: var(--docs-heading, #0f172a);
    --nb-muted: var(--docs-muted, #475569);
    --nb-border: var(--docs-fg, #0f172a);
    --nb-accent: var(--docs-accent, #0ea5e9);
    --nb-card: #f8fafc;
    --nb-red: #ef4444;
    --nb-red-bg: #fef2f2;
    --nb-green: #10b981;
    --nb-green-bg: #ecfdf5;
    --nb-term: #090d16;
    --nb-term-fg: #e2e8f0;
  }
  html[data-theme="dark"], html.dark {
    --nb-card: #111827;
    --nb-border: #e2e8f0;
    --nb-red-bg: rgba(239, 68, 68, 0.14);
    --nb-green-bg: rgba(16, 185, 129, 0.14);
  }
  .arena {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    color: var(--nb-fg);
    border: 2px solid var(--nb-border);
    box-shadow: 4px 4px 0 var(--nb-accent);
    background: var(--nb-bg);
  }
  .arena-hdr {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    border-bottom: 2px solid var(--nb-border);
    background: var(--nb-card);
    font-weight: 800;
    font-size: 12px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .verdict-stamp {
    padding: 3px 8px;
    border: 2px solid var(--nb-border);
    font-weight: 900;
    font-size: 11px;
  }
  .split {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  }
  @media (max-width: 740px) {
    .split { grid-template-columns: 1fr; }
  }
  .red-pane {
    background: var(--nb-term);
    color: var(--nb-term-fg);
    padding: 14px;
    border-right: 2px solid var(--nb-border);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  @media (max-width: 740px) {
    .red-pane { border-right: none; border-bottom: 2px solid var(--nb-border); }
  }
  .blue-pane {
    padding: 14px;
    background: var(--nb-bg);
    display: flex;
    flex-direction: column;
    gap: 11px;
  }
  .pane-tag {
    display: inline-block;
    font-size: 11px;
    font-weight: 900;
    letter-spacing: 0.06em;
    padding: 2px 7px;
    border: 2px solid currentColor;
    width: fit-content;
  }
  .atk-btn {
    text-align: left;
    background: #131b2e;
    color: #f8fafc;
    border: 2px solid #475569;
    padding: 8px 10px;
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 3px 3px 0 #ef4444;
    transition: transform 0.08s, box-shadow 0.08s;
  }
  .atk-btn:hover { border-color: #f87171; }
  .atk-btn.active {
    background: #2a0f18;
    border-color: #ef4444;
    color: #fecaca;
  }
  .atk-btn:active, .fire-btn:active, .preset-btn:active {
    transform: translate(2px, 2px);
    box-shadow: 1px 1px 0 #ef4444;
  }
  .term-log {
    background: #05080f;
    border: 2px solid #334155;
    padding: 9px 10px;
    font-size: 11px;
    line-height: 1.5;
    min-height: 124px;
    white-space: pre-wrap;
    color: #cbd5e1;
  }
  .gate-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 7px 10px;
    border: 2px solid var(--nb-border);
    background: var(--nb-card);
    box-shadow: 3px 3px 0 var(--nb-accent);
    cursor: pointer;
    font-size: 11.5px;
    font-weight: 700;
  }
  .gate-state {
    padding: 2px 6px;
    border: 2px solid var(--nb-border);
    font-size: 10.5px;
    font-weight: 900;
    white-space: nowrap;
  }
  .preset-bar { display: flex; gap: 8px; flex-wrap: wrap; }
  .preset-btn {
    background: var(--nb-card);
    color: var(--nb-fg);
    border: 2px solid var(--nb-border);
    box-shadow: 2px 2px 0 var(--nb-accent);
    padding: 4px 9px;
    font-size: 11px;
    font-weight: 800;
    cursor: pointer;
  }
  .circuit-box {
    border: 2px solid var(--nb-border);
    padding: 8px;
    background: var(--nb-card);
  }
  .math-strip {
    border: 2px solid var(--nb-border);
    padding: 8px 10px;
    font-size: 11.5px;
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    font-weight: 700;
  }
</style>

<div class="arena">
  <div class="arena-hdr">
    <span>ZERO-TRUST KILL-CHAIN SIMULATOR // INGRESS -> API -> AGENT -> KMS/DB</span>
    <span id="verdictStamp" class="verdict-stamp">BREACH ACTIVE</span>
  </div>
  <div class="split">
    <div class="red-pane">
      <span class="pane-tag" style="color:#f87171;">RED-TEAM EXPLOIT CONSOLE</span>
      <button type="button" class="atk-btn active" data-atk="agent">
        [EXPLOIT 01] Replay Stolen Bearer + Prompt-Inject AI Agent
      </button>
      <button type="button" class="atk-btn" data-atk="ssrf">
        [EXPLOIT 02] Webhook SSRF -> AWS IMDSv1 -> Unbound KMS Decrypt
      </button>
      <button type="button" class="atk-btn" data-atk="oracle">
        [EXPLOIT 03] Pre-Auth Ciphertext Tamper + Tenant Blob Swap
      </button>
      <div class="term-log" id="termLog"></div>
    </div>

    <div class="blue-pane">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <span class="pane-tag" style="color:var(--nb-accent);">BLUE-TEAM CRYPTOGRAPHIC GATES</span>
        <div class="preset-bar">
          <button type="button" class="preset-btn" id="btnVuln">DROP ALL GATES</button>
          <button type="button" class="preset-btn" id="btnHard">ENGAGE ZERO-TRUST</button>
        </div>
      </div>

      <div class="gate-row" data-gate="dpop">
        <span>G1: DPoP RFC 9449 / SPIFFE mTLS Sender Proof</span>
        <span class="gate-state" id="st_dpop">OFF</span>
      </div>
      <div class="gate-row" data-gate="imds">
        <span>G2: SafeDialer Socket Pin + IMDSv2 (HopLimit=1)</span>
        <span class="gate-state" id="st_imds">OFF</span>
      </div>
      <div class="gate-row" data-gate="obo">
        <span>G3: RFC 8693 OBO Narrowing + Zanzibar ReBAC</span>
        <span class="gate-state" id="st_obo">OFF</span>
      </div>
      <div class="gate-row" data-gate="kms">
        <span>G4: AEAD Tag-First + KMS EncryptionContext AAD</span>
        <span class="gate-state" id="st_kms">OFF</span>
      </div>

      <div class="circuit-box">
        <svg viewBox="0 0 520 86" width="100%" height="auto" role="img" aria-label="Zero-Trust Hop Circuit">
          <line id="e1" x1="108" y1="43" x2="148" y2="43" stroke="#ef4444" stroke-width="3.5"/>
          <line id="e2" x1="246" y1="43" x2="286" y2="43" stroke="#ef4444" stroke-width="3.5"/>
          <line id="e3" x1="384" y1="43" x2="424" y2="43" stroke="#ef4444" stroke-width="3.5"/>

          <rect id="n0" x="8" y="15" width="100" height="56" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <text x="58" y="39" text-anchor="middle" fill="currentColor" font-size="10.5" font-weight="800">INGRESS</text>
          <text id="s0" x="58" y="56" text-anchor="middle" fill="currentColor" font-size="9">Edge / TLS</text>

          <rect id="n1" x="148" y="15" width="98" height="56" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <text x="197" y="39" text-anchor="middle" fill="currentColor" font-size="10.5" font-weight="800">API GW</text>
          <text id="s1" x="197" y="56" text-anchor="middle" fill="currentColor" font-size="9">AuthN / SSRF</text>

          <rect id="n2" x="286" y="15" width="98" height="56" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <text x="335" y="39" text-anchor="middle" fill="currentColor" font-size="10.5" font-weight="800">AI AGENT</text>
          <text id="s2" x="335" y="56" text-anchor="middle" fill="currentColor" font-size="9">OBO / ReBAC</text>

          <rect id="n3" x="424" y="15" width="88" height="56" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <text x="468" y="39" text-anchor="middle" fill="currentColor" font-size="10.5" font-weight="800">KMS / DB</text>
          <text id="s3" x="468" y="56" text-anchor="middle" fill="currentColor" font-size="9">AEAD + RLS</text>
        </svg>
      </div>

      <div class="math-strip" id="mathStrip"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var state = {
    atk: 'agent',
    gates: { dpop: false, imds: false, obo: false, kms: false }
  };

  var scenarios = {
    agent: {
      steps: [
        { gate: 'dpop', ok: '[HOP 1 BLOCKED] DPoP proof missing private-key signature for cnf.jkt! Stolen Bearer rejected at Ingress (401).', bad: '[HOP 1 PWNED] Stolen Bearer accepted without sender key proof.' },
        { gate: null, ok: '', bad: '[HOP 2 PASS] API forwards full user root token to Triage AI Agent.' },
        { gate: 'obo', ok: '[HOP 3 BLOCKED] RFC 8693 OBO narrowed aud="svc://docs" & Zanzibar denied doc:wire#approver! Confused deputy halted (403).', bad: '[HOP 3 PWNED] Prompt-injected Agent invokes POST /prod/wire with god-scope token!' },
        { gate: 'kms', ok: '[HOP 4 BLOCKED] KMS EncryptionContext mismatch rejects cross-tenant wire payload.', bad: '[HOP 4 BREACH] USD 250,000 wire signed & PII blob decrypted!' }
      ]
    },
    ssrf: {
      steps: [
        { gate: null, ok: '', bad: '[HOP 1 PASS] Attacker submits webhook URL http://rebind.evil.io/hook.' },
        { gate: 'imds', ok: '[HOP 2 BLOCKED] Dialer.Control blocked 169.254.169.254 at connect() & IMDSv2 HopLimit=1 dropped pod PUT token!', bad: '[HOP 2 PWNED] DNS rebound to 169.254.169.254; IMDSv1 leaked IAM Role temporary keys!' },
        { gate: 'obo', ok: '[HOP 3 BLOCKED] Workload IAM session policy + Zanzibar blocked wildcard S3/RDS dump.', bad: '[HOP 3 PWNED] Stolen EC2 IAM credentials enumerate S3 encrypted customer vault.' },
        { gate: 'kms', ok: '[HOP 4 BLOCKED] KMS Decrypt denied: attacker lacks signed per-tenant EncryptionContext AAD!', bad: '[HOP 4 BREACH] kms:Decrypt(*) succeeded on 1.2M S3 customer records!' }
      ]
    },
    oracle: {
      steps: [
        { gate: 'dpop', ok: '[HOP 1 BLOCKED] Unsigned mTLS/DPoP frame dropped prior to HTTP body read.', bad: '[HOP 1 PASS] Unbound session reaches API parser.' },
        { gate: 'kms', ok: '[HOP 2 BLOCKED] Doom Principle enforced: AEAD Poly1305/GCM tag failed in constant time BEFORE JSON parse!', bad: '[HOP 2 PWNED] Server parsed tampered header & leaked padding/error oracle!' },
        { gate: 'obo', ok: '[HOP 3 BLOCKED] Zanzibar tuple check rejected cross-tenant object reference.', bad: '[HOP 3 PWNED] Attacker copied Victim CiphertextBlob into own profile row.' },
        { gate: 'kms', ok: '[HOP 4 BLOCKED] KMS AAD tenant_id="victim" != "attacker"; authentication tag invalid!', bad: '[HOP 4 BREACH] App decrypted Victim SSN blob inside Attacker dashboard!' }
      ]
    }
  };

  function el(id) { return document.getElementById(id); }

  function render() {
    var gNames = ['dpop', 'imds', 'obo', 'kms'];
    var activeCount = 0;
    for (var i = 0; i < gNames.length; i++) {
      var k = gNames[i];
      var on = state.gates[k];
      if (on) activeCount++;
      var badge = el('st_' + k);
      badge.textContent = on ? 'LOCKED' : 'OPEN';
      badge.style.background = on ? 'var(--nb-green-bg)' : 'var(--nb-red-bg)';
      badge.style.color = on ? 'var(--nb-green)' : 'var(--nb-red)';
    }

    var steps = scenarios[state.atk].steps;
    var lines = ['$ ./redteam-runner --chain=' + state.atk];
    var stoppedAt = -1;
    for (var s = 0; s < steps.length; s++) {
      var st = steps[s];
      if (st.gate && state.gates[st.gate]) {
        lines.push(st.ok);
        stoppedAt = s;
        break;
      } else {
        lines.push(st.bad);
      }
    }

    var breached = stoppedAt === -1;
    lines.push(breached
      ? '>> RESULT: [CRITICAL BREACH] Full kill-chain reached KMS/DB!'
      : '>> RESULT: [CONTAINED AT HOP ' + (stoppedAt + 1) + '] Exploit chain severed.');
    el('termLog').textContent = lines.join('\n');

    var stamp = el('verdictStamp');
    stamp.textContent = breached ? 'PWNED // EXFILTRATION COMPLETE' : 'CONTAINED // GATE HALTED AT HOP ' + (stoppedAt + 1);
    stamp.style.background = breached ? 'var(--nb-red-bg)' : 'var(--nb-green-bg)';
    stamp.style.color = breached ? 'var(--nb-red)' : 'var(--nb-green)';

    for (var n = 0; n < 4; n++) {
      var node = el('n' + n);
      var sub = el('s' + n);
      if (stoppedAt === -1) {
        node.setAttribute('stroke', '#ef4444');
        sub.textContent = 'COMPROMISED';
      } else if (n < stoppedAt) {
        node.setAttribute('stroke', '#f59e0b');
        sub.textContent = 'REACHED';
      } else if (n === stoppedAt) {
        node.setAttribute('stroke', '#10b981');
        sub.textContent = 'GATE BLOCKED';
      } else {
        node.setAttribute('stroke', 'currentColor');
        sub.textContent = 'ISOLATED';
      }
    }

    var edges = ['e1', 'e2', 'e3'];
    for (var e = 0; e < 3; e++) {
      var line = el(edges[e]);
      var reached = (stoppedAt === -1) || (e < stoppedAt);
      line.setAttribute('stroke', reached ? '#ef4444' : '#10b981');
      line.setAttribute('stroke-dasharray', reached ? 'none' : '4,3');
    }

    var prob = Math.pow(0.08, Math.max(1, activeCount));
    var probStr = activeCount === 0 ? '0.35 (Single-Hop OR)' : prob.toExponential(1) + ' (' + activeCount + '-Gate AND)';
    el('mathStrip').innerHTML =
      '<span>ACTIVE GATES: ' + activeCount + ' / 4</span>' +
      '<span>JOINT BREACH P(AND): ' + probStr + '</span>';
  }

  var atkBtns = document.querySelectorAll('.atk-btn');
  for (var i = 0; i < atkBtns.length; i++) {
    atkBtns[i].addEventListener('click', function() {
      for (var j = 0; j < atkBtns.length; j++) atkBtns[j].classList.remove('active');
      this.classList.add('active');
      state.atk = this.getAttribute('data-atk');
      render();
    });
  }

  var gateRows = document.querySelectorAll('.gate-row');
  for (var g = 0; g < gateRows.length; g++) {
    gateRows[g].addEventListener('click', function() {
      var k = this.getAttribute('data-gate');
      state.gates[k] = !state.gates[k];
      render();
    });
  }

  el('btnVuln').addEventListener('click', function() {
    state.gates = { dpop: false, imds: false, obo: false, kms: false };
    render();
  });
  el('btnHard').addEventListener('click', function() {
    state.gates = { dpop: true, imds: true, obo: true, kms: true };
    render();
  });

  render();
})();
</script>
```

---

## 4. Complete Module Index & Engineering Curriculum

Each module pairs mathematical specifications and real-world postmortems with production Go, Rust, SQL, and TypeScript implementations plus an interactive Red-Team vs Blue-Team verification simulator:

<doc-cards cols="2">

<doc-card title="01: Applied Cryptography & Cloud KMS Envelope" icon="shield" badge="AEAD / HSM" href="./01-APPLIED-CRYPTOGRAPHY-AND-KMS-ENVELOPE.md">

`AES-256-GCM` nonce-reuse `GHASH` polynomial catastrophe vs `AES-GCM-SIV` & `XChaCha20-Poly1305`, `HKDF`, `Argon2id`, `Ed25519`, and Cloud KMS Envelope rotation without S3 re-encryption.

</doc-card>

<doc-card title="02: OAuth 2.1, Passkeys, DPoP & Zanzibar ReBAC" icon="bolt" badge="AuthN / AuthZ" href="./02-MODERN-IDENTITY-OAUTH21-PASSKEYS-AND-ZANZIBAR.md">

Sender-constrained `DPoP` (RFC 9449) & `mTLS`, FIDO2 `WebAuthn` origin cryptography, RFC 8693 On-Behalf-Of AI Agent token exchange, and Google Zanzibar relation tuples with `Zookie` consistency.

</doc-card>

<doc-card title="03: Cloud SSRF, Race Conditions & Injection Defense" icon="warning" badge="AppSec / TOCTOU" href="./03-CLOUD-SSRF-RACE-CONDITIONS-AND-INJECTION-DEFENSE.md">

AWS IMDSv1 vs session-bound IMDSv2 (`HopLimit=1`), DNS rebinding TOCTOU defeated via Go `net.Dialer.Control`, atomic conditional SQL double-spend prevention, BOLA, and AST parameterization.

</doc-card>

<doc-card title="04: Supply Chain, SLSA L3, Keyless OIDC & Secrets" icon="code" badge="SLSA / Sigstore" href="./04-SUPPLY-CHAIN-SLSA-OIDC-AND-SECRETS-GOVERNANCE.md">

Dependency confusion, GitHub Actions `pull_request_target` pwn-requests, Sigstore `Fulcio` + `Rekor` transparency logs, AWS STS OIDC trust conditions, and HashiCorp Vault dynamic DB leases.

</doc-card>

</doc-cards>
