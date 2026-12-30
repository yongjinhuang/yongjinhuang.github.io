# Virtual Private Cloud (VPC) and Networking

A VPC is your **isolated, private network** inside AWS. Think of it as your own data center's network, except it lives in the cloud and you define it entirely in software. Every resource you launch -- EC2 instances, RDS databases, Lambda functions in a VPC -- lives inside a VPC. You control the IP address ranges, subnets, route tables, gateways, and firewall rules. If you do not create a VPC explicitly, AWS gives you a default VPC in each region, but production workloads should always use a custom VPC with deliberate network design.

---

## 1. VPC Fundamentals

### 1.1 CIDR Blocks

When you create a VPC, you assign it a **CIDR block** (Classless Inter-Domain Routing) -- the range of private IP addresses available to your resources.

| CIDR Block    | IP Range                | Hosts   |
| ------------- | ----------------------- | ------- |
| `10.0.0.0/16` | 10.0.0.0 - 10.0.255.255 | ~65,536 |
| `10.0.0.0/20` | 10.0.0.0 - 10.0.15.255  | ~4,096  |
| `10.0.0.0/24` | 10.0.0.0 - 10.0.0.255   | ~256    |

**Rules of thumb:**

- Use `/16` for production VPCs (gives you room to grow)
- Use private IP ranges: `10.0.0.0/8`, `172.16.0.0/12`, or `192.168.0.0/16`
- Plan CIDR blocks carefully -- you cannot change them after creation (you can only add secondary CIDRs)
- Avoid overlapping CIDRs between VPCs if you ever plan to peer them

```bash
# Create a VPC
aws ec2 create-vpc --cidr-block 10.0.0.0/16 --tag-specifications \
  'ResourceType=vpc,Tags=[{Key=Name,Value=prod-vpc}]'
```

### 1.2 AWS Reserves 5 IPs Per Subnet

In every subnet, AWS reserves 5 IP addresses:

| Address       | Purpose                                |
| ------------- | -------------------------------------- |
| `.0`          | Network address                        |
| `.1`          | VPC router                             |
| `.2`          | DNS server                             |
| `.3`          | Reserved for future use                |
| `.255` (last) | Broadcast (not supported but reserved) |

A `/24` subnet gives you 256 IPs minus 5 = **251 usable IPs**.

---

## 2. Subnets

A subnet is a **segment of a VPC's CIDR** that lives in a **single Availability Zone**. You place resources in subnets to control their network exposure and redundancy.

### 2.1 Public vs Private Subnets

| Aspect                  | Public Subnet                                   | Private Subnet                                           |
| ----------------------- | ----------------------------------------------- | -------------------------------------------------------- |
| Route to internet       | Route table has `0.0.0.0/0 -> Internet Gateway` | No direct internet route (or routes through NAT Gateway) |
| Public IPs              | Instances can have public/Elastic IPs           | Instances have only private IPs                          |
| Use case                | Load balancers, bastion hosts, NAT Gateways     | Application servers, databases, internal services        |
| Reachable from internet | Yes (if security groups allow)                  | No                                                       |

### 2.2 Subnet Design Pattern

A common production layout across 3 AZs:

```
VPC: 10.0.0.0/16

AZ-a                    AZ-b                    AZ-c
------------------      ------------------      ------------------
Public  10.0.1.0/24     Public  10.0.2.0/24     Public  10.0.3.0/24
Private 10.0.11.0/24    Private 10.0.12.0/24    Private 10.0.13.0/24
Isolated 10.0.21.0/24   Isolated 10.0.22.0/24   Isolated 10.0.23.0/24
```

- **Public**: ALB, NAT Gateways, bastion hosts
- **Private**: Application servers, ECS tasks (can reach internet via NAT)
- **Isolated**: Databases, ElastiCache (no internet access at all)

```bash
# Create a subnet
aws ec2 create-subnet \
  --vpc-id vpc-0abc123 \
  --cidr-block 10.0.1.0/24 \
  --availability-zone us-east-1a \
  --tag-specifications 'ResourceType=subnet,Tags=[{Key=Name,Value=public-1a}]'

# Enable auto-assign public IPs for public subnets
aws ec2 modify-subnet-attribute \
  --subnet-id subnet-0abc123 \
  --map-public-ip-on-launch
```

---

## 3. Gateways

### 3.1 Internet Gateway (IGW)

An IGW connects your VPC to the internet. It is horizontally scaled, redundant, and highly available -- you never need more than one per VPC.

```bash
# Create and attach an Internet Gateway
aws ec2 create-internet-gateway --tag-specifications \
  'ResourceType=internet-gateway,Tags=[{Key=Name,Value=prod-igw}]'

aws ec2 attach-internet-gateway \
  --internet-gateway-id igw-0abc123 \
  --vpc-id vpc-0abc123
```

An IGW alone does nothing. You must also add a route in the subnet's route table pointing `0.0.0.0/0` to the IGW.

### 3.2 NAT Gateway

A NAT Gateway lets resources in **private subnets** make outbound requests to the internet (e.g., download packages, call external APIs) without being reachable from the internet.

```bash
# Allocate an Elastic IP for the NAT Gateway
aws ec2 allocate-address --domain vpc

# Create NAT Gateway in a PUBLIC subnet
aws ec2 create-nat-gateway \
  --subnet-id subnet-0abc123-public \
  --allocation-id eipalloc-0abc123
```

**Important details:**

