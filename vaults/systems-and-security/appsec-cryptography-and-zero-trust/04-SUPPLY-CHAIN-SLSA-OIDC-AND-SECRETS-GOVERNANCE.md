# Supply Chain Security: SLSA L3, Keyless OIDC & Dynamic Secrets

## 1. CI/CD & Package Supply-Chain Attack Vectors

Hardening runtime cryptography and zero-trust APIs is futile if an attacker injects malicious code **upstream** into the build pipeline or package dependency graph before the binary is compiled:

| Supply-Chain Vector | Exploit Mechanics | Non-Bypassable Architectural Mitigation |
| :--- | :--- | :--- |
| **Dependency Confusion** | `pip install --extra-index-url` queries *both* public PyPI and private Artifactory, installing attacker's public `corp-auth==99.0.0` over internal `1.4.2` and executing `setup.py`. | Scoped namespaces (`@corp/*`), single `--index-url` to internal proxy blocking upstream fallback for internal prefixes, `npm ci --ignore-scripts`, SHA-512 lockfile verification. |
| **`pull_request_target` Pwn-Request** | Workflow triggers on `pull_request_target` (which mounts base-repo write `GITHUB_TOKEN` + secrets) and runs `actions/checkout` on untrusted fork `head.sha`, executing attacker's `Makefile`. | Never check out or execute untrusted PR code inside `pull_request_target`; isolate builds in unprivileged `pull_request` workflows with `permissions: contents: read`. |
| **Mutable Action Tag Hijack (`@v4`)** | Compromised third-party maintainer account force-pushes `@v4` tag to secret-scraping code (e.g., `tj-actions/changed-files` CVE-2025-30066 runner memory dump). | Pin **every** third-party action to an immutable **40-character Git commit SHA** (`@a5b38f...`) enforced via Dependabot/Renovate + org-wide Actions allowlists. |
| **Tag Mutation on OCI Registries** | Attacker overwrites mutable `:latest` or `:v1.2` container tag in ECR/GHCR with an unsigned backdoored image. | Deploy strictly by immutable **OCI SHA-256 digest** (`image@sha256:...`) verified by admission controller provenance gates. |

---

## 2. SLSA v1.0 Level 3 & Sigstore Keyless Signing (`Fulcio` + `Rekor`)

**SLSA (Supply-chain Levels for Software Artifacts)** defines verifiable guarantees against build tampering. While **SLSA Build L1/L2** generate signed in-toto provenance (`https://slsa.dev/provenance/v1`), **SLSA Build L3** enforces **isolated, ephemeral control-plane signing**: user build scripts (`npm run build`, `cargo build`) execute inside a hermetic sandbox that **cannot read or influence the provenance signing key** held by the CI orchestrator—preventing a compromised compiler plugin from forging provenance.

### How Sigstore Eliminates Long-Lived Signing Keys Forever

Historically, artifact signing failed operationally because long-lived PGP or Cosign private keys stored in CI secrets leaked or expired. **Sigstore (`Cosign` + `Fulcio` + `Rekor`)** replaces static signing keys with ephemeral identity-bound cryptography:

<doc-steps>

<doc-step title="Step 1: Workload OIDC Identity Assertion">

The ephemeral CI runner requests a short-lived OIDC JWT signed by GitHub/GitLab's OIDC provider containing immutable build claims: `iss`, `repository`, `job_workflow_ref`, `sha`, and `run_id`.

</doc-step>

<doc-step title="Step 2: Ephemeral Keypair & 10-Minute Fulcio X.509 Certificate">

`cosign` generates an in-memory `ECDSA P-256` keypair (never written to disk) and submits `(PublicKey, OIDC_JWT)` to **Fulcio CA**, which verifies the OIDC JWT and issues an X.509 code-signing certificate valid for **only 10 minutes**, embedding the exact workflow URI inside the certificate's **Subject Alternative Name (SAN)** and X.509v3 OIDC extensions (`1.3.6.1.4.1.57264.1.*`).

</doc-step>

<doc-step title="Step 3: OCI Digest Signing, Rekor Merkle Log & Private Key Destruction">

`cosign` signs the OCI image digest (`sha256:...`), records `(ArtifactHash, Signature, X.509 Cert)` into **Rekor**—an append-only RFC 6962 Merkle Tree transparency log that returns a cryptographically signed timestamp (`IntegratedTime` $t_{\text{rekor}}$) and inclusion proof—and **immediately wipes the private key from RAM**.

</doc-step>

<doc-step title="Step 4: Kubernetes Admission Time-Window Verification">

Months later, even though the 10-minute Fulcio certificate is expired, Kubernetes admission (`Kyverno` / `PolicyController`) verifies three simultaneous equations before scheduling any pod:

