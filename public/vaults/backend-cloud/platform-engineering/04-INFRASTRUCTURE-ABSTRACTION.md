# Infrastructure Abstraction

A comprehensive guide to infrastructure abstraction -- hiding complexity behind simple
interfaces to enable developer self-service. Covers Crossplane, GitOps, Kubernetes operators,
Terraform, Pulumi, and Internal Developer Portal tools.

---

## Table of Contents

1. [Why Abstract Infrastructure](#1-why-abstract-infrastructure)
2. [Crossplane](#2-crossplane)
3. [GitOps (ArgoCD & Flux)](#3-gitops-argocd--flux)
4. [Kubernetes Operators](#4-kubernetes-operators)
5. [Terraform as Platform Building Blocks](#5-terraform-as-platform-building-blocks)
6. [Pulumi](#6-pulumi)
7. [IaC Tools Comparison](#7-iac-tools-comparison)
8. [Internal Developer Portal Tools](#8-internal-developer-portal-tools)
9. [Common Interview Questions](#9-common-interview-questions)
10. [Quick Reference](#10-quick-reference)

---

## 1. Why Abstract Infrastructure

```
WITHOUT ABSTRACTION                WITH ABSTRACTION

Developer writes:                  Developer writes:
  200-line Terraform               ┌──────────────────┐
  50-line Helm chart               │ kind: Database    │
  30-line ArgoCD app               │ spec:             │
  20-line service account          │   engine: postgres│
  15-line network policy           │   size: medium    │
  ─────────────────                │   backup: daily   │
  315 lines of infra code          └──────────────────┘
                                   10 lines. Platform handles the rest.
```

**Benefits:**
- **Cognitive load reduction**: Developers focus on business logic
- **Consistency**: Same infra patterns across all teams
- **Governance**: Security and compliance built into abstractions
- **Speed**: Minutes instead of days to provision infrastructure

---

## 2. Crossplane

Kubernetes-native infrastructure-as-code using the Kubernetes API.

### Architecture

```mermaid
flowchart TD
    subgraph XP["CROSSPLANE ON KUBERNETES"]
        Claim["Developer submits Claim:<br/>kind: DBClaim<br/>spec: engine=postgres, size=medium"]
        XRD["XRD (Schema)<br/>(Defines what devs can request)"]
        Comp["Composition<br/>(Defines how to build)"]
        Prov["Provider-AWS (or GCP, Azure)<br/>(Manages cloud resources via APIs)"]
        Cloud["AWS RDS Instance + VPC + Security Group<br/>(Actual cloud resources)"]
        Claim --> Comp
        XRD -.->|"validates"| Claim
        Comp --> Prov --> Cloud
    end
```

### Key Concepts

| Concept | Description |
|---------|-------------|
| **Provider** | Plugin for a cloud/service (AWS, GCP, Azure, Helm, K8s) |
| **Managed Resource** | 1:1 mapping to a cloud resource (RDS, S3, etc.) |
| **Composition** | Template combining multiple managed resources |
| **XRD** | Schema defining what developers can request |
| **Claim** | Developer's simplified request for infrastructure |

### Claim Example

```yaml
# What the developer writes (simple)
apiVersion: database.example.com/v1alpha1
kind: PostgreSQLClaim
metadata:
  name: my-app-db
spec:
  parameters:
    storageGB: 20
    version: "15"
```

The Composition (written by the platform team) expands this into RDS instance + security group + subnet group + parameter group + IAM role.

```html preview title="Crossplane XRD Claim-to-Composition Expander & Drift Reconciliation Simulator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Crossplane Claim-to-Composition & Drift Simulator</title>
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
    font-size: 12.5px; line-height: 1.4;
  }
  .wrap { padding: 12px 14px; display: flex; flex-direction: column; gap: 9px; }
  .controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 225px), 1fr));
    gap: 8px; align-items: center;
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 8px 10px;
  }
  .grp { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
  .lbl { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); margin-right: 2px; }
  button {
    appearance: none; border: 1px solid var(--border); background: var(--panel-alt);
    color: var(--ink); border-radius: 6px; padding: 4px 8px; font-size: 11px;
    font-weight: 600; cursor: pointer; font-family: inherit; transition: all 0.14s ease;
  }
  button:hover { border-color: var(--accent); }
  button.active { background: var(--accent); color: #ffffff; border-color: var(--accent); }
  button.drift-btn { border-color: var(--bad); color: var(--bad); }
  button.drift-btn:hover, button.drift-btn.active { background: var(--bad); color: #ffffff; }
  .metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 145px), 1fr));
    gap: 7px;
  }
  .metric {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 6px 9px; font-variant-numeric: tabular-nums;
  }
  .metric .k { font-size: 10px; text-transform: uppercase; color: var(--muted); font-weight: 700; }
  .metric .v { font-size: 13px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin-top: 1px; }
  .canvas-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px;
    padding: 8px 10px 6px;
  }
  svg { display: block; width: 100%; height: auto; }
  .explain {
    font-size: 11.5px; color: var(--muted); padding: 6px 10px;
    background: var(--panel-alt); border-radius: 7px; border-left: 3px solid var(--accent);
  }
  .explain strong { color: var(--ink); }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  @keyframes recDash { to { stroke-dashoffset: -16; } }
  .rec-line { stroke-dasharray: 5 3; animation: recDash 0.65s linear infinite; }
</style>
</head>
<body>
<div class="wrap">
  <div class="controls">
    <div class="grp">
      <span class="lbl">spec.size</span>
      <button type="button" class="sz-btn" data-sz="small">small</button>
      <button type="button" class="sz-btn active" data-sz="medium">medium</button>
      <button type="button" class="sz-btn" data-sz="ha-prod">ha-prod</button>
    </div>
    <div class="grp">
      <span class="lbl">spec.tier</span>
      <button type="button" id="tier-std" class="active">standard</button>
      <button type="button" id="tier-pci">pci-strict (+KMS)</button>
    </div>
    <div class="grp">
      <span class="lbl">Day-2 Ops</span>
      <button type="button" id="btn-drift" class="drift-btn">Inject Console Drift (SG 0.0.0.0/0)</button>
    </div>
  </div>

  <div class="metrics">
    <div class="metric"><div class="k">Cognitive Compression</div><div class="v" id="m-loc">10 YAML → 245 CR lines</div></div>
    <div class="metric"><div class="k">Managed Resources</div><div class="v" id="m-cnt">5 AWS CRs reconciled</div></div>
    <div class="metric"><div class="k">CR Status Conditions</div><div class="v" id="m-cond">Synced=True · Ready=True</div></div>
    <div class="metric"><div class="k">Controller Loop</div><div class="v" id="m-loop">Watching AWS API (60s)</div></div>
  </div>

  <div class="canvas-card">
    <svg id="xp-svg" viewBox="0 0 880 274" role="img" aria-label="Crossplane Claim to Composition expansion and drift self-healing diagram"></svg>
  </div>

  <div class="explain" id="xp-explain"></div>
</div>

<script>
(function () {
  var state = { size: 'medium', pci: false, driftPhase: 0, timer: null };
  // driftPhase: 0 = healthy, 1 = console drift injected (0.0.0.0/0!), 2 = Observe+Diff detected, 3 = Patching AWS SG -> healed!

  var sizeSpec = {
    'small': { cls: 'db.t4g.micro', gb: 20, az: false, iops: 'gp3 (3000)', loc: 210 },
    'medium': { cls: 'db.r7g.large', gb: 100, az: false, iops: 'gp3 (6000)', loc: 245 },
    'ha-prod': { cls: 'db.r7g.xlarge', gb: 500, az: true, iops: 'io2 (20000)', loc: 315 }
  };

  var svg = document.getElementById('xp-svg');

  function el(tag, attrs, text) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function render() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var sp = sizeSpec[state.size];
    var dp = state.driftPhase;

    var defs = el('defs', {});
    var mkAcc = el('marker', { id: 'x-acc', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
    mkAcc.appendChild(el('path', { d: 'M 0 1 L 9 5 L 0 9 z', fill: 'var(--accent)' }));
    var mkGood = el('marker', { id: 'x-good', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
    mkGood.appendChild(el('path', { d: 'M 0 1 L 9 5 L 0 9 z', fill: 'var(--good)' }));
    var mkBad = el('marker', { id: 'x-bad', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
    mkBad.appendChild(el('path', { d: 'M 0 1 L 9 5 L 0 9 z', fill: 'var(--bad)' }));
    defs.appendChild(mkAcc); defs.appendChild(mkGood); defs.appendChild(mkBad);
    svg.appendChild(defs);

    // Column titles
    svg.appendChild(el('text', { x: 16, y: 18, fill: 'var(--muted)', 'font-size': '10.2', 'font-weight': '700' }, 'APP TEAM NAMESPACE (payments)'));
    svg.appendChild(el('text', { x: 274, y: 18, fill: 'var(--muted)', 'font-size': '10.2', 'font-weight': '700' }, 'PLATFORM CONTROL PLANE (XRD + Composition)'));
    svg.appendChild(el('text', { x: 562, y: 18, fill: 'var(--muted)', 'font-size': '10.2', 'font-weight': '700' }, 'MANAGED CLOUD CRs (provider-aws → AWS API)'));

    // 1. Developer Claim YAML Card
    svg.appendChild(el('rect', { x: 16, y: 28, width: 226, height: 158, rx: 7, fill: 'var(--panel-alt)', stroke: 'var(--accent)', 'stroke-width': '1.6' }));
    svg.appendChild(el('text', { x: 25, y: 44, fill: 'var(--accent)', 'font-size': '10', 'font-weight': '700' }, 'PostgreSQLClaim (10 lines)'));
    var yamlLines = [
      'apiVersion: db.platform.io/v1',
      'kind: PostgreSQLClaim',
      'metadata:',
      '  name: orders-db',
      '  namespace: payments',
      'spec:',
      '  size: ' + state.size,
      '  tier: ' + (state.pci ? 'pci-strict' : 'standard'),
      '  version: "16"'
    ];
    yamlLines.forEach(function (ln, idx) {
      var highlight = idx === 6 || idx === 7;
      svg.appendChild(el('text', {
        x: 25, y: 61 + idx * 13.5,
        fill: highlight ? 'var(--ink)' : 'var(--muted)',
        'font-weight': highlight ? '700' : '400',
        'font-size': '9.4', 'font-family': 'monospace'
      }, ln));
    });

    // Connection Secret written back to app namespace
    svg.appendChild(el('rect', { x: 16, y: 198, width: 226, height: 64, rx: 7, fill: 'var(--panel-alt)', stroke: 'var(--good)', 'stroke-width': '1.3' }));
    svg.appendChild(el('text', { x: 25, y: 214, fill: 'var(--good)', 'font-size': '9.8', 'font-weight': '700' }, 'Secret: orders-db-conn (Auto-Synced)'));
    svg.appendChild(el('text', { x: 25, y: 230, fill: 'var(--ink)', 'font-size': '9', 'font-family': 'monospace' }, 'endpoint: orders-db.xyz.rds.amazonaws.com'));
    svg.appendChild(el('text', { x: 25, y: 245, fill: 'var(--muted)', 'font-size': '9', 'font-family': 'monospace' },
      state.pci ? 'auth: IAM RDS Token + TLS verify-full' : 'port: 5432 · password rotated via Secret'));

    // 2. Center: XRD Schema Validation + Composition Function Pipeline
    svg.appendChild(el('rect', { x: 274, y: 28, width: 252, height: 68, rx: 7, fill: 'var(--panel-alt)', stroke: 'var(--border)', 'stroke-width': '1.2' }));
    svg.appendChild(el('text', { x: 284, y: 44, fill: 'var(--ink)', 'font-size': '10', 'font-weight': '700' }, '1. XRD OpenAPI v3 Schema Guard'));
    svg.appendChild(el('text', { x: 284, y: 60, fill: 'var(--muted)', 'font-size': '9.1', 'font-family': 'monospace' }, 'enum(size): small | medium | ha-prod'));
    svg.appendChild(el('text', { x: 284, y: 74, fill: 'var(--good)', 'font-size': '9.1', 'font-family': 'monospace' }, '✓ Blocks publiclyAccessible: true'));
    svg.appendChild(el('text', { x: 284, y: 88, fill: 'var(--good)', 'font-size': '9.1', 'font-family': 'monospace' }, '✓ Enforces encrypted storage & tags'));

    svg.appendChild(el('rect', { x: 274, y: 108, width: 252, height: 86, rx: 7, fill: 'var(--panel-alt)', stroke: 'var(--accent)', 'stroke-width': '1.4' }));
    svg.appendChild(el('text', { x: 284, y: 124, fill: 'var(--accent)', 'font-size': '10', 'font-weight': '700' }, '2. Composition Patch Pipeline'));
    svg.appendChild(el('text', { x: 284, y: 141, fill: 'var(--ink)', 'font-size': '9.1', 'font-family': 'monospace' }, 'size="' + state.size + '" → ' + sp.cls));
    svg.appendChild(el('text', { x: 284, y: 156, fill: 'var(--ink)', 'font-size': '9.1', 'font-family': 'monospace' }, 'storage → ' + sp.gb + 'Gi · ' + sp.iops));
    svg.appendChild(el('text', { x: 284, y: 171, fill: 'var(--muted)', 'font-size': '9.1', 'font-family': 'monospace' }, 'multiAZ → ' + String(sp.az) + ' · backups: 14d'));
    svg.appendChild(el('text', { x: 284, y: 186, fill: 'var(--muted)', 'font-size': '9.1', 'font-family': 'monospace' }, 'writeConnectionSecretToRef → payments'));

    // Reconciler Status Box in Center Bottom
    var recCol = dp === 1 ? 'var(--bad)' : (dp === 2 ? 'var(--warn)' : 'var(--good)');
    svg.appendChild(el('rect', { x: 274, y: 204, width: 252, height: 58, rx: 7, fill: 'var(--panel-alt)', stroke: recCol, 'stroke-width': '1.6' }));
    svg.appendChild(el('text', { x: 284, y: 220, fill: recCol, 'font-size': '9.8', 'font-weight': '700' },
      dp === 0 ? '3. Continuous Reconcile Loop (Active)' :
      dp === 1 ? '3. Console Tamper Injected in AWS!' :
      dp === 2 ? '3. Observe() != Desired → Diff Found!' :
               '3. Update() Applied → Drift Reverted!'));
    svg.appendChild(el('text', { x: 284, y: 237, fill: 'var(--ink)', 'font-size': '9', 'font-family': 'monospace' },
      dp === 0 ? 'Observe(AWS) == Desired(K8s etcd)' :
      dp === 1 ? 'AWS SG ingress changed to 0.0.0.0/0' :
      dp === 2 ? 'Controller revoking 0.0.0.0/0 rule...' :
               'Restored CIDR 10.24.0.0/16 in 14s'));
    svg.appendChild(el('text', { x: 284, y: 252, fill: 'var(--muted)', 'font-size': '8.8', 'font-family': 'monospace' },
      'Unlike Terraform: heals without git push'));

    // Arrows Claim -> Composition -> Secret
    svg.appendChild(el('line', { x1: 242, y1: 125, x2: 272, y2: 142, stroke: 'var(--accent)', 'stroke-width': '1.8', class: 'rec-line', 'marker-end': 'url(#x-acc)' }));
    svg.appendChild(el('path', { d: 'M 274 182 L 244 222', stroke: 'var(--good)', 'stroke-width': '1.5', fill: 'none', 'marker-end': 'url(#x-good)' }));

    // 3. Right Column: Managed Cloud Resources
    var resources = [
      { kind: 'rds.aws/DBInstance', detail: sp.cls + ' · ' + sp.gb + 'Gi' + (sp.az ? ' · Multi-AZ' : ' · Single-AZ'), status: 'Ready', bad: false },
      {
        kind: 'ec2.aws/SecurityGroupRule',
        detail: dp === 1 ? 'DRIFT: 5432/tcp ← 0.0.0.0/0 (PUBLIC!)' : (dp === 2 ? 'PATCHING: Revoking 0.0.0.0/0...' : '5432/tcp ← 10.24.0.0/16 (VPC Only)'),
        status: dp === 1 ? 'Drifted' : (dp === 2 ? 'Syncing' : 'Ready'),
        bad: dp === 1, warn: dp === 2
      },
      { kind: 'rds.aws/SubnetGroup', detail: 'subnets: [priv-1a, priv-1b, priv-1c]', status: 'Ready', bad: false },
      { kind: 'iam.aws/Role + Policy', detail: 'IRSA least-privilege pod access', status: 'Ready', bad: false }
    ];
    if (state.pci) {
      resources.push({ kind: 'kms.aws/Key (CMK Rotation)', detail: 'AES-256 customer key · autoRotate=true', status: 'Ready', bad: false });
    }
    if (sp.az) {
      resources.push({ kind: 'cloudwatch.aws/MetricAlarm', detail: 'CPU > 80% | ReplicaLag > 5s → PagerDuty', status: 'Ready', bad: false });
    }

    var cardH = resources.length === 6 ? 35 : (resources.length === 5 ? 42 : 52);
    var gapY = resources.length === 6 ? 4 : 6;

    resources.forEach(function (res, ri) {
      var ry = 28 + ri * (cardH + gapY);
      var rStroke = res.bad ? 'var(--bad)' : (res.warn ? 'var(--warn)' : 'var(--good)');
      var rFill = res.bad ? 'rgba(220,38,38,0.13)' : (res.warn ? 'rgba(217,119,6,0.13)' : 'var(--panel-alt)');

      svg.appendChild(el('path', {
        d: 'M 526 150 C 544 150, 544 ' + (ry + cardH / 2) + ', 560 ' + (ry + cardH / 2),
        stroke: res.bad ? 'var(--bad)' : 'var(--accent)',
        'stroke-width': res.bad || res.warn ? '2' : '1.3',
        fill: 'none',
        class: (res.bad || res.warn) ? 'rec-line' : '',
        'marker-end': res.bad ? 'url(#x-bad)' : 'url(#x-acc)'
      }));

      svg.appendChild(el('rect', { x: 562, y: ry, width: 302, height: cardH, rx: 6, fill: rFill, stroke: rStroke, 'stroke-width': res.bad || res.warn ? '1.9' : '1.2' }));
      svg.appendChild(el('text', { x: 570, y: ry + 14, fill: 'var(--ink)', 'font-size': '9.6', 'font-weight': '700', 'font-family': 'monospace' }, res.kind));
      svg.appendChild(el('text', { x: 812, y: ry + 14, fill: rStroke, 'font-size': '9', 'font-weight': '700', 'font-family': 'monospace' }, res.status));
      svg.appendChild(el('text', { x: 570, y: ry + Math.min(cardH - 5, 29), fill: res.bad ? 'var(--bad)' : 'var(--muted)', 'font-size': '8.9', 'font-family': 'monospace' }, res.detail));
    });

    // Update metrics
    var totalLines = sp.loc + (state.pci ? 48 : 0);
    document.getElementById('m-loc').textContent = '10 YAML → ' + totalLines + ' CR lines';
    document.getElementById('m-cnt').textContent = resources.length + ' AWS CRs reconciled';
    var condEl = document.getElementById('m-cond');
    var loopEl = document.getElementById('m-loop');
    var expEl = document.getElementById('xp-explain');

    if (dp === 1) {
      condEl.textContent = 'Synced=False · Drift!';
      condEl.style.color = 'var(--bad)';
      loopEl.textContent = 'AWS SG Tampered!';
      expEl.innerHTML = '<strong>Out-of-Band Console Drift Detected:</strong> Someone manually edited the AWS Security Group in the console to allow <span class="mono">0.0.0.0/0</span>. Watch the Crossplane <span class="mono">provider-aws</span> controller detect the mismatch on its next <span class="mono">Observe()</span> poll and overwrite the unauthorized change.';
    } else if (dp === 2) {
      condEl.textContent = 'Synced=Reconciling...';
      condEl.style.color = 'var(--warn)';
      loopEl.textContent = 'Calling RevokeIngress()';
      expEl.innerHTML = '<strong>Active Reconciliation (<span class="mono">Diff → Act</span>):</strong> Crossplane compares the Kubernetes <span class="mono">SecurityGroupRule</span> spec (<span class="mono">10.24.0.0/16</span>) against live AWS state (<span class="mono">0.0.0.0/0</span>) and issues <span class="mono">ModifySecurityGroupRules</span> automatically.';
    } else if (dp === 3) {
      condEl.textContent = 'Synced=True · Self-Healed!';
      condEl.style.color = 'var(--good)';
      loopEl.textContent = 'Converged in 14s';
      expEl.innerHTML = '<strong>Drift Eliminated Automatically:</strong> Unlike one-shot <span class="mono">terraform apply</span> (where console changes silently persist until the next CI run), Crossplane\'s Kubernetes control loop continuously enforces desired state and keeps <span class="mono">orders-db-conn</span> credentials synced.';
    } else {
      condEl.textContent = 'Synced=True · Ready=True';
      condEl.style.color = 'var(--ink)';
      loopEl.textContent = 'Watching AWS API (60s)';
      expEl.innerHTML = '<strong>Golden-Path Infrastructure Abstraction:</strong> App engineers commit <strong>10 lines</strong> of <span class="mono">PostgreSQLClaim</span> YAML (<span class="mono">size: ' + state.size + ', tier: ' + (state.pci ? 'pci-strict' : 'standard') + '</span>). The platform team\'s <span class="mono">Composition</span> expands it into <strong>' + resources.length + ' governed AWS resources</strong> (' + totalLines + ' lines) with VPC isolation and connection secret injection.';
    }
  }

  document.querySelectorAll('.sz-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.sz-btn').forEach(function (b) { b.classList.remove('active'); });
      this.classList.add('active');
      state.size = this.getAttribute('data-sz');
      render();
    });
  });

  document.getElementById('tier-std').addEventListener('click', function () {
    state.pci = false;
    this.classList.add('active'); document.getElementById('tier-pci').classList.remove('active');
    render();
  });
  document.getElementById('tier-pci').addEventListener('click', function () {
    state.pci = true;
    this.classList.add('active'); document.getElementById('tier-std').classList.remove('active');
    render();
  });

  document.getElementById('btn-drift').addEventListener('click', function () {
    var btn = this;
    if (state.timer) clearTimeout(state.timer);
    state.driftPhase = 1;
    btn.classList.add('active');
    btn.textContent = 'Reconciling Drift...';
    render();

    state.timer = setTimeout(function () {
      state.driftPhase = 2;
      render();
      state.timer = setTimeout(function () {
        state.driftPhase = 3;
        btn.classList.remove('active');
        btn.textContent = 'Inject Console Drift (SG 0.0.0.0/0)';
        render();
      }, 1300);
    }, 1300);
  });

  render();
})();
</script>
</body>
</html>
```

### Crossplane vs Terraform

| Aspect | Crossplane | Terraform |
|--------|-----------|-----------|
| **Execution** | Continuous reconciliation | One-shot apply |
| **State** | Kubernetes API (CRDs) | State file |
| **Drift Detection** | Automatic, continuous | Only on plan/apply |
| **Language** | YAML (K8s manifests) | HCL |
| **GitOps** | Native (K8s objects in Git) | Requires wrapper |
| **RBAC** | Kubernetes native | External |
| **Best For** | K8s-native platforms | Established DevOps workflows |

---

## 3. GitOps (ArgoCD & Flux)

### GitOps Principles

1. **Declarative**: Desired state described declaratively
2. **Versioned**: Desired state stored in Git
3. **Automated**: Changes automatically applied
4. **Reconciled**: Continuous monitoring and correction

### ArgoCD Architecture

```mermaid
flowchart TD
    subgraph Argo["ARGOCD ARCHITECTURE"]
        Git["Git Repo<br/>(desired state)"] --> RepoSrv["Repo Server<br/>(fetch + render manifests)"]
        RepoSrv --> AppCtrl["Application Controller<br/>(compare desired vs actual, sync)"]
        AppCtrl --> K8s["Kubernetes Cluster<br/>(actual state)"]
        UI["API / UI<br/>(Dashboard + CLI)"] --> AppCtrl
    end
```

### Crossplane + ArgoCD Pattern

```mermaid
flowchart LR
    Git["Git Repo<br/>(YAML files)"] -->|"sync"| Argo["ArgoCD"]
    Argo -->|"apply"| XP["Crossplane"]
    XP -->|"provision"| Cloud["Cloud<br/>(AWS RDS)"]
```

### Flux

Alternative GitOps controller, lighter-weight than ArgoCD. Tight integration with
Helm, Kustomize, and Crossplane. Good for teams wanting minimal operator overhead.

---

## 4. Kubernetes Operators

### Controller Pattern

```mermaid
flowchart LR
    subgraph Loop["RECONCILIATION LOOP"]
        S1["1. Watch:<br/>Observe resource changes"] --> S2["2. Diff:<br/>Compare desired vs actual"]
        S2 --> S3["3. Act:<br/>Make changes to converge"]
        S3 --> S4["4. Update:<br/>Report status"]
        S4 -->|"5. Repeat"| S1
    end
```

Operators extend Kubernetes with **Custom Resource Definitions (CRDs)** and controllers
that encode operational knowledge. Examples: PostgreSQL Operator, Redis Operator, Prometheus Operator.

### When to Build Custom Operators

- Complex Day-2 operations (backup, scaling, upgrades)
- Domain-specific automation
- Self-service provisioning with custom business logic
- When Crossplane Compositions aren't flexible enough

---

## 5. Terraform as Platform Building Blocks

### Module Strategy

```
modules/
├── networking/          # VPC, subnets, security groups
│   └── main.tf
├── database/            # RDS with standard config
│   └── main.tf
├── service/             # ECS/K8s service template
│   └── main.tf
└── monitoring/          # CloudWatch/Datadog setup
    └── main.tf

teams/
├── team-alpha/          # Uses modules with team-specific vars
│   └── main.tf
└── team-beta/
    └── main.tf
```

### Terraform Workspaces

Separate state per environment:

```bash
terraform workspace new staging
terraform workspace new production
terraform apply -var-file=staging.tfvars
```

---

## 6. Pulumi

Infrastructure as **real code** (TypeScript, Python, Go, C#, Java).

```typescript
import * as aws from "@pulumi/aws";

// Create RDS instance with full programming language
const db = new aws.rds.Instance("my-db", {
    engine: "postgres",
    engineVersion: "15",
    instanceClass: "db.t3.medium",
    allocatedStorage: 20,
    dbName: "myapp",
    masterUsername: "admin",
    masterPassword: secret.apply(s => s.value),
    skipFinalSnapshot: true,
    tags: {
        Environment: pulumi.getStack(),
        Team: "platform",
    },
});

export const endpoint = db.endpoint;
```

**When to choose Pulumi**: Strong engineering team, need loops/conditionals/testing, existing language expertise, complex dynamic infrastructure.

---

## 7. IaC Tools Comparison

| Aspect | Terraform | Crossplane | Pulumi |
|--------|-----------|-----------|--------|
| **Language** | HCL | YAML (K8s) | TypeScript/Python/Go |
| **Execution** | One-shot CLI | Continuous reconciliation | One-shot CLI |
| **State** | State file | Kubernetes API | State backend |
| **Drift** | On plan/apply | Automatic | On plan/apply |
| **RBAC** | External | Kubernetes native | External |
| **Testing** | Terratest | K8s testing tools | Native unit tests |
| **GitOps** | Requires wrapper | Native | Requires wrapper |
| **Learning Curve** | Moderate | Steep (needs K8s) | Moderate |
| **Ecosystem** | Largest (5000+ providers) | Growing | Large |
| **Best For** | General IaC | K8s-native platforms | Complex dynamic infra |
| **Adoption** | 71% | Growing | Growing |

---

## 8. Internal Developer Portal Tools

| Tool | Type | Setup | Pricing | Customization | Best For |
|------|------|-------|---------|---------------|----------|
| **Backstage** | Open-source | Months, 3-15 FTEs | Free + eng cost | Maximum | Large orgs, unique needs |
| **Port** | SaaS | Weeks | Free-$30/user/mo | High (no-code) | Quick ROI, flexibility |
| **Cortex** | SaaS | ~6 months | ~$65/user/mo | Moderate | Standards enforcement |
| **OpsLevel** | SaaS | 30-45 days | ~$39/user/mo | Limited | Fast service governance |
| **Humanitec** | Orchestrator | Varies | Contact sales | Backend API | Pair with portal UI |

### Decision Framework

- **Build** (Backstage): Maximum control, unique requirements, dedicated platform team
- **Buy** (Port/Cortex/OpsLevel): Faster time-to-value, less engineering investment
- **Hybrid** (Managed Backstage -- Roadie): Open-source benefits without maintenance burden

---

## 9. Common Interview Questions

**Q: What is Crossplane and how does it differ from Terraform?**
Crossplane manages infrastructure as Kubernetes CRDs with continuous reconciliation. Terraform uses HCL with one-shot apply. Crossplane: automatic drift correction, native K8s RBAC, GitOps-friendly. Terraform: larger ecosystem, simpler for non-K8s teams.

**Q: Explain the GitOps pattern.**
Desired state stored in Git. A controller (ArgoCD/Flux) continuously watches the repo, compares desired vs actual state in the cluster, and automatically reconciles differences. Benefits: audit trail, rollback via git revert, declarative, automated.

**Q: How would you design self-service database provisioning?**
Platform team creates a Crossplane Composition for databases. Developers submit a simple Claim (10 lines of YAML). ArgoCD syncs the Claim from Git to the cluster. Crossplane provisions RDS with all security, networking, and monitoring pre-configured. Developer gets a connection string back.

**Q: Compare Backstage with commercial portal tools.**
Backstage: open-source, maximum customization, CNCF-backed, but needs 3-15 FTEs to maintain. Port: SaaS, no-code, quick setup, flexible. Cortex: focused on standards/scorecards. OpsLevel: fastest time-to-value for service governance. Choice depends on team size, budget, and customization needs.

---

## 10. Quick Reference

### IaC Tool Selection

| Situation | Recommended Tool |
|-----------|-----------------|
| General IaC, established team | Terraform |
| Kubernetes-native platform | Crossplane |
| Complex dynamic infrastructure | Pulumi |
| Existing K8s + GitOps | Crossplane + ArgoCD |
| Multi-cloud, wide provider needs | Terraform |