- NAT Gateways live in **public** subnets (they need internet access themselves)
- Deploy one NAT Gateway per AZ for high availability
- They are not cheap: ~$0.045/hr + $0.045/GB processed
- For cost savings in dev/test, consider a NAT instance (t3.nano) instead

### 3.3 Egress-Only Internet Gateway

For IPv6 only. Allows outbound IPv6 traffic from private subnets while preventing inbound connections. The IPv6 equivalent of a NAT Gateway.

---

## 4. Route Tables

A route table contains **rules (routes)** that determine where network traffic is directed.

### 4.1 Main vs Custom Route Tables

| Type               | Scope                               | Notes                                                            |
| ------------------ | ----------------------------------- | ---------------------------------------------------------------- |
| Main route table   | Created automatically with VPC      | Default for all subnets that do not have an explicit association |
| Custom route table | You create and associate explicitly | Best practice: always use custom route tables                    |

### 4.2 Example Route Tables

**Public subnet route table:**

| Destination   | Target     | Purpose                            |
| ------------- | ---------- | ---------------------------------- |
| `10.0.0.0/16` | local      | Traffic within the VPC             |
| `0.0.0.0/0`   | igw-abc123 | All other traffic goes to internet |

**Private subnet route table:**

| Destination   | Target     | Purpose                           |
| ------------- | ---------- | --------------------------------- |
| `10.0.0.0/16` | local      | Traffic within the VPC            |
| `0.0.0.0/0`   | nat-abc123 | Outbound internet via NAT Gateway |

**Isolated subnet route table:**

| Destination   | Target | Purpose                     |
| ------------- | ------ | --------------------------- |
| `10.0.0.0/16` | local  | Traffic within the VPC only |

```bash
# Create a route table
aws ec2 create-route-table --vpc-id vpc-0abc123

# Add a route to the internet via IGW
aws ec2 create-route \
  --route-table-id rtb-0abc123 \
  --destination-cidr-block 0.0.0.0/0 \
  --gateway-id igw-0abc123

# Associate route table with a subnet
aws ec2 associate-route-table \
  --route-table-id rtb-0abc123 \
  --subnet-id subnet-0abc123
```

---

## 5. Security Groups vs NACLs

These are your two layers of network firewall. They work at different levels and have different behaviors.

### 5.1 Security Groups

Security groups are **stateful** firewalls attached at the **instance level** (ENI).

| Aspect           | Detail                                                                               |
| ---------------- | ------------------------------------------------------------------------------------ |
| Level            | Instance (network interface)                                                         |
| Statefulness     | **Stateful** -- if you allow inbound, the response is automatically allowed outbound |
| Default behavior | All inbound DENIED, all outbound ALLOWED                                             |
| Rules            | Allow rules only (no deny rules)                                                     |
| Evaluation       | All rules evaluated together                                                         |
| Referencing      | Can reference other security groups by ID                                            |

```bash
# Create a security group
aws ec2 create-security-group \
  --group-name web-sg \
  --description "Allow HTTP and HTTPS" \
  --vpc-id vpc-0abc123

# Allow inbound HTTP
aws ec2 authorize-security-group-ingress \
  --group-id sg-0abc123 \
  --protocol tcp \
  --port 80 \
  --cidr 0.0.0.0/0

# Allow inbound from another security group
aws ec2 authorize-security-group-ingress \
  --group-id sg-db-0abc123 \
  --protocol tcp \
  --port 5432 \
  --source-group sg-app-0abc123

# List security group rules
aws ec2 describe-security-groups --group-ids sg-0abc123
```

### 5.2 Network ACLs (NACLs)

NACLs are **stateless** firewalls attached at the **subnet level**.

| Aspect           | Detail                                                               |
| ---------------- | -------------------------------------------------------------------- |
| Level            | Subnet                                                               |
| Statefulness     | **Stateless** -- you must explicitly allow both inbound AND outbound |
| Default behavior | Allow all inbound and outbound                                       |
| Rules            | Both allow AND deny rules                                            |
| Evaluation       | Rules evaluated in **order** (lowest number first), first match wins |
| Use case         | Broad subnet-level blocking (e.g., block a known malicious IP range) |

**Most teams rely on security groups and leave NACLs at their defaults.** NACLs are useful as a second line of defense or for compliance requirements.

### 5.3 Comparison Table

| Feature         | Security Group | NACL                         |
| --------------- | -------------- | ---------------------------- |
| Scope           | Instance       | Subnet                       |
| Stateful        | Yes            | No                           |
| Allow/Deny      | Allow only     | Both                         |
| Rule evaluation | All rules      | Ordered by number            |
| Applied to      | ENI            | All traffic in/out of subnet |