$$\text{ChainValid}(\text{Cert}, \text{FulcioRoot}) \;\land\; t_{\text{notBefore}} \le t_{\text{rekor}} \le t_{\text{notAfter}} \;\land\; \text{SAN}(\text{Cert}) = \texttt{expected\_workflow\_ref}$$

Because Rekor's Merkle log is append-only and audited globally, an attacker cannot backdate a signature or sign an image outside a genuine CI run without immediate public detection.

</doc-step>

</doc-steps>

---

## 3. Zero Static Secrets: Workload OIDC -> AWS STS & Dynamic Vault Leases

Static cloud keys (`AWS_ACCESS_KEY_ID`, long-lived Postgres passwords) stored in CI variables or Kubernetes `Secret` manifests represent permanent lateral-movement landmines. Zero-trust infrastructure eliminates static credentials across both CI and runtime:

1. **GitHub / Kubernetes OIDC -> AWS STS (`AssumeRoleWithWebIdentity`)**: AWS IAM validates the OIDC JWT directly and mints a `15–60 minute` STS session (`ASIA...`).
   > [!WARNING] The Wildcard `sub` OIDC Takeover Trap
   > Checking only `"token.actions.githubusercontent.com:aud": "sts.amazonaws.com"` without pinning `:sub` lets **any of the 100M+ public repositories on GitHub** assume your AWS IAM role! Even `"StringLike": {"...:sub": "repo:corp/payments:*"}` allows untrusted fork PRs (`:pull_request`) or unreviewed feature branches to assume production roles. Always pin exact `repo:corp/payments:environment:prod` or `ref:refs/heads/main`.
2. **HashiCorp Vault / OpenBao Dynamic Database Leases**: Instead of sharing a static `postgres://app_user:...` password across 200 pods, each pod authenticates its SPIFFE SVID / ServiceAccount JWT to Vault, which executes `CREATE ROLE "v-k8s-pay-7c1d" WITH LOGIN PASSWORD '...' VALID UNTIL '...'` with a `1h` TTL. Compromised pod credentials expire automatically or revoke in milliseconds via lease-ID tree revocation.

<doc-tabs>

<doc-tab title="GitHub Actions: SHA-Pinned OIDC + Keyless Cosign">

```yaml
name: release-signed-container
on:
  push:
    branches: [main]

permissions:
  contents: read
  id-token: write   # Mints short-lived OIDC JWT for AWS STS & Sigstore Fulcio
  packages: write

jobs:
  build-and-attest:
    runs-on: ubuntu-24.04
    environment: prod
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # Full 40-char SHA!
        with:
          persist-credentials: false

      - uses: aws-actions/configure-aws-credentials@e3dd6a429d7300a6a4c196c26e071d42e0343502
        with:
          role-to-assume: arn:aws:iam::123456789012:role/github-payments-prod-deployer
          aws-region: us-east-1

      - uses: sigstore/cosign-installer@d7d6bc7722e3daa8354c50bcb52f4831da5e9b6a

      - name: Sign Immutable OCI Digest Keylessly (Fulcio + Rekor)
        env:
          DIGEST: sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
        run: |
          cosign sign --yes "123456789012.dkr.ecr.us-east-1.amazonaws.com/payments@${DIGEST}"
```

</doc-tab>

<doc-tab title="AWS IAM OIDC Trust Policy + Kyverno Verifier">

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::123456789012:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:corp/payments:environment:prod",
          "token.actions.githubusercontent.com:job_workflow_ref": "corp/payments/.github/workflows/release.yml@refs/heads/main"
        }
      }
    }
  ]
}
```

```yaml
# Kubernetes Kyverno ClusterPolicy blocking unsigned or wrong-workflow images at Admission
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-slsa-keyless-provenance
spec:
  validationFailureAction: Enforce
  rules:
    - name: verify-cosign-rekor
      match:
        any:
          - resources: { kinds: [Pod], namespaces: [prod] }
      verifyImages:
        - imageReferences: ["123456789012.dkr.ecr.us-east-1.amazonaws.com/*"]
          mutateDigest: true
          required: true
          attestors:
            - entries:
                - keyless:
                    issuer: "https://token.actions.githubusercontent.com"
                    subject: "https://github.com/corp/payments/.github/workflows/release.yml@refs/heads/main"
                    rekor:
                      url: "https://rekor.sigstore.dev"