```html preview title="VPC Multi-AZ Packet Flow, Route Table & Stateful SG vs Stateless NACL Explorer"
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
    font-size: 12.5px; line-height: 1.4;
  }
  .wrap { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
  .controls {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .seg { display: inline-flex; flex-wrap: wrap; background: var(--panel-alt); border: 1px solid var(--border); border-radius: 6px; padding: 2px; gap: 2px; }
  .seg-btn {
    border: 0; background: transparent; color: var(--muted); font: inherit;
    font-weight: 600; font-size: 11.5px; padding: 4px 9px; border-radius: 4px; cursor: pointer;
  }
  .seg-btn.active { background: var(--accent); color: #ffffff; }
  .right-ctrls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .fault-btn {
    border: 1px solid var(--border); background: var(--panel-alt); color: var(--ink);
    font: inherit; font-weight: 700; font-size: 11.5px; padding: 5px 10px; border-radius: 6px;
    cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
  }
  .fault-btn.fault-on {
    background: color-mix(in srgb, var(--bad) 15%, var(--panel));
    border-color: var(--bad); color: var(--bad);
  }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--good); display: inline-block; }
  .fault-on .dot { background: var(--bad); }
  .diagram-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 10px 6px;
  }
  svg { display: block; width: 100%; height: auto; }
  .syn-anim { stroke-dasharray: 7 5; animation: pktFwd 0.9s linear infinite; }
  .ack-anim { stroke-dasharray: 6 5; animation: pktFwd 0.9s linear infinite; }
  @keyframes pktFwd { to { stroke-dashoffset: -24; } }
  .telemetry {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
    gap: 8px;
  }
  .t-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 10px; display: flex; flex-direction: column; gap: 4px;
    font-variant-numeric: tabular-nums;
  }
  .t-head {
    display: flex; justify-content: space-between; align-items: center;
    font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted);
  }
  .mono, code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
  .rt-row {
    display: flex; justify-content: space-between; padding: 2px 5px; border-radius: 4px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--muted);
  }
  .rt-row.match {
    background: color-mix(in srgb, var(--accent) 14%, transparent);
    color: var(--ink); font-weight: 700; border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  }
  .status-chip {
    font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 99px;
  }
  .status-chip.ok { background: color-mix(in srgb, var(--good) 16%, transparent); color: var(--good); }
  .status-chip.drop { background: color-mix(in srgb, var(--bad) 16%, transparent); color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="controls">
    <div class="seg" role="tablist" aria-label="VPC Traffic Scenario">
      <button type="button" class="seg-btn active" id="sc-tier" onclick="setScenario('tier')">1. Client -> ALB -> App -> RDS</button>
      <button type="button" class="seg-btn" id="sc-nat" onclick="setScenario('nat')">2. Private -> NAT -> Internet</button>
      <button type="button" class="seg-btn" id="sc-s3" onclick="setScenario('s3')">3. Private -> S3 Gateway Endpoint</button>
    </div>
    <div class="right-ctrls">
      <div class="seg" aria-label="Packet Direction">
        <button type="button" class="seg-btn active" id="ph-both" onclick="setPhase('both')">SYN + ACK</button>
        <button type="button" class="seg-btn" id="ph-syn" onclick="setPhase('syn')">SYN Only</button>
        <button type="button" class="seg-btn" id="ph-ack" onclick="setPhase('ack')">Return ACK</button>
      </div>
      <button type="button" class="fault-btn" id="faultBtn" onclick="toggleFault()">
        <span class="dot"></span>
        <span id="faultLbl">NACL Ephemeral 1024-65535: ALLOW</span>
      </button>
    </div>
  </div>

  <div class="diagram-card">
    <svg id="vpcSvg" viewBox="0 0 900 250" role="img" aria-label="VPC Multi-Subnet Packet Flow, Route Table LPM, Security Group conntrack, and NACL Firewall Diagram"></svg>
  </div>

  <div class="telemetry">
    <div class="t-card" id="pktCard"></div>
    <div class="t-card" id="routeCard"></div>
    <div class="t-card" id="fwCard"></div>
  </div>
</div>

<script>
(function() {
  var state = {
    scenario: 'tier', // 'tier' | 'nat' | 's3'
    phase: 'both',    // 'both' | 'syn' | 'ack'
    blockEphemeral: false
  };

  window.setScenario = function(s) {
    state.scenario = s;
    ['tier', 'nat', 's3'].forEach(function(k) {
      document.getElementById('sc-' + k).classList.toggle('active', k === s);
    });
    render();
  };

  window.setPhase = function(p) {
    state.phase = p;
    ['both', 'syn', 'ack'].forEach(function(k) {
      document.getElementById('ph-' + k).classList.toggle('active', k === p);
    });
    render();
  };

  window.toggleFault = function() {
    state.blockEphemeral = !state.blockEphemeral;
    var btn = document.getElementById('faultBtn');
    btn.classList.toggle('fault-on', state.blockEphemeral);
    document.getElementById('faultLbl').textContent = state.blockEphemeral
      ? 'FAULT: NACL Ephemeral 1024-65535 DENIED'
      : 'NACL Ephemeral 1024-65535: ALLOW';
    render();
  };

  function renderSvg() {
    var svg = document.getElementById('vpcSvg');
    var showSyn = state.phase === 'both' || state.phase === 'syn';
    var showAck = state.phase === 'both' || state.phase === 'ack';
    var fault = state.blockEphemeral;
    var sc = state.scenario;
    var o = '';

    o += '<defs>' +
      '<marker id="mSyn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--accent)"/></marker>' +
      '<marker id="mAck" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--good)"/></marker>' +
      '<marker id="mDrop" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--bad)"/></marker>' +
      '</defs>';

    // Left Outside VPC Column: Internet (top) + AWS S3 Backbone (bottom)
    o += '<rect x="10" y="16" width="128" height="106" rx="7" fill="var(--panel-alt)" stroke="' + (sc !== 's3' ? 'var(--accent)' : 'var(--border)') + '" stroke-width="1.3"/>';
    o += '<text x="74" y="34" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">PUBLIC INTERNET</text>';
    o += '<text x="74" y="49" text-anchor="middle" font-size="9.2" font-family="monospace" fill="var(--muted)">' + (sc === 'tier' ? 'Client 203.0.113.42' : 'API 198.51.100.80:443') + '</text>';
    o += '<rect x="26" y="72" width="96" height="38" rx="5" fill="var(--panel)" stroke="var(--border)" stroke-width="1.2"/>';
    o += '<text x="74" y="89" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink)">IGW (igw-0a1b)</text>';
    o += '<text x="74" y="102" text-anchor="middle" font-size="8.5" fill="var(--muted)">1:1 EIP / Public IPv4</text>';

    o += '<rect x="10" y="136" width="128" height="102" rx="7" fill="var(--panel-alt)" stroke="' + (sc === 's3' ? 'var(--accent)' : 'var(--border)') + '" stroke-width="1.3"/>';
    o += '<text x="74" y="154" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">AWS BACKBONE</text>';
    o += '<text x="74" y="169" text-anchor="middle" font-size="9.2" font-family="monospace" fill="var(--muted)">s3.us-east-1 (pl-63a5)</text>';
    o += '<rect x="20" y="184" width="108" height="42" rx="5" fill="var(--panel)" stroke="' + (sc === 's3' ? 'var(--good)' : 'var(--border)') + '" stroke-width="1.3"/>';
    o += '<text x="74" y="201" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink)">Gateway Endpoint</text>';
    o += '<text x="74" y="215" text-anchor="middle" font-size="8.5" font-family="monospace" fill="var(--good)">vpce-09f2 ($0/GB)</text>';

    // VPC Frame on right (x=156..890)
    o += '<rect x="156" y="10" width="734" height="232" rx="9" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5"/>';
    o += '<text x="170" y="27" font-size="10.5" font-weight="800" fill="var(--ink)">VPC 10.0.0.0/16 (us-east-1a)</text>';
    o += '<text x="878" y="27" text-anchor="end" font-size="9.5" fill="var(--muted)">Legend: Solid/Blue = Forward SYN  |  Green = Return ACK  |  Red = Stateless NACL Drop</text>';

    // 3 Subnets inside VPC
    var subnets = [
      { x: 170, w: 226, title: 'Public Subnet 10.0.1.0/24', nacl: 'nacl-pub', rtb: '0.0.0.0/0 -> igw-0a1b' },
      { x: 414, w: 226, title: 'Private Subnet 10.0.11.0/24', nacl: 'nacl-priv', rtb: sc === 's3' ? 'pl-63a5 -> vpce-09f2' : '0.0.0.0/0 -> nat-0c9d' },
      { x: 658, w: 218, title: 'Isolated Subnet 10.0.21.0/24', nacl: 'nacl-iso', rtb: '10.0.0.0/16 -> local only' }
    ];

    for (var i = 0; i < subnets.length; i++) {
      var s = subnets[i];
      var naclHitFault = fault && ((sc === 'tier' && i === 0) || ((sc === 'nat' || sc === 's3') && i === 1));
      o += '<rect x="' + s.x + '" y="36" width="' + s.w + '" height="196" rx="7" fill="var(--panel)" stroke="' +
        (naclHitFault && showAck ? 'var(--bad)' : 'var(--border)') + '" stroke-dasharray="5 3" stroke-width="1.5"/>';
      o += '<text x="' + (s.x + 10) + '" y="52" font-size="10" font-weight="700" fill="var(--ink)">' + s.title + '</text>';
      o += '<rect x="' + (s.x + 10) + '" y="58" width="' + (s.w - 20) + '" height="18" rx="3" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="0.8"/>';
      o += '<text x="' + (s.x + 16) + '" y="70" font-size="8.8" font-family="monospace" fill="var(--muted)">' + s.nacl + ' (Stateless) | ' + s.rtb + '</text>';
    }

    // Workload ENI Nodes inside Subnets
    // Public: ALB (y=86..142) + NAT GW (y=156..218)
    o += '<rect x="186" y="86" width="194" height="56" rx="6" fill="var(--panel-alt)" stroke="' + (sc === 'tier' ? 'var(--accent)' : 'var(--border)') + '" stroke-width="1.5"/>';
    o += '<text x="283" y="103" text-anchor="middle" font-size="10" font-weight="700" fill="var(--ink)">ALB (10.0.1.15 :443)</text>';
    o += '<text x="283" y="117" text-anchor="middle" font-size="8.8" font-family="monospace" fill="var(--good)">sg-alb: In 443 0.0.0.0/0 [conntrack]</text>';
    o += '<text x="283" y="131" text-anchor="middle" font-size="8.5" fill="var(--muted)">Terminates TLS, proxies to :8080</text>';

    o += '<rect x="186" y="156" width="194" height="62" rx="6" fill="var(--panel-alt)" stroke="' + (sc === 'nat' ? 'var(--accent)' : 'var(--border)') + '" stroke-width="1.5"/>';
    o += '<text x="283" y="174" text-anchor="middle" font-size="10" font-weight="700" fill="var(--ink)">NAT Gateway (nat-0c9d)</text>';
    o += '<text x="283" y="189" text-anchor="middle" font-size="8.8" font-family="monospace" fill="var(--muted)">Priv 10.0.1.9 / EIP 54.210.18.9</text>';
    o += '<text x="283" y="204" text-anchor="middle" font-size="8.5" fill="var(--warn)">Managed SNAT ($0.045/hr + $0.045/GB)</text>';

    // Private: App Server ENI (y=108..184)
    o += '<rect x="430" y="108" width="194" height="76" rx="6" fill="var(--panel-alt)" stroke="var(--accent)" stroke-width="1.7"/>';
    o += '<text x="527" y="127" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">App ECS Task (10.0.11.24)</text>';
    o += '<text x="527" y="143" text-anchor="middle" font-size="8.8" font-family="monospace" fill="var(--good)">sg-app: In 8080 from sg-alb</text>';
    o += '<text x="527" y="157" text-anchor="middle" font-size="8.8" font-family="monospace" fill="var(--good)">sg-app: Out 443 / 5432 [conntrack]</text>';
    o += '<text x="527" y="172" text-anchor="middle" font-size="8.5" fill="var(--muted)">Ephemeral client ports: 49820 / 51200</text>';

    // Isolated: RDS Primary ENI (y=108..184)
    o += '<rect x="674" y="108" width="186" height="76" rx="6" fill="var(--panel-alt)" stroke="' + (sc === 'tier' ? 'var(--accent)' : 'var(--border)') + '" stroke-width="1.5"/>';
    o += '<text x="767" y="127" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">RDS Postgres (10.0.21.50)</text>';
    o += '<text x="767" y="143" text-anchor="middle" font-size="8.8" font-family="monospace" fill="var(--good)">sg-db: In 5432 from sg-app</text>';
    o += '<text x="767" y="157" text-anchor="middle" font-size="8.8" fill="var(--muted)">Zero IGW / Zero NAT routes</text>';
    o += '<text x="767" y="172" text-anchor="middle" font-size="8.5" fill="var(--muted)">SG chaining by Group ID</text>';

    // Draw Animated Packet Paths per Scenario
    if (sc === 'tier') {
      if (showSyn) {
        // Client/IGW -> ALB -> App -> RDS
        o += '<path d="M 122 86 L 186 104" fill="none" stroke="var(--accent)" stroke-width="2.3" class="syn-anim" marker-end="url(#mSyn)"/>';
        o += '<path d="M 380 112 L 430 134" fill="none" stroke="var(--accent)" stroke-width="2.3" class="syn-anim" marker-end="url(#mSyn)"/>';
        o += '<path d="M 624 136 L 674 136" fill="none" stroke="var(--accent)" stroke-width="2.3" class="syn-anim" marker-end="url(#mSyn)"/>';
      }
      if (showAck) {
        if (!fault) {
          o += '<path d="M 674 156 L 624 156" fill="none" stroke="var(--good)" stroke-width="2.2" class="ack-anim" marker-end="url(#mAck)"/>';
          o += '<path d="M 430 154 L 380 128" fill="none" stroke="var(--good)" stroke-width="2.2" class="ack-anim" marker-end="url(#mAck)"/>';
          o += '<path d="M 186 122 L 122 100" fill="none" stroke="var(--good)" stroke-width="2.2" class="ack-anim" marker-end="url(#mAck)"/>';
        } else {
          // Blocked at Isolated NACL Outbound / Private NACL Inbound / Public NACL Outbound on ephemeral port!
          o += '<path d="M 674 156 L 658 156" fill="none" stroke="var(--bad)" stroke-width="2.4" marker-end="url(#mDrop)"/>';
          o += '<path d="M 186 122 L 170 122" fill="none" stroke="var(--bad)" stroke-width="2.4" marker-end="url(#mDrop)"/>';
          o += '<circle cx="170" cy="122" r="7" fill="var(--bad)"/><text x="170" y="125.5" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">X</text>';
          o += '<rect x="174" y="137" width="190" height="16" rx="3" fill="var(--bad)"/><text x="269" y="148" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fff">NACL Outbound DROPPED :54312</text>';
        }
      }
    } else if (sc === 'nat') {
      if (showSyn) {
        // App -> NAT GW -> IGW
        o += '<path d="M 430 164 L 380 180" fill="none" stroke="var(--accent)" stroke-width="2.3" class="syn-anim" marker-end="url(#mSyn)"/>';
        o += '<path d="M 186 180 L 122 104" fill="none" stroke="var(--accent)" stroke-width="2.3" class="syn-anim" marker-end="url(#mSyn)"/>';
      }
      if (showAck) {
        if (!fault) {
          o += '<path d="M 122 92 L 186 196" fill="none" stroke="var(--good)" stroke-width="2.2" class="ack-anim" marker-end="url(#mAck)"/>';
          o += '<path d="M 380 198 L 430 176" fill="none" stroke="var(--good)" stroke-width="2.2" class="ack-anim" marker-end="url(#mAck)"/>';
        } else {
          // Return from Internet -> IGW -> hits Public/Private Inbound NACL on ephemeral port :61004 / :49820 and DROPS!
          o += '<path d="M 122 92 L 186 196" fill="none" stroke="var(--good)" stroke-width="2" class="ack-anim"/>';
          o += '<path d="M 380 198 L 414 184" fill="none" stroke="var(--bad)" stroke-width="2.5" marker-end="url(#mDrop)"/>';
          o += '<circle cx="414" cy="184" r="7" fill="var(--bad)"/><text x="414" y="187.5" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">X</text>';
          o += '<rect x="422" y="192" width="206" height="17" rx="3" fill="var(--bad)"/><text x="525" y="203.5" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fff">nacl-priv In DROPPED dst :49820</text>';
        }
      }
    } else if (sc === 's3') {
      if (showSyn) {
        // App (Private) -> S3 Gateway Endpoint directly (skipping Public Subnet / NAT GW)
        o += '<path d="M 480 184 C 460 228, 220 228, 128 206" fill="none" stroke="var(--accent)" stroke-width="2.4" class="syn-anim" marker-end="url(#mSyn)"/>';
      }
      if (showAck) {
        if (!fault) {
          o += '<path d="M 128 194 C 230 214, 440 214, 510 184" fill="none" stroke="var(--good)" stroke-width="2.3" class="ack-anim" marker-end="url(#mAck)"/>';
        } else {
          o += '<path d="M 128 194 C 230 214, 360 214, 414 202" fill="none" stroke="var(--bad)" stroke-width="2.5" marker-end="url(#mDrop)"/>';
          o += '<circle cx="414" cy="202" r="7" fill="var(--bad)"/><text x="414" y="205.5" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">X</text>';
          o += '<rect x="424" y="192" width="204" height="17" rx="3" fill="var(--bad)"/><text x="526" y="203.5" text-anchor="middle" font-size="8.8" font-weight="700" fill="#fff">nacl-priv In DROPPED dst :51200</text>';
        }
      }
    }

    svg.innerHTML = o;
  }

  function renderTelemetry() {
    var sc = state.scenario;
    var fault = state.blockEphemeral;
    var pkt = document.getElementById('pktCard');
    var rt = document.getElementById('routeCard');
    var fw = document.getElementById('fwCard');

    if (sc === 'tier') {
      pkt.innerHTML = '<div class="t-head"><span>Packet 5-Tuple Headers</span><span class="status-chip ' + (fault ? 'drop' : 'ok') + '">' + (fault ? 'TCP TIMEOUT' : '200 OK') + '</span></div>' +
        '<div class="mono">SYN: 203.0.113.42:54312 -> 10.0.1.15:443</div>' +
        '<div class="mono">App->DB: 10.0.11.24:44110 -> 10.0.21.50:5432</div>' +
        '<div class="mono" style="color:' + (fault ? 'var(--bad)' : 'var(--good)') + '">ACK: 10.0.1.15:443 -> 203.0.113.42:54312</div>';

      rt.innerHTML = '<div class="t-head"><span>Public &amp; Private Route LPM</span><span>VPC Local</span></div>' +
        '<div class="rt-row match"><span>10.0.0.0/16</span><span>-> local (ALB/App/RDS)</span></div>' +
        '<div class="rt-row match"><span>0.0.0.0/0 (pub)</span><span>-> igw-0a1b (Client ACK)</span></div>' +
        '<div class="rt-row"><span>0.0.0.0/0 (iso)</span><span>(none -- air-gapped)</span></div>';

      fw.innerHTML = '<div class="t-head"><span>SG conntrack vs Subnet NACL</span><span class="status-chip ' + (fault ? 'drop' : 'ok') + '">' + (fault ? 'NACL DROP' : 'STATEFUL HIT') + '</span></div>' +
        '<div><strong>SG:</strong> <code>sg-db</code> trusts <code>sg-app</code>; return <code>:5432 -&gt; :44110</code> auto-allowed via ENI <code>conntrack</code>.</div>' +
        '<div style="color:' + (fault ? 'var(--bad)' : 'var(--muted)') + '">' +
        (fault ? '<strong>NACL Fault:</strong> Stateless outbound rule denied ephemeral port <code>:54312</code> even though SG allowed it.'
               : '<strong>NACL:</strong> Inbound <code>:443</code> + Outbound ephemeral <code>1024-65535</code> both explicitly allowed.') + '</div>';
    } else if (sc === 'nat') {
      pkt.innerHTML = '<div class="t-head"><span>SNAT Packet Rewrite</span><span class="status-chip ' + (fault ? 'drop' : 'ok') + '">' + (fault ? 'ACK DROPPED' : 'SNAT + DNAT') + '</span></div>' +
        '<div class="mono">Priv SYN: 10.0.11.24:49820 -&gt; 198.51.100.80:443</div>' +
        '<div class="mono">SNAT Out: 54.210.18.9:61004 -&gt; 198.51.100.80:443</div>' +
        '<div class="mono" style="color:' + (fault ? 'var(--bad)' : 'var(--good)') + '">DNAT Ret: 198.51.100.80:443 -&gt; 10.0.11.24:49820</div>';

      rt.innerHTML = '<div class="t-head"><span>Private Subnet Route LPM</span><span style="color:var(--warn)">$0.045/GB</span></div>' +
        '<div class="rt-row"><span>10.0.0.0/16</span><span>-&gt; local</span></div>' +
        '<div class="rt-row match"><span>0.0.0.0/0</span><span>-&gt; nat-0c9d (LPM match)</span></div>' +
        '<div class="rt-row"><span>Public RT 0.0.0.0/0</span><span>-&gt; igw-0a1b</span></div>';

      fw.innerHTML = '<div class="t-head"><span>SG conntrack vs Subnet NACL</span><span class="status-chip ' + (fault ? 'drop' : 'ok') + '">' + (fault ? 'NACL DROP' : 'ESTABLISHED') + '</span></div>' +
        '<div><strong>SG:</strong> <code>sg-app</code> outbound <code>:443</code> creates stateful return entry for <code>:49820</code> without inbound SG rule.</div>' +
        '<div style="color:' + (fault ? 'var(--bad)' : 'var(--muted)') + '">' +
        (fault ? '<strong>NACL Fault:</strong> <code>nacl-priv</code> sees return <code>SYN-ACK</code> to <code>:49820</code> as a brand-new inbound packet and drops it!'
               : '<strong>NACL:</strong> <code>nacl-priv</code> inbound rule <code>#100 ALLOW 1024-65535</code> passes return <code>SYN-ACK</code>.') + '</div>';
    } else {
      pkt.innerHTML = '<div class="t-head"><span>AWS Backbone 5-Tuple</span><span class="status-chip ' + (fault ? 'drop' : 'ok') + '">' + (fault ? 'ACK DROPPED' : 'PRIVATE AWS') + '</span></div>' +
        '<div class="mono">SYN: 10.0.11.24:51200 -&gt; 52.217.104.8:443</div>' +
        '<div class="mono">Hop: vpce-09f2 (no SNAT, no public IP needed)</div>' +
        '<div class="mono" style="color:' + (fault ? 'var(--bad)' : 'var(--good)') + '">ACK: 52.217.104.8:443 -&gt; 10.0.11.24:51200</div>';

      rt.innerHTML = '<div class="t-head"><span>Private Subnet Route LPM</span><span style="color:var(--good)">$0.00/GB</span></div>' +
        '<div class="rt-row"><span>10.0.0.0/16</span><span>-&gt; local</span></div>' +
        '<div class="rt-row match"><span>pl-63a5400a (S3 /21)</span><span>-&gt; vpce-09f2 (wins LPM!)</span></div>' +
        '<div class="rt-row"><span>0.0.0.0/0</span><span>-&gt; nat-0c9d (bypassed)</span></div>';

      fw.innerHTML = '<div class="t-head"><span>SG conntrack vs Subnet NACL</span><span class="status-chip ' + (fault ? 'drop' : 'ok') + '">' + (fault ? 'NACL DROP' : 'BYPASS NAT') + '</span></div>' +
        '<div><strong>Route LPM:</strong> Prefix list <code>pl-63a5400a</code> is more specific than <code>0.0.0.0/0</code>, eliminating NAT GW charges.</div>' +
        '<div style="color:' + (fault ? 'var(--bad)' : 'var(--muted)') + '">' +
        (fault ? '<strong>NACL Fault:</strong> Even private Gateway Endpoint responses enter the subnet on ephemeral port <code>:51200</code> and get dropped!'
               : '<strong>NACL:</strong> Inbound ephemeral <code>1024-65535</code> from S3 prefix range allowed cleanly.') + '</div>';
    }
  }

  function render() {
    renderSvg();
    renderTelemetry();
  }

  render();
})();
</script>
</body>
</html>
```

---

## 6. VPC Peering and Transit Gateway

### 6.1 VPC Peering

A VPC peering connection is a **1:1 network link** between two VPCs. Traffic stays on the AWS backbone (never hits the public internet).

```bash
# Request peering
aws ec2 create-vpc-peering-connection \
  --vpc-id vpc-requester \
  --peer-vpc-id vpc-accepter \
  --peer-owner-id 111122223333

# Accept peering (run from the accepter account/VPC)
aws ec2 accept-vpc-peering-connection \
  --vpc-peering-connection-id pcx-0abc123
```

**Limitations:**

- Not transitive: if A peers with B and B peers with C, A cannot talk to C through B
- CIDR blocks must not overlap
- You must update route tables on both sides

### 6.2 Transit Gateway

Transit Gateway is a **hub-and-spoke** network hub. Connect many VPCs and on-premises networks through a single gateway.

| Feature            | VPC Peering               | Transit Gateway                |
| ------------------ | ------------------------- | ------------------------------ |
| Topology           | Point-to-point            | Hub-and-spoke                  |
| Transitive routing | No                        | Yes                            |
| Scale              | Dozens of connections     | Thousands of VPCs              |
| Cost               | Free (data transfer only) | Hourly + per-GB                |
| Complexity         | Simple                    | More complex but more scalable |