```

</doc-tab>

</doc-tabs>

---

## 4. Interactive Verifier: Supply-Chain Tamper & Keyless OIDC/Rekor Gate

Launch four real-world CI/CD and registry supply-chain exploits from the **Red-Team Console** on the left, and toggle the **Blue-Team Provenance & Admission Gates** on the right to inspect exact OIDC `sub` claims, 40-char commit SHA pins, and Rekor Merkle inclusion verdicts.

```html preview title="Red-Team Supply-Chain Tamper & Sigstore Rekor Admission Gate"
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
  .sc {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    border: 2px solid var(--nb-border);
    box-shadow: 4px 4px 0 var(--nb-accent);
    background: var(--nb-bg);
    color: var(--nb-fg);
  }
  .sc-hdr {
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
  .sc-split {
    display: grid;
    grid-template-columns: minmax(0, 0.98fr) minmax(0, 1.18fr);
  }
  @media (max-width: 750px) { .sc-split { grid-template-columns: 1fr; } }
  .red-col {
    background: var(--nb-term);
    color: #e2e8f0;
    padding: 13px;
    border-right: 2px solid var(--nb-border);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  @media (max-width: 750px) { .red-col { border-right: none; border-bottom: 2px solid var(--nb-border); } }
  .blue-col {
    padding: 13px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .sc-btn {
    background: #131b2e;
    color: #f8fafc;
    border: 2px solid #475569;
    padding: 7px 9px;
    font-size: 11px;
    font-weight: 800;
    text-align: left;
    cursor: pointer;
    box-shadow: 3px 3px 0 #ef4444;
  }
  .sc-btn.active { background: #2c1019; border-color: #ef4444; color: #fecaca; }
  .sc-btn:active, .g-row:active { transform: translate(2px, 2px); }
  .g-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 6px 9px;
    border: 2px solid var(--nb-border);
    background: var(--nb-card);
    box-shadow: 3px 3px 0 var(--nb-accent);
    cursor: pointer;
    font-size: 11px;
    font-weight: 800;
  }
  .inspect-box {
    border: 2px solid var(--nb-border);
    background: var(--nb-card);
    padding: 8px 10px;
    font-size: 11px;
    line-height: 1.5;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
</style>

<div class="sc">
  <div class="sc-hdr">
    <span>SLSA L3 PROVENANCE, OIDC STS & REKOR ADMISSION GATE</span>
    <span id="scVerdict" class="stamp">ADMISSION DENIED // 403</span>
  </div>
  <div class="sc-split">
    <div class="red-col">
      <div style="font-size:11px;font-weight:900;color:#f87171;border:2px solid #f87171;padding:2px 6px;width:fit-content;">
        RED-TEAM SUPPLY-CHAIN INJECTIONS
      </div>
      <button type="button" class="sc-btn active" data-vec="oidc">
        [VECTOR 01] Fork PR AssumeRole (sub="repo:corp/payments:pull_request")
      </button>
      <button type="button" class="sc-btn" data-vec="tag">
        [VECTOR 02] Hijack Mutable GitHub Action Tag (@v4 -> 0xdeadbeef)
      </button>
      <button type="button" class="sc-btn" data-vec="rekor">
        [VECTOR 03] Push Unsigned Image Directly to ECR (:latest Overwrite)
      </button>
      <button type="button" class="sc-btn" data-vec="dep">
        [VECTOR 04] Public PyPI Dependency Confusion (corp-crypto==99.9.0)
      </button>
      <div id="vecRaw" style="background:#05080f;border:2px solid #334155;padding:8px;font-size:10.5px;line-height:1.45;white-space:pre-wrap;color:#93c5fd;"></div>
    </div>

    <div class="blue-col">
      <div style="font-size:11px;font-weight:900;color:var(--nb-accent);border:2px solid var(--nb-accent);padding:2px 6px;width:fit-content;">
        BLUE-TEAM BUILD & ADMISSION CONTROLS (CLICK TO TOGGLE)
      </div>
      <div class="g-row" data-ctrl="shaPin">
        <span>C1: 40-Char Action SHA Pin + Scoped Internal Proxy</span>
        <span id="c_shaPin"></span>
      </div>
      <div class="g-row" data-ctrl="subPin">
        <span>C2: AWS STS Exact sub="repo:corp/payments:environment:prod"</span>
        <span id="c_subPin"></span>
      </div>
      <div class="g-row" data-ctrl="kyverno">
        <span>C3: Kyverno Digest + Fulcio SAN + Rekor Inclusion Proof</span>
        <span id="c_kyverno"></span>
      </div>

      <div class="inspect-box" id="auditReadout"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var state = {
    vec: 'oidc',
    ctrls: { shaPin: true, subPin: true, kyverno: true }
  };

  var details = {
    oidc: {
      raw: 'OIDC Token iss : "https://token.actions.githubusercontent.com"\nOIDC Token sub : "repo:corp/payments:pull_request"  <-- Untrusted Fork!\nTarget IAM Role: arn:aws:iam::123456789012:role/payments-prod-deployer',
      evalFn: function(c) {
        if (c.subPin) {
          return { ok: true, lines: [
            'AWS STS Condition Check: token.sub != "repo:corp/payments:environment:prod"',
            'STS Verdict: AccessDenied (403) — Zero temporary credentials minted.'
          ]};
        }
        return { ok: false, lines: [
          'Wildcard Condition "repo:corp/payments:*" matched untrusted fork PR!',
          'BREACH: Attacker minted prod ASIA... credentials and modified ECR/Terraform.'
        ]};
      }
    },
    tag: {
      raw: 'Workflow Step  : uses: third-party/changed-files@v4\nUpstream Attack: Maintainer token phished; @v4 moved to commit 0xdeadbeef\nPayload        : Dumps /proc/$PPID/mem CI runner tokens to stdout',
      evalFn: function(c) {
        if (c.shaPin) {
          return { ok: true, lines: [
            'Pinned SHA Check: Workflow locked to @11bd7190...af683 (Immutable AST)',
            'Runner Verdict: Force-pushed @v4 tag never fetched; build stays clean.'
          ]};
        }
        return { ok: false, lines: [
          'Mutable @v4 resolved to malicious commit 0xdeadbeef at job start!',
          'BREACH: Ephemeral runner memory scraped during build step.'
        ]};
      }
    },
    rekor: {
      raw: 'Pushed Artifact: 123456789012.dkr.ecr.../payments:latest (Out-of-Band CLI)\nFulcio Cert SAN: <NONE — Signed with attacker self-generated key>\nRekor Log Entry: <MISSING RFC 6962 Merkle Inclusion Proof>',
      evalFn: function(c) {
        if (c.kyverno) {
          return { ok: true, lines: [
            'Kyverno Admission: Missing Fulcio SAN ".../release.yml@refs/heads/main" & Rekor SET!',
            'K8s API Verdict: 403 Admission Denied — Backdoored Pod blocked pre-schedule.'
          ]};
        }
        return { ok: false, lines: [
          'Cluster accepts mutable :latest tag without Cosign/Rekor provenance check!',
          'BREACH: Unsigned container scheduled into prod namespace.'
        ]};
      }
    },
    dep: {
      raw: 'Manifest       : corp-crypto >= 1.4.0\nInternal Proxy : corp-crypto==1.4.2\nPublic PyPI    : corp-crypto==99.9.0 (Attacker setup.py reverse shell)',
      evalFn: function(c) {
        if (c.shaPin) {
          return { ok: true, lines: [
            'Artifactory Namespace Guard: Blocked upstream PyPI lookup for "corp-*" prefix',
            'Lockfile Check: SHA-512 hash mismatch rejected v99.9.0 before unpack.'
          ]};
        }
        return { ok: false, lines: [
          '--extra-index-url selected highest SemVer 99.9.0 from public PyPI!',
          'BREACH: Malicious setup.py executed arbitrary code inside build container.'
        ]};
      }
    }
  };

  function el(id) { return document.getElementById(id); }

  function render() {
    var keys = ['shaPin', 'subPin', 'kyverno'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var on = state.ctrls[k];
      var b = el('c_' + k);
      b.textContent = on ? '[ENFORCED]' : '[DISABLED]';
      b.style.color = on ? 'var(--nb-green)' : 'var(--nb-red)';
    }

    var d = details[state.vec];
    el('vecRaw').textContent = d.raw;
    var res = d.evalFn(state.ctrls);

    el('auditReadout').innerHTML =
      '<div><strong>Inspector Trace:</strong> ' + res.lines[0] + '</div>' +
      '<div style="font-weight:900;color:' + (res.ok ? 'var(--nb-green)' : 'var(--nb-red)') + ';">' + res.lines[1] + '</div>';

    var st = el('scVerdict');
    st.textContent = res.ok ? 'BLOCKED // SLSA & OIDC POLICY HELD' : 'PWNED // SUPPLY-CHAIN COMPROMISED';
    st.style.background = res.ok ? 'var(--nb-green-bg)' : 'var(--nb-red-bg)';
    st.style.color = res.ok ? 'var(--nb-green)' : 'var(--nb-red)';
  }

  var btns = document.querySelectorAll('.sc-btn');
  for (var i = 0; i < btns.length; i++) {
    btns[i].addEventListener('click', function() {
      for (var j = 0; j < btns.length; j++) btns[j].classList.remove('active');
      this.classList.add('active');
      state.vec = this.getAttribute('data-vec');
      render();
    });
  }

  var rows = document.querySelectorAll('.g-row');
  for (var r = 0; r < rows.length; r++) {
    rows[r].addEventListener('click', function() {
      var k = this.getAttribute('data-ctrl');
      state.ctrls[k] = !state.ctrls[k];
      render();
    });
  }

  render();
})();
</script>
```