Use VPC peering for simple 2-3 VPC setups. Use Transit Gateway when you have many VPCs, multiple accounts, or hybrid connectivity.

---

## 7. VPC Endpoints

VPC endpoints let your resources access AWS services **without traversing the internet**. Traffic stays within the AWS network.

### 7.1 Gateway Endpoints

Available only for **S3 and DynamoDB**. Free. Implemented as a route table entry.

```bash
# Create a gateway endpoint for S3
aws ec2 create-vpc-endpoint \
  --vpc-id vpc-0abc123 \
  --service-name com.amazonaws.us-east-1.s3 \
  --route-table-ids rtb-0abc123
```

### 7.2 Interface Endpoints (PrivateLink)

Available for most other AWS services (SQS, KMS, Secrets Manager, ECR, etc.). Creates an ENI in your subnet with a private IP.

```bash
# Create an interface endpoint for Secrets Manager
aws ec2 create-vpc-endpoint \
  --vpc-id vpc-0abc123 \
  --service-name com.amazonaws.us-east-1.secretsmanager \
  --vpc-endpoint-type Interface \
  --subnet-ids subnet-0abc123 \
  --security-group-ids sg-0abc123
```

**Cost:** ~$0.01/hr per AZ + $0.01/GB processed. For high-traffic services (like S3), use the free gateway endpoint instead.

### 7.3 When to Use Endpoints

- Private subnets with no NAT Gateway
- Compliance requirements (traffic must not leave AWS network)
- Reducing NAT Gateway data processing costs (S3 traffic through a gateway endpoint is free)
- High-security environments

---

## 8. DNS Resolution

Two VPC settings control DNS behavior:

| Setting              | Default | Purpose                                                         |
| -------------------- | ------- | --------------------------------------------------------------- |
| `enableDnsSupport`   | true    | VPC provides a DNS server at `169.254.169.253` (the +2 address) |
| `enableDnsHostnames` | false   | Instances with public IPs get public DNS hostnames              |

**Both must be true** for VPC endpoints with private DNS to work, and for Route 53 private hosted zones.

```bash
# Enable DNS hostnames
aws ec2 modify-vpc-attribute \
  --vpc-id vpc-0abc123 \
  --enable-dns-hostnames '{"Value": true}'
```

---

## 9. Three-Tier Network Design Pattern

This is the most common production network architecture:

```html preview title="Three-Tier Network Design Pattern"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Three-Tier Network Design Pattern</title>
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
      --motion-total: 2800ms;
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Backend Cloud</p>
    <h1>Three-Tier Network Design Pattern</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-vpc-0-0-title 02-vpc-0-0-desc">
        <title id="02-vpc-0-0-title">Three-Tier Network Design Pattern</title>
        <desc id="02-vpc-0-0-desc">Steps diagram for 9. Three-Tier Network Design Pattern illustrating relationships across Internet, Internet Gateway (IGW), Public Subnets (ALB, NAT Gateway, Bastion), Private Subnets (EC2, ECS/EKS, VPC Lambda) and 1 rela</desc>
        <defs>
          <pattern id="02-vpc-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-vpc-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-vpc-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-vpc-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-vpc-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-vpc-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Internet">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Internet</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Internet Gateway (IGW)">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Internet Gateway (IGW)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Public Subnets">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Public Subnets</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ALB, NAT Gateway, Bastion)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Private Subnets">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Private Subnets</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(EC2, ECS/EKS, VPC Lambda)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Isolated Data Subnets">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Isolated Data Subnets</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(RDS, ElastiCache, OpenSearch)</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

| Tier        | Subnet Type | Internet Access           | Contains                  |
| ----------- | ----------- | ------------------------- | ------------------------- |
| Web/Edge    | Public      | Full (inbound + outbound) | ALB, NAT Gateway, bastion |
| Application | Private     | Outbound only (via NAT)   | App servers, containers   |
| Data        | Isolated    | None                      | Databases, caches         |

### Security Group Chaining

```
Internet -> ALB (sg-alb: allow 80/443 from 0.0.0.0/0)
         -> App (sg-app: allow 8080 from sg-alb)
         -> DB  (sg-db:  allow 5432 from sg-app)
```

Each layer only accepts traffic from the layer above it. The database security group references the application security group, not an IP range.

---

## 10. Essential CLI Commands

```bash
# VPC operations
aws ec2 create-vpc --cidr-block 10.0.0.0/16
aws ec2 describe-vpcs --filters "Name=tag:Name,Values=prod-vpc"
aws ec2 delete-vpc --vpc-id vpc-0abc123

# Subnet operations
aws ec2 create-subnet --vpc-id vpc-0abc123 --cidr-block 10.0.1.0/24 --availability-zone us-east-1a
aws ec2 describe-subnets --filters "Name=vpc-id,Values=vpc-0abc123" \
  --query 'Subnets[].{ID:SubnetId,CIDR:CidrBlock,AZ:AvailabilityZone}'

# Security group operations
aws ec2 describe-security-groups --filters "Name=vpc-id,Values=vpc-0abc123"
aws ec2 describe-security-group-rules --filter "Name=group-id,Values=sg-0abc123"

# Route table operations
aws ec2 describe-route-tables --filters "Name=vpc-id,Values=vpc-0abc123"

# VPC Flow Logs (for debugging network issues)
aws ec2 create-flow-logs \
  --resource-type VPC \
  --resource-ids vpc-0abc123 \
  --traffic-type ALL \
  --log-destination-type cloud-watch-logs \
  --log-group-name vpc-flow-logs \
  --deliver-logs-permission-arn arn:aws:iam::123456789012:role/flow-logs-role
```

---

## 11. Common Gotchas

### 11.1 CIDR Overlap

If VPC A uses `10.0.0.0/16` and VPC B uses `10.0.0.0/16`, you **cannot peer them**. Plan your CIDR allocations before creating VPCs. Use a CIDR allocation spreadsheet or IPAM.

### 11.2 NAT Gateway Costs

NAT Gateways charge per hour AND per GB. A busy application downloading packages, calling external APIs, or transferring data can rack up hundreds of dollars. Mitigations:

- Use VPC endpoints for AWS service traffic (S3, DynamoDB, ECR)
- Cache package repositories inside your VPC
- Consolidate NAT Gateways in dev/staging (accept the AZ failure risk)

### 11.3 Ephemeral Ports in NACLs

Because NACLs are **stateless**, you must allow return traffic on ephemeral ports (1024-65535). Forgetting this is the number one NACL debugging headache.

```
# Inbound NACL rule: allow HTTP
Rule 100: Allow TCP 80 from 0.0.0.0/0

# Outbound NACL rule: allow response traffic
Rule 100: Allow TCP 1024-65535 to 0.0.0.0/0   <-- REQUIRED for stateless
```

### 11.4 Default Security Group Pitfall

The default security group in a VPC allows **all inbound traffic from itself** and **all outbound traffic**. If you accidentally attach the default SG, instances can talk to each other freely. Always create and use custom security groups.

### 11.5 One IGW Per VPC

You cannot attach more than one Internet Gateway to a VPC. You also cannot share an IGW across VPCs. This is a hard AWS limit.

### 11.6 Subnet Size Is Permanent

Once created, you cannot resize a subnet's CIDR. Plan ahead. If you need more IPs, create a new subnet with a larger CIDR and migrate.

### 11.7 Cross-AZ Data Transfer

Traffic between AZs within the same region costs $0.01/GB each way. For chatty microservices, this adds up. Place services that communicate frequently in the same AZ when possible, but do not sacrifice availability for cost.
