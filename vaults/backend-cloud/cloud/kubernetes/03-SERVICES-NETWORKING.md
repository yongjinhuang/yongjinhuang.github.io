# Kubernetes Services and Networking — Deep-Dive

Networking is where Kubernetes goes from "orchestrator" to "platform." The networking model is deceptively simple on the surface — every pod gets an IP, every service gets a virtual IP — but underneath lies a sophisticated stack of CNI plugins, iptables rules, DNS resolution, and proxy layers. Mastering this is essential for debugging production issues.

---

## Mental Model

Kubernetes networking solves **four distinct problems**:

```
1. Container-to-Container  │  Solved by: Pod network namespace (localhost)
                           │
2. Pod-to-Pod              │  Solved by: CNI plugin (flat network, no NAT)
                           │
3. Pod-to-Service          │  Solved by: kube-proxy (iptables/IPVS/eBPF)
                           │
4. External-to-Service     │  Solved by: NodePort / LoadBalancer / Ingress
```

**The fundamental rule:** Every Pod gets its own IP address. Pods can communicate with each other directly using these IPs, without NAT, regardless of which node they are on. This "flat network" model is enforced by the CNI plugin.

---

## 1. The Kubernetes Network Model

### 1.1 Requirements (every CNI must satisfy these)

1. Every pod gets a unique IP address
2. Pods on the same node can communicate without NAT
3. Pods on different nodes can communicate without NAT
4. Agents on a node (kubelet, kube-proxy) can communicate with all pods on that node

### 1.2 How It Works Under the Hood

```
Node 1 (10.0.1.5)                    Node 2 (10.0.2.8)
┌──────────────────────┐              ┌──────────────────────┐
│                      │              │                      │
│  Pod A (10.244.1.2)  │              │  Pod C (10.244.2.5)  │
│    │ veth pair        │              │    │ veth pair        │
│    └──┬──────────────│              │    └──┬──────────────│
│       │              │              │       │              │
│  cbr0 / cni0 bridge  │              │  cbr0 / cni0 bridge  │
│  (10.244.1.0/24)     │              │  (10.244.2.0/24)     │
│       │              │              │       │              │
│  Pod B (10.244.1.3)  │              │  Pod D (10.244.2.6)  │
│    │ veth pair        │              │    │ veth pair        │
│    └──┘              │              │    └──┘              │
│                      │              │                      │
│  eth0               │              │  eth0               │
└──────────┬───────────┘              └──────────┬───────────┘
           │                                      │
           └──────── Overlay or BGP ──────────────┘
           (VXLAN, IPIP, native routing)
```

Each node gets a **pod CIDR** (e.g., 10.244.1.0/24). The CNI plugin:

1. Creates a virtual ethernet (veth) pair for each pod
2. One end goes in the pod's network namespace, the other in the host
3. Connects the host end to a bridge or directly routes it
4. Sets up routes between nodes (overlay tunnel or BGP)

---

## 2. CNI Plugins

CNI (Container Network Interface) is a standard that defines how container runtimes set up networking. The kubelet calls the CNI plugin when a pod is created or deleted.

### 2.1 Plugin Comparison

| Feature                    | Calico                            | Cilium                       | Flannel                   | WeaveNet        |
| -------------------------- | --------------------------------- | ---------------------------- | ------------------------- | --------------- |
| **Data plane**             | iptables or eBPF                  | eBPF                         | VXLAN overlay             | VXLAN overlay   |
| **Routing**                | BGP (native) or IPIP/VXLAN tunnel | Direct routing or VXLAN      | VXLAN only                | Encrypted VXLAN |
| **Network Policy**         | Yes (full)                        | Yes (full + extended)        | No                        | Yes (partial)   |
| **Encryption**             | WireGuard                         | WireGuard or IPsec           | No                        | IPsec (sleeve)  |
| **kube-proxy replacement** | Partial (eBPF mode)               | Yes (full eBPF)              | No                        | No              |
| **Observability**          | Flow logs                         | Hubble (deep L3-L7)          | Minimal                   | Minimal         |
| **Performance**            | High (BGP)                        | Highest (eBPF)               | Moderate                  | Moderate        |
| **Complexity**             | Medium                            | Medium-High                  | Low                       | Low             |
| **Best for**               | Production, multi-cloud           | Production, security-focused | Dev/test, simple clusters | Small clusters  |

### 2.2 Calico Deep-Dive

Calico uses **BGP (Border Gateway Protocol)** to distribute routes for pod IPs across nodes. Each node runs a BGP agent (BIRD) that advertises its pod CIDR to peers.

```
Node 1                           Node 2
┌─────────────────┐             ┌─────────────────┐
│ Pod CIDR:        │    BGP     │ Pod CIDR:        │
│ 10.244.1.0/24   │<──peering──>│ 10.244.2.0/24   │
│                  │             │                  │
│ Route table:     │             │ Route table:     │
│ 10.244.2.0/24    │             │ 10.244.1.0/24    │
│   via 10.0.2.8  │             │   via 10.0.1.5  │
└─────────────────┘             └─────────────────┘
```

**IPIP mode:** When nodes are not on the same L2 network (different subnets, cloud VPCs), Calico encapsulates pod traffic in IP-in-IP tunnels. This adds a small overhead but works across L3 boundaries.

**VXLAN mode:** Alternative to IPIP for environments that block IP protocol 4 (some cloud providers).

### 2.3 Cilium Deep-Dive

Cilium uses **eBPF** (extended Berkeley Packet Filter) programs attached directly to the Linux kernel. This bypasses iptables entirely, providing better performance and observability.

```
Traditional (iptables):
  Packet → netfilter → iptables rules (O(n)) → routing → delivery

Cilium (eBPF):
  Packet → eBPF program (O(1)) → direct delivery
  (no iptables, no conntrack overhead for service routing)
```

**Hubble:** Cilium's observability layer that provides deep visibility into network flows (L3/L4/L7), DNS queries, HTTP requests, and Kafka messages — all without sidecar proxies.

```bash
# Cilium observability with Hubble
hubble observe --namespace production --protocol http
# Shows: source pod → destination pod, HTTP method, path, status code, latency
```

### 2.4 Flannel Deep-Dive

Flannel is the simplest CNI. It creates a **VXLAN overlay** network:

```
Pod A (10.244.1.2) sends packet to Pod B (10.244.2.3)
      │
      v
flannel.1 (VXLAN interface) on Node 1:
  - Encapsulates original packet in UDP (port 8472)
  - Outer source: Node 1 IP
  - Outer destination: Node 2 IP
      │
      v
Physical network carries UDP packet to Node 2
      │
      v
flannel.1 on Node 2:
  - Decapsulates, delivers original packet to Pod B
```

Flannel does NOT support Network Policies. If you need them, pair Flannel with Calico (canal) or switch to Calico/Cilium.

---

## 3. Service Types

A Service provides a **stable network endpoint** for a set of pods. Pods are ephemeral (they come and go), but Services persist.

### 3.1 ClusterIP (default)

Creates a virtual IP (VIP) accessible only within the cluster.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  type: ClusterIP
  selector:
    app: web # Matches pods with label app=web
  ports:
    - port: 80 # Service port (what clients connect to)
      targetPort: 8080 # Pod port (where traffic is forwarded)
      protocol: TCP
```

**How it works internally:**

```
Client pod (10.244.1.5) → web service (10.96.45.12:80)
      │
      v
kube-proxy iptables/IPVS rule:
  DNAT 10.96.45.12:80 → one of:
    - 10.244.1.10:8080 (pod 1)
    - 10.244.2.15:8080 (pod 2)
    - 10.244.3.20:8080 (pod 3)
```

The ClusterIP is virtual — it does not correspond to any network interface. It exists only as iptables/IPVS rules on every node.

### 3.2 NodePort

Extends ClusterIP by exposing the service on a static port (30000-32767) on every node.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: web-nodeport
spec:
  type: NodePort
  selector:
    app: web
  ports:
    - port: 80
      targetPort: 8080
      nodePort: 30080 # Optional: auto-assigned if omitted
```

**Traffic flow:**

```
External client → NodeIP:30080 → kube-proxy → Pod:8080
                  (any node, even nodes without the pod)
```

**Drawback:** External clients need to know node IPs. Not suitable for production without an external load balancer.

### 3.3 LoadBalancer

Extends NodePort by provisioning a cloud load balancer (AWS NLB/ALB, GCP LB, Azure LB).

```yaml
apiVersion: v1
kind: Service
metadata:
  name: web-lb
  annotations:
    service.beta.kubernetes.io/aws-load-balancer-type: 'nlb'
    service.beta.kubernetes.io/aws-load-balancer-scheme: 'internet-facing'
spec:
  type: LoadBalancer
  selector:
    app: web
  ports:
    - port: 80
      targetPort: 8080
```

**Traffic flow:**

```
Internet → Cloud LB (public IP) → NodePort → kube-proxy → Pod
```

**externalTrafficPolicy:**

| Policy              | Behavior                                        | Pros                              | Cons                                              |
| ------------------- | ----------------------------------------------- | --------------------------------- | ------------------------------------------------- |
| `Cluster` (default) | Traffic may be forwarded to pods on any node    | Even distribution                 | Extra hop, source IP lost                         |
| `Local`             | Traffic only sent to pods on the receiving node | Preserves source IP, no extra hop | Uneven distribution if pods are not spread evenly |

### 3.4 ExternalName

Creates a CNAME record, redirecting to an external DNS name. No proxying, no ClusterIP.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: external-db
spec:
  type: ExternalName
  externalName: mydb.example.com
```

`external-db.default.svc.cluster.local` resolves to `mydb.example.com`. Useful for referencing external services with a Kubernetes-native name.

### 3.5 Headless Service (ClusterIP: None)

A headless service has **no ClusterIP**. DNS returns the individual pod IPs instead.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: postgres-headless
spec:
  clusterIP: None # Headless
  selector:
    app: postgres
  ports:
    - port: 5432
```

```bash
# DNS lookup for a headless service returns pod IPs
nslookup postgres-headless.default.svc.cluster.local
# Returns:
# 10.244.1.10
# 10.244.2.15
# 10.244.3.20

# With a StatefulSet, individual pods are addressable:
# postgres-0.postgres-headless.default.svc.cluster.local → 10.244.1.10
# postgres-1.postgres-headless.default.svc.cluster.local → 10.244.2.15
```

**Used for:** StatefulSets (database replicas need to discover each other), client-side load balancing, service mesh endpoints.

### 3.6 Interactive Packet Walkthrough: Service VIPs, SNAT/DNAT & Dataplanes

Step through each L3/L4 packet hop across traffic flows and compare how `kube-proxy` (`iptables` vs `IPVS`) and `Cilium eBPF` rewrite source/destination `IP:port` tuples and preserve (or mask) client source IPs.

```html preview title="Kubernetes Packet Walkthrough: Pod CNI, Service VIPs & kube-proxy vs Cilium eBPF"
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
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    font-size: 13px; line-height: 1.45;
  }
  .wrap { padding: 12px 14px; display: flex; flex-direction: column; gap: 9px; }
  .controls {
    display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between;
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 8px 10px;
  }
  .seg-group { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
  .seg-label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-right: 3px; }
  button {
    font: inherit; font-size: 11.5px; font-weight: 600;
    padding: 4px 8px; border-radius: 6px; cursor: pointer;
    border: 1px solid var(--border); background: var(--panel-alt); color: var(--ink);
  }
  button:hover { border-color: var(--accent); }
  button.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .grid {
    display: grid; gap: 10px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
  }
  @media (min-width: 740px) {
    .grid { grid-template-columns: minmax(0, 1.48fr) minmax(0, 1fr); }
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px;
  }
  .pkt-box {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; font-variant-numeric: tabular-nums;
  }
  .pkt-row { display: flex; justify-content: space-between; gap: 8px; padding: 2px 0; border-bottom: 1px dashed var(--border); }
  .pkt-row:last-child { border-bottom: 0; }
  .pkt-key { color: var(--muted); }
  .pkt-val { font-weight: 700; text-align: right; }
  .stepper { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
  .hop-note {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 10px; font-size: 11.5px; flex: 1;
  }
  .tag {
    display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 10.5px; font-weight: 700;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .tag-good { background: rgba(5,150,105,0.15); color: var(--good); }
  .tag-warn { background: rgba(217,119,6,0.16); color: var(--warn); }
  .tag-bad { background: rgba(220,38,38,0.15); color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="controls">
    <div class="seg-group" role="group" aria-label="Traffic flow">
      <span class="seg-label">Flow:</span>
      <button type="button" data-flow="clusterip" class="active">Pod &rarr; ClusterIP</button>
      <button type="button" data-flow="np-cluster">LB/NodePort (Cluster)</button>
      <button type="button" data-flow="np-local">LB/NodePort (Local)</button>
      <button type="button" data-flow="headless">Headless DNS</button>
    </div>
    <div class="seg-group" role="group" aria-label="Dataplane mode">
      <span class="seg-label">Dataplane:</span>
      <button type="button" data-dp="iptables" class="active">iptables</button>
      <button type="button" data-dp="ipvs">IPVS</button>
      <button type="button" data-dp="ebpf">Cilium eBPF</button>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <svg id="k8s-svg" viewBox="0 0 540 265" width="100%" height="auto" role="img" aria-label="Kubernetes packet traversal across nodes and namespaces"></svg>
      <div class="stepper">
        <span class="seg-label">Hop:</span>
        <button type="button" id="prev-hop">&larr; Prev</button>
        <div id="hop-pills" style="display:flex;gap:4px;flex-wrap:wrap"></div>
        <button type="button" id="next-hop">Next &rarr;</button>
      </div>
    </div>

    <div class="card">
      <div class="pkt-box" id="pkt-inspector"></div>
      <div class="hop-note" id="hop-desc"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var state = { flow: 'clusterip', dp: 'iptables', hop: 1 };

  function getScenario(flow, dp) {
    var dpComplexity = dp === 'iptables' ? 'O(N) chain rules (~50k @ 10k svcs)' : 'O(1) kernel hash lookup';
    if (flow === 'headless') {
      return {
        srcPreserved: true,
        hops: [
          { label: '1. CoreDNS A-Query', activeNode: 'podA', src: '10.244.1.5:53112', dst: '10.96.0.10:53 (CoreDNS)', nat: 'None (clusterIP: None)', note: 'Pod A queries <code class="tag">postgres-headless.default.svc</code>. CoreDNS returns raw Pod IPs <code class="tag">[10.244.1.10, 10.244.2.15]</code> instead of a virtual IP.' },
          { label: '2. Pod A Direct SYN', activeNode: 'node1', src: '10.244.1.5:48200', dst: '10.244.2.15:5432', nat: 'Bypassed (No VIP DNAT)', note: 'Client selects <code class="tag">10.244.2.15</code> directly. Neither kube-proxy nor eBPF service LB rewrites the destination.' },
          { label: '3. Cross-Node CNI', activeNode: 'wire', src: '10.244.1.5:48200', dst: '10.244.2.15:5432', nat: 'Flat CNI (BGP / VXLAN)', note: 'Node 1 routes packet to Node 2 (<code class="tag">10.0.2.8</code>) via BGP native route or VXLAN UDP:8472 tunnel without NAT.' },
          { label: '4. Pod C veth0 Delivery', activeNode: 'podC', src: '10.244.1.5:48200', dst: '10.244.2.15:5432', nat: 'Exact Pod Source IP', note: 'Pod C receives original Pod A IP <code class="tag">10.244.1.5</code>. Used by StatefulSets and gRPC client-side LB.' }
        ],
        complexity: 'Direct CNI (No VIP table)'
      };
    }

    if (flow === 'clusterip') {
      var h2Nat = dp === 'iptables'
        ? 'DNAT via KUBE-SVC (-m statistic 0.50) + conntrack'
        : dp === 'ipvs'
        ? 'DNAT via IPVS virtual server hash (rr) + conntrack'
        : 'Socket-level BPF connect4() rewrites sockaddr_in!';
      var h1Dst = dp === 'ebpf' ? '10.96.45.12:80 -> 10.244.2.15:8080 (at connect!)' : '10.96.45.12:80 (ClusterIP VIP)';
      return {
        srcPreserved: true,
        complexity: dpComplexity,
        hops: [
          { label: '1. Pod A Socket', activeNode: 'podA', src: '10.244.1.5:49210', dst: h1Dst, nat: dp === 'ebpf' ? 'cgroup/connect4 hook' : 'veth0 -> cni0 bridge', note: dp === 'ebpf' ? 'Cilium intercepts <code class="tag">connect()</code> at the socket layer and rewrites VIP <code class="tag">10.96.45.12:80</code> to <code class="tag">10.244.2.15:8080</code> before any sk_buff hits netfilter!' : 'Pod A sends TCP SYN to virtual ClusterIP <code class="tag">10.96.45.12:80</code> via its <code class="tag">eth0@veth</code> pair.' },
          { label: '2. Node 1 Dataplane', activeNode: 'node1', src: '10.244.1.5:49210', dst: '10.244.2.15:8080 (DNAT)', nat: h2Nat, note: dp === 'iptables' ? 'Netfilter walks <code class="tag">KUBE-SERVICES &rarr; KUBE-SVC-X &rarr; KUBE-SEP-Y</code> (O(N)), DNATs dst to <code class="tag">10.244.2.15:8080</code>, and records tuple in <code class="tag">nf_conntrack</code>.' : dp === 'ipvs' ? 'Kernel IPVS matches VIP <code class="tag">10.96.45.12:80</code> in O(1) hash table, selects <code class="tag">10.244.2.15:8080</code> via round-robin.' : 'Packet already carries Pod C IP <code class="tag">10.244.2.15:8080</code>; bypasses iptables chains completely.' },
          { label: '3. CNI Cross-Node', activeNode: 'wire', src: '10.244.1.5:49210', dst: '10.244.2.15:8080', nat: 'No SNAT (Pod CIDR routable)', note: 'Node 1 forwards packet to Node 2 (<code class="tag">10.0.2.8</code>). Source IP remains Pod A (<code class="tag">10.244.1.5</code>).' },
          { label: '4. Pod C Delivery', activeNode: 'podC', src: '10.244.1.5:49210', dst: '10.244.2.15:8080', nat: 'Reverse DNAT on reply', note: 'Pod C sees real Pod A IP. Reply returns to Node 1 where conntrack/BPF rewrites src back to <code class="tag">10.96.45.12:80</code>.' }
        ]
      };
    }

    if (flow === 'np-cluster') {
      var dsr = dp === 'ebpf';
      return {
        srcPreserved: dsr,
        complexity: dpComplexity,
        hops: [
          { label: '1. External -> Node 1', activeNode: 'ext', src: '203.0.113.42:54100', dst: '10.0.1.5:30080 (NodePort)', nat: 'Cloud LB -> Node 1', note: 'External client hits Node 1 (<code class="tag">10.0.1.5:30080</code>), which has <b>no local replica</b> of the target Pod.' },
          { label: '2. Node 1 LB + SNAT', activeNode: 'node1', src: dsr ? '203.0.113.42:54100 (DSR)' : '10.0.1.5:61024 (SNAT!)', dst: '10.244.2.15:8080 (DNAT)', nat: dsr ? 'eBPF DSR / Geneve opt' : 'DNAT + MASQUERADE SNAT!', note: dsr ? 'In Cilium eBPF DSR mode, Node 1 forwards client IP intact so Node 2 can reply directly; standard kube-proxy MUST SNAT here!' : '<b>Source IP lost!</b> kube-proxy applies <code class="tag">KUBE-MARK-MASQ</code> SNAT (<code class="tag">src=10.0.1.5</code>) so Node 2 sends the reply back through Node 1 for reverse DNAT.' },
          { label: '3. Extra Node Hop', activeNode: 'wire', src: dsr ? '203.0.113.42:54100' : '10.0.1.5:61024', dst: '10.244.2.15:8080', nat: 'Extra Hairpin Node Hop', note: '<code class="tag">externalTrafficPolicy: Cluster</code> balances evenly across all pods cluster-wide, but incurs an extra cross-node hop.' },
          { label: '4. Pod C on Node 2', activeNode: 'podC', src: dsr ? '203.0.113.42:54100' : '10.0.1.5:61024 (Node 1 IP)', dst: '10.244.2.15:8080', nat: dsr ? 'Client IP preserved (DSR)' : 'Client IP hidden by SNAT', note: dsr ? 'Pod C sees <code class="tag">203.0.113.42</code> via Cilium DSR.' : 'Pod C logs show <code class="tag">10.0.1.5</code> (Node 1) instead of real client <code class="tag">203.0.113.42</code>!' }
        ]
      };
    }

    // np-local
    return {
      srcPreserved: true,
      complexity: dpComplexity,
      hops: [
        { label: '1. LB Health Check', activeNode: 'ext', src: '203.0.113.42:54100', dst: '10.0.2.8:30080 (Node 2)', nat: 'Node 1 healthz = 503', note: 'With <code class="tag">externalTrafficPolicy: Local</code>, Node 1 fails LB <code class="tag">healthCheckNodePort</code> (no local pod), so Cloud LB sends traffic straight to Node 2!' },
        { label: '2. Node 2 Local DNAT', activeNode: 'node2', src: '203.0.113.42:54100', dst: '10.244.2.15:8080 (DNAT)', nat: 'DNAT only — ZERO SNAT!', note: 'Node 2 rewrites dst to local Pod C (<code class="tag">10.244.2.15:8080</code>) without masquerading source IP because reply naturally traverses Node 2.' },
        { label: '3. Local veth Bridge', activeNode: 'podC', src: '203.0.113.42:54100', dst: '10.244.2.15:8080', nat: '0 Cross-Node Hops', note: 'Packet stays entirely inside Node 2 (<code class="tag">eth0 &rarr; cni0 &rarr; vethC</code>) with zero cross-node latency.' },
        { label: '4. Pod C Delivery', activeNode: 'podC', src: '203.0.113.42:54100', dst: '10.244.2.15:8080', nat: 'True Client IP Preserved', note: 'Pod C sees exact client IP <code class="tag">203.0.113.42</code>. Trade-off: uneven pod counts per node cause uneven per-pod load.' }
      ]
    };
  }

  document.querySelectorAll('[data-flow]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      state.flow = btn.getAttribute('data-flow');
      state.hop = 1;
      document.querySelectorAll('[data-flow]').forEach(function(b) { b.classList.toggle('active', b === btn); });
      render();
    });
  });

  document.querySelectorAll('[data-dp]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      state.dp = btn.getAttribute('data-dp');
      document.querySelectorAll('[data-dp]').forEach(function(b) { b.classList.toggle('active', b === btn); });
      render();
    });
  });

  document.getElementById('prev-hop').addEventListener('click', function() {
    if (state.hop > 0) { state.hop -= 1; render(); }
  });
  document.getElementById('next-hop').addEventListener('click', function() {
    if (state.hop < 3) { state.hop += 1; render(); }
  });

  function render() {
    var sc = getScenario(state.flow, state.dp);
    var cur = sc.hops[state.hop];

    document.getElementById('hop-pills').innerHTML = sc.hops.map(function(h, idx) {
      return '<button type="button" data-h="' + idx + '" class="' + (idx === state.hop ? 'active' : '') + '">' + (idx + 1) + '</button>';
    }).join('');
    document.querySelectorAll('[data-h]').forEach(function(b) {
      b.addEventListener('click', function() { state.hop = Number(b.getAttribute('data-h')); render(); });
    });

    var srcBadge = sc.srcPreserved
      ? '<span class="tag tag-good">Preserved</span>'
      : '<span class="tag tag-bad">Hidden (SNAT)</span>';

    document.getElementById('pkt-inspector').innerHTML =
      '<div class="pkt-row"><span class="pkt-key">Active Step</span><span class="pkt-val">' + cur.label + '</span></div>' +
      '<div class="pkt-row"><span class="pkt-key">SRC IP:Port</span><span class="pkt-val" style="color:' + (cur.src.indexOf('SNAT') >= 0 || cur.src.indexOf('Node 1') >= 0 ? 'var(--bad)' : 'var(--good)') + '">' + cur.src + '</span></div>' +
      '<div class="pkt-row"><span class="pkt-key">DST IP:Port</span><span class="pkt-val" style="color:var(--accent)">' + cur.dst + '</span></div>' +
      '<div class="pkt-row"><span class="pkt-key">NAT / Hook</span><span class="pkt-val">' + cur.nat + '</span></div>' +
      '<div class="pkt-row"><span class="pkt-key">Lookup Cost</span><span class="pkt-val">' + sc.complexity + '</span></div>' +
      '<div class="pkt-row"><span class="pkt-key">Client Source IP</span><span class="pkt-val">' + srcBadge + '</span></div>';

    document.getElementById('hop-desc').innerHTML = cur.note;

    var hi = function(id) { return cur.activeNode === id ? 'var(--accent)' : 'var(--border)'; };
    var hw = function(id) { return cur.activeNode === id ? '2.3' : '1.3'; };
    var dpTitle = state.dp === 'iptables' ? 'kube-proxy (iptables)' : state.dp === 'ipvs' ? 'kube-proxy (IPVS)' : 'Cilium eBPF Maps';
    var isExt = state.flow === 'np-cluster' || state.flow === 'np-local';

    var pathLine = '';
    if (state.flow === 'np-local') {
      pathLine = '<path d="M 96 58 Q 270 12 426 68" fill="none" stroke="var(--good)" stroke-width="2.5" stroke-dasharray="5 3" marker-end="url(#k-arr)"/>' +
        '<path d="M 435 128 L 435 166" fill="none" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#k-arr)"/>';
    } else if (isExt) {
      pathLine = '<path d="M 96 68 L 146 92" fill="none" stroke="var(--warn)" stroke-width="2.4" marker-end="url(#k-arr)"/>' +
        '<path d="M 308 110 L 364 188" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="5 3" marker-end="url(#k-arr)"/>';
    } else {
      pathLine = '<path d="M 225 166 L 225 128" fill="none" stroke="var(--accent)" stroke-width="2.4" marker-end="url(#k-arr)"/>' +
        '<path d="M 308 106 L 364 188" fill="none" stroke="var(--good)" stroke-width="2.5" stroke-dasharray="5 3" marker-end="url(#k-arr)"/>';
    }

    var pktPos = { ext: [54, 62], podA: [225, 198], node1: [225, 102], wire: [336, 148], node2: [435, 102], podC: [435, 198] }[cur.activeNode] || [225, 102];

    document.getElementById('k8s-svg').innerHTML =
      '<defs><marker id="k-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="var(--accent)"/></marker></defs>' +
      // External Client
      '<rect x="10" y="34" width="88" height="62" rx="8" fill="var(--panel-alt)" stroke="' + hi('ext') + '" stroke-width="' + hw('ext') + '" opacity="' + (isExt ? '1' : '0.45') + '"/>' +
      '<text x="54" y="55" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">External</text>' +
      '<text x="54" y="70" text-anchor="middle" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">203.0.113.42</text>' +
      '<text x="54" y="84" text-anchor="middle" font-size="9" fill="var(--muted)">Cloud NLB</text>' +

      // Service VIP banner
      '<rect x="142" y="10" width="386" height="28" rx="6" fill="var(--panel-alt)" stroke="var(--border)"/>' +
      '<text x="335" y="28" text-anchor="middle" font-size="10.5" font-family="ui-monospace, monospace" fill="var(--ink)">' +
        (state.flow === 'headless' ? 'Service: postgres-headless (clusterIP: None -> DNS A records)' : 'Service VIP: 10.96.45.12:80 | NodePort: :30080 -> targetPort :8080') +
      '</text>' +

      // Node 1
      '<rect x="142" y="48" width="166" height="206" rx="9" fill="var(--panel-alt)" stroke="var(--border)"/>' +
      '<text x="152" y="65" font-size="11" font-weight="700" fill="var(--ink)">Node 1 (10.0.1.5)</text>' +
      '<rect x="152" y="76" width="146" height="50" rx="6" fill="var(--panel)" stroke="' + hi('node1') + '" stroke-width="' + hw('node1') + '"/>' +
      '<text x="225" y="95" text-anchor="middle" font-size="10" font-weight="700" fill="var(--accent)">' + dpTitle + '</text>' +
      '<text x="225" y="112" text-anchor="middle" font-size="9.2" font-family="ui-monospace, monospace" fill="var(--muted)">' +
        (state.flow === 'np-local' ? 'healthz: 503 (0 local)' : 'DNAT' + (state.flow === 'np-cluster' && state.dp !== 'ebpf' ? ' + MASQ SNAT' : '')) + '</text>' +

      '<rect x="152" y="166" width="146" height="74" rx="6" fill="var(--panel)" stroke="' + hi('podA') + '" stroke-width="' + hw('podA') + '"/>' +
      '<text x="225" y="186" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">Pod A (Client)</text>' +
      '<text x="225" y="203" text-anchor="middle" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">10.244.1.5 (netns)</text>' +
      '<text x="225" y="220" text-anchor="middle" font-size="9" fill="var(--muted)">eth0 &harr; vethA &harr; cni0</text>' +

      // Node 2
      '<rect x="356" y="48" width="172" height="206" rx="9" fill="var(--panel-alt)" stroke="var(--border)"/>' +
      '<text x="366" y="65" font-size="11" font-weight="700" fill="var(--ink)">Node 2 (10.0.2.8)</text>' +
      '<rect x="366" y="76" width="152" height="50" rx="6" fill="var(--panel)" stroke="' + hi('node2') + '" stroke-width="' + hw('node2') + '"/>' +
      '<text x="442" y="95" text-anchor="middle" font-size="10" font-weight="700" fill="var(--accent)">' + dpTitle + '</text>' +
      '<text x="442" y="112" text-anchor="middle" font-size="9.2" font-family="ui-monospace, monospace" fill="var(--muted)">healthz: 200 (1 local)</text>' +

      '<rect x="366" y="166" width="152" height="74" rx="6" fill="var(--panel)" stroke="' + hi('podC') + '" stroke-width="' + hw('podC') + '"/>' +
      '<text x="442" y="186" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--good)">Pod C (app=web)</text>' +
      '<text x="442" y="203" text-anchor="middle" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--ink)">10.244.2.15:8080</text>' +
      '<text x="442" y="220" text-anchor="middle" font-size="9" fill="var(--muted)">eth0 &harr; vethC &harr; cni0</text>' +

      pathLine +
      '<circle cx="' + pktPos[0] + '" cy="' + pktPos[1] + '" r="6.5" fill="var(--accent)" stroke="#fff" stroke-width="2"/>';
  }

  render();
})();
</script>
</body>
</html>
```

---

## 4. kube-proxy Modes

### 4.1 iptables Mode (Default)

```bash
# Example iptables rules for a service with 3 endpoints
# (simplified, actual rules are more complex)

-A KUBE-SERVICES -d 10.96.45.12/32 -p tcp --dport 80 -j KUBE-SVC-XXX
-A KUBE-SVC-XXX -m statistic --mode random --probability 0.33 -j KUBE-SEP-AAA
-A KUBE-SVC-XXX -m statistic --mode random --probability 0.50 -j KUBE-SEP-BBB
-A KUBE-SVC-XXX -j KUBE-SEP-CCC
-A KUBE-SEP-AAA -p tcp -j DNAT --to-destination 10.244.1.10:8080
-A KUBE-SEP-BBB -p tcp -j DNAT --to-destination 10.244.2.15:8080
-A KUBE-SEP-CCC -p tcp -j DNAT --to-destination 10.244.3.20:8080
```

**Performance characteristics:**

- Rule evaluation is O(n) where n = number of services
- For 10,000 services: iptables has ~50,000 rules, adding latency
- Backend selection is random (no round-robin, no least-connections)
- Session affinity available via `sessionAffinity: ClientIP`

### 4.2 IPVS Mode

IPVS (IP Virtual Server) is a Linux kernel load balancer that operates at L4.

```bash
# Enable IPVS mode
# In kube-proxy configmap:
# mode: "ipvs"

# View IPVS rules
ipvsadm -Ln
# TCP  10.96.45.12:80 rr
#   -> 10.244.1.10:8080    Masq    1      0          0
#   -> 10.244.2.15:8080    Masq    1      0          0
#   -> 10.244.3.20:8080    Masq    1      0          0
```

**Advantages over iptables:**

- O(1) lookup using hash tables (scales to 10,000+ services)
- Multiple load balancing algorithms: `rr` (round-robin), `lc` (least connection), `dh` (destination hash), `sh` (source hash), `sed` (shortest expected delay)
- Better performance for large clusters

### 4.3 eBPF Mode (Cilium kube-proxy replacement)

Cilium can completely replace kube-proxy:

```bash
# Install Cilium without kube-proxy
helm install cilium cilium/cilium \
  --set kubeProxyReplacement=true \
  --set k8sServiceHost=${API_SERVER_IP} \
  --set k8sServicePort=${API_SERVER_PORT}
```

**Advantages:**

- No iptables rules at all (less kernel overhead)
- O(1) lookups via eBPF hash maps
- Preserves source IP by default
- Socket-level load balancing (bypasses entire netfilter stack for local traffic)
- Maglev consistent hashing for better connection distribution

---

## 5. DNS in Kubernetes

### 5.1 CoreDNS

CoreDNS runs as a Deployment in `kube-system` and is the cluster DNS server. Every pod is configured to use it.

```bash
# CoreDNS pods
kubectl -n kube-system get pods -l k8s-app=kube-dns

# CoreDNS configuration
kubectl -n kube-system get cm coredns -o yaml
```

### 5.2 DNS Record Formats

| Resource            | DNS Record                                      | Example                                                  |
| ------------------- | ----------------------------------------------- | -------------------------------------------------------- |
| Service (ClusterIP) | `<svc>.<ns>.svc.cluster.local`                  | `web.default.svc.cluster.local`                          |
| Service (Headless)  | Returns pod IPs directly                        | `postgres-headless.default.svc.cluster.local`            |
| StatefulSet Pod     | `<pod>.<svc>.<ns>.svc.cluster.local`            | `postgres-0.postgres-headless.default.svc.cluster.local` |
| Pod (if enabled)    | `<pod-ip-dashed>.<ns>.pod.cluster.local`        | `10-244-1-5.default.pod.cluster.local`                   |
| SRV record          | `_<port>._<proto>.<svc>.<ns>.svc.cluster.local` | `_http._tcp.web.default.svc.cluster.local`               |

### 5.3 Pod DNS Policy

```yaml
spec:
  dnsPolicy: ClusterFirst # Default: use CoreDNS, fall back to node DNS
  # Other options:
  # Default:       Use node's DNS (bypass CoreDNS)
  # ClusterFirstWithHostNet: Use CoreDNS even with hostNetwork: true
  # None:          Custom DNS via dnsConfig

  dnsConfig: # Custom DNS settings (used with dnsPolicy: None)
    nameservers:
      - 8.8.8.8
    searches:
      - my.dns.search.suffix
    options:
      - name: ndots
        value: '5'
```

### 5.4 ndots and DNS Resolution Performance

The `ndots` setting (default: 5) controls when a DNS query is treated as absolute vs relative. A name with fewer than `ndots` dots is searched in all search domains first.

```
Pod resolves "api.example.com" (2 dots, less than ndots=5):
  1. api.example.com.default.svc.cluster.local    → NXDOMAIN
  2. api.example.com.svc.cluster.local             → NXDOMAIN
  3. api.example.com.cluster.local                 → NXDOMAIN
  4. api.example.com.ec2.internal                  → NXDOMAIN
  5. api.example.com.                              → RESOLVED!

  Total: 5 DNS queries for one resolution!
```

**Optimization:** For external domain calls, append a trailing dot (`api.example.com.`) to skip search domain expansion, or reduce `ndots` to 2 (at the cost of requiring FQDN for cluster-internal lookups).

---

## 6. Ingress

### 6.1 Ingress Resource

An Ingress defines rules for routing external HTTP/HTTPS traffic to internal services.

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web-ingress
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
    nginx.ingress.kubernetes.io/ssl-redirect: 'true'
spec:
  ingressClassName: nginx # Which Ingress controller handles this
  tls:
    - hosts:
        - app.example.com
      secretName: tls-secret # TLS certificate (kubernetes.io/tls secret)
  rules:
    - host: app.example.com
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: api-service
                port:
                  number: 80
          - path: /
            pathType: Prefix
            backend:
              service:
                name: frontend-service
                port:
                  number: 80
```

### 6.2 Ingress Controller Comparison

| Controller             | Proxy   | Key Features                                      | Best For                |
| ---------------------- | ------- | ------------------------------------------------- | ----------------------- |
| **NGINX Ingress**      | NGINX   | Most popular, rich annotations, TCP/UDP           | General purpose         |
| **Traefik**            | Traefik | Auto-discovery, Let's Encrypt, middleware         | Simple setups, auto-TLS |
| **AWS ALB Controller** | AWS ALB | Native AWS integration, WAF, Cognito              | AWS environments        |
| **Istio Gateway**      | Envoy   | Service mesh integration, mTLS, traffic splitting | Service mesh users      |
| **Contour**            | Envoy   | HTTPProxy CRD (more expressive than Ingress)      | Envoy-based routing     |
| **HAProxy Ingress**    | HAProxy | High performance, TCP passthrough                 | Performance-critical    |

### 6.3 Traffic Flow Through Ingress

```
User browser
      │
      v
DNS → app.example.com → Cloud LB public IP
      │
      v
Cloud Load Balancer (L4)
      │
      v
NodePort on Ingress controller service
      │
      v
Ingress controller pod (NGINX/Envoy)
  - TLS termination
  - Host matching: app.example.com
  - Path matching: /api → api-service, / → frontend-service
      │
      v
ClusterIP service → Pod
```

---

## 7. Gateway API

The Gateway API is the **successor to Ingress**, designed to be more expressive, extensible, and role-oriented.

### 7.1 Resource Model

```
Infrastructure Provider          Cluster Operator          App Developer
        │                              │                        │
        v                              v                        v
  GatewayClass ──────────────> Gateway ──────────────> HTTPRoute
  (what type of LB)           (listener config)        (routing rules)
```

```yaml
# GatewayClass (managed by infrastructure provider)
apiVersion: gateway.networking.k8s.io/v1
kind: GatewayClass
metadata:
  name: nginx
spec:
  controllerName: nginx.org/gateway-controller

---
# Gateway (managed by cluster operator)
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: production
spec:
  gatewayClassName: nginx
  listeners:
    - name: https
      port: 443
      protocol: HTTPS
      tls:
        certificateRefs:
          - name: tls-secret

---
# HTTPRoute (managed by application developer)
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: api-route
spec:
  parentRefs:
    - name: production
  hostnames:
    - 'api.example.com'
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /v1
      backendRefs:
        - name: api-v1
          port: 80
          weight: 90
        - name: api-v2
          port: 80
          weight: 10 # Canary: 10% to v2
```

**Advantages over Ingress:**

- Role-based: infrastructure, cluster, and app concerns are separated
- Native traffic splitting (weights for canary/blue-green)
- Protocol-specific routes: HTTPRoute, GRPCRoute, TLSRoute, TCPRoute, UDPRoute
- More expressive matching (headers, query params, method)
- No more annotation hacks for advanced routing

---

## 8. Network Policies

Network Policies are Kubernetes-native firewall rules that control traffic flow at the pod level.

**Critical prerequisite:** Your CNI must support Network Policies. Flannel does NOT. Calico and Cilium do.

### 8.1 Default Behavior

By default, Kubernetes allows ALL traffic between all pods in all namespaces. Network Policies are additive — they whitelist traffic. If a pod is selected by any NetworkPolicy, all non-whitelisted traffic to/from that pod is denied.

### 8.2 Default Deny Patterns

```yaml
# Deny all ingress to all pods in namespace
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
  namespace: production
spec:
  podSelector: {} # Selects ALL pods
  policyTypes:
    - Ingress # No ingress rules = deny all ingress

---
# Deny all egress from all pods in namespace
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-egress
  namespace: production
spec:
  podSelector: {}
  policyTypes:
    - Egress # No egress rules = deny all egress
```

### 8.3 Practical Network Policy Example

```yaml
# Allow web pods to receive traffic only from the API gateway
# Allow web pods to send traffic only to the database
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: web-policy
  namespace: production
spec:
  podSelector:
    matchLabels:
      app: web
  policyTypes:
    - Ingress
    - Egress
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app: api-gateway
      ports:
        - protocol: TCP
          port: 8080
  egress:
    - to:
        - podSelector:
            matchLabels:
              app: postgres
      ports:
        - protocol: TCP
          port: 5432
    - to: # Allow DNS (critical — often forgotten!)
        - namespaceSelector: {}
          podSelector:
            matchLabels:
              k8s-app: kube-dns
      ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53
```

### 8.4 Namespace Isolation

```yaml
# Only allow traffic from pods in the same namespace
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: namespace-isolation
  namespace: team-a
spec:
  podSelector: {}
  policyTypes:
    - Ingress
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: team-a
```

---

## 9. Service Mesh Concepts

A service mesh provides infrastructure-level networking features without changing application code.

### 9.1 What a Service Mesh Adds

```
Without mesh:
  Pod A ────HTTP────> Pod B

With mesh (sidecar):
  Pod A → Envoy proxy ──mTLS──> Envoy proxy → Pod B
           │                      │
           └── metrics, traces, retries, circuit breaking
```

### 9.2 Key Capabilities

| Feature                | Description                                                            |
| ---------------------- | ---------------------------------------------------------------------- |
| **mTLS**               | Automatic mutual TLS between all services (zero-trust)                 |
| **Traffic management** | Retries, timeouts, circuit breaking, rate limiting                     |
| **Traffic splitting**  | Canary releases, A/B testing, header-based routing                     |
| **Observability**      | Request metrics (latency, error rate, throughput), distributed tracing |
| **Access control**     | L7 authorization policies (which service can call which endpoint)      |

### 9.3 Istio vs Linkerd

| Aspect            | Istio                                      | Linkerd                           |
| ----------------- | ------------------------------------------ | --------------------------------- |
| Proxy             | Envoy (feature-rich, heavier)              | linkerd2-proxy (Rust, ultralight) |
| Resource overhead | Higher (~50-100MB per sidecar)             | Lower (~10-20MB per sidecar)      |
| Complexity        | Higher (more features, more config)        | Lower (simpler, opinionated)      |
| L7 protocols      | HTTP, gRPC, TCP, MongoDB, Redis, etc.      | HTTP, gRPC, TCP                   |
| Multi-cluster     | Yes (complex)                              | Yes (simpler)                     |
| Best for          | Complex traffic management, multi-protocol | Simplicity, performance-sensitive |

---

## 10. Common Gotchas

### 10.1 NetworkPolicy Does Not Block Same-Pod Traffic

Network Policies operate on pod-to-pod traffic. Traffic between containers within the same pod (localhost) is never affected by Network Policies.

### 10.2 Forgetting DNS Egress in Default-Deny

If you set a default-deny egress policy but forget to allow DNS (port 53 to CoreDNS), ALL DNS resolution breaks. Every service discovery call fails silently. This is the most common NetworkPolicy mistake.

### 10.3 ExternalTrafficPolicy: Local Breaks Even Distribution

With `externalTrafficPolicy: Local`, traffic only goes to pods on the receiving node. If one node has 3 pods and another has 1 pod, the single pod gets the same traffic volume as the group of 3. Use topology-aware hints or pod topology spread constraints.

### 10.4 Service Selector Mismatch

If your Service selector does not match any pod labels, the Service has zero endpoints. Traffic goes to the service IP but gets dropped. Always verify with `kubectl get endpoints <svc>`.

### 10.5 NodePort Range Is Limited

NodePort range is 30000-32767 by default. You cannot use standard ports (80, 443) without changing the API server configuration. Use LoadBalancer or Ingress for standard ports.

### 10.6 DNS Resolution Is Case-Sensitive

Kubernetes DNS names are lowercase. `MY-SERVICE.default.svc.cluster.local` will not resolve. Always use lowercase.

### 10.7 Headless Services Do Not Load Balance

DNS for headless services returns ALL pod IPs. The client is responsible for load balancing. If the client picks one IP and caches it (as many HTTP clients do), all traffic goes to one pod.

### 10.8 Ingress Does Not Handle TCP/UDP

Standard Ingress only handles HTTP/HTTPS. For TCP/UDP load balancing, use a LoadBalancer Service, or the Gateway API's TCPRoute/UDPRoute.

### 10.9 ClusterIP Is Not Pingable

ClusterIP is virtual — it has no real network interface. You cannot ping it (ICMP). But you CAN connect to it via TCP/UDP on the service port. This confuses many people during debugging.

### 10.10 ndots: 5 Causes DNS Amplification

The default ndots:5 setting means any external domain with fewer than 5 dots triggers 4-5 extra DNS queries. For applications making many external API calls, this can overwhelm CoreDNS. Set ndots:2 or use FQDN with trailing dots.

---

## 11. Interview Questions

### Q1: "Explain how traffic flows from a user's browser to a pod inside the cluster."

**Deep answer:** The user types `app.example.com`. DNS resolves to the cloud load balancer's public IP (the LoadBalancer Service or Ingress controller's external IP). The load balancer forwards to a NodePort on one of the cluster nodes. If using an Ingress controller: the node receives traffic on the Ingress controller's NodePort, the Ingress controller pod (NGINX/Envoy) receives it, performs TLS termination, matches the host and path against Ingress rules, and proxies to the backend Service's ClusterIP. kube-proxy's iptables/IPVS rules on the node DNAT the ClusterIP to one of the pod IPs. The CNI plugin routes the packet to the correct node (if the pod is on a different node, via overlay tunnel or BGP route). The packet arrives at the pod's network namespace via the veth pair. The application container receives the request. The response follows the reverse path. Key nuance: with `externalTrafficPolicy: Cluster`, the traffic may traverse an extra node hop. With `Local`, it stays on the receiving node but distribution may be uneven.

### Q2: "Compare iptables and IPVS kube-proxy modes. When would you switch to IPVS?"

**Deep answer:** iptables mode creates one chain per service and one rule per endpoint. For N services with M average endpoints, you get approximately N + N\*M rules. Rule evaluation is linear — the kernel walks the chain from top to bottom. At ~5,000 services, you may notice increased latency for connection establishment. Backend selection is random (via the `--probability` flag on iptables rules), giving approximately uniform distribution but not true round-robin. IPVS uses kernel-space hash tables for O(1) lookups regardless of service count. It supports real load balancing algorithms: round-robin, least connections, source hashing. Switch to IPVS when you have more than 1,000 services, need algorithmic backend selection, or observe connection setup latency from iptables rule walking. The third option is eBPF via Cilium, which removes kube-proxy entirely, provides O(1) lookups, preserves source IP, and enables socket-level load balancing that bypasses the netfilter stack for local traffic.

### Q3: "What is a headless service and when would you use one?"

**Deep answer:** A headless service has `clusterIP: None`. Instead of getting a virtual IP with load balancing, DNS queries return the individual pod IPs directly. There are two main use cases. First, StatefulSets: each pod needs a stable, individually addressable DNS name (postgres-0.svc, postgres-1.svc) so that database replicas can discover each other for replication. The headless service provides these DNS records. Second, client-side load balancing: when you want the client to implement its own load balancing logic (e.g., gRPC, which uses persistent connections and benefits from client-side round-robin rather than random connection-level LB). The trade-off is that you lose kube-proxy's load balancing — if a client resolves the DNS once and caches the result, it will always hit the same pod until the DNS TTL expires. This is a common source of uneven traffic distribution.

### Q4: "Design the network security for a three-tier application (frontend, API, database) in Kubernetes."

**Deep answer:** Start with default-deny policies in the namespace for both ingress and egress. Then whitelist specific flows: (1) Frontend pods: allow ingress from the Ingress controller namespace only, allow egress to API pods on port 8080 and to CoreDNS on port 53. (2) API pods: allow ingress from frontend pods only on port 8080, allow egress to database pods on port 5432, to external APIs via CIDR blocks, and to CoreDNS. (3) Database pods: allow ingress from API pods only on port 5432, deny all egress except DNS (for external replication, add specific CIDR rules). Additionally: use separate namespaces for each tier with namespace-level isolation. Use Network Policies with both podSelector and namespaceSelector for cross-namespace rules. Do NOT rely on Network Policies alone — also use RBAC to prevent unauthorized users from modifying or deleting policies, and use a policy engine (OPA Gatekeeper/Kyverno) to enforce that every namespace has default-deny policies.

### Q5: "Explain the Gateway API and why it is replacing Ingress."

**Deep answer:** Ingress has fundamental limitations: (1) all configuration through annotations is untyped, vendor-specific, and not validated; (2) no role separation — the same Ingress resource mixes infrastructure, cluster, and application concerns; (3) limited to HTTP/HTTPS only; (4) no native traffic splitting for canary deployments. The Gateway API solves these with a three-layer model: GatewayClass (infrastructure provider defines the LB type), Gateway (cluster operator configures listeners, TLS, and allowed routes), and HTTPRoute/GRPCRoute/TCPRoute (application developers define routing rules). Traffic splitting is native — you specify weights on backend references for canary/blue-green. Route matching supports headers, query parameters, and method — no more annotation hacks. The role separation means the app developer cannot modify the TLS certificate or the Gateway configuration, only their own routes. This maps to real organizational boundaries.

### Q6: "How would you troubleshoot a Service that is not reachable from within the cluster?"

**Deep answer:** Systematic approach: (1) Check endpoints: `kubectl get endpoints <svc>` — if empty, the selector does not match any ready pods. Verify labels match. (2) Check pod readiness: `kubectl get pods -l app=<label>` — if pods are not Ready, the readiness probe is failing and they are not added to endpoints. (3) Check DNS: `kubectl exec -it debug-pod -- nslookup <svc>` — if DNS fails, CoreDNS is down or the service does not exist. (4) Test connectivity directly to pod IP: `kubectl exec -it debug-pod -- curl <pod-ip>:<port>` — if direct pod IP works but service does not, the issue is in kube-proxy/iptables rules. (5) Check for Network Policies: `kubectl get netpol -n <ns>` — a default-deny policy may be blocking. (6) Check kube-proxy: is it running? In the correct mode? `kubectl -n kube-system logs <kube-proxy-pod>`. (7) Check iptables rules on the node: `iptables -t nat -L KUBE-SERVICES -n | grep <service-ip>`. (8) If using IPVS, check `ipvsadm -Ln`. Common root causes in order of frequency: label mismatch, readiness probe failure, NetworkPolicy blocking, kube-proxy not running.

---

## 12. Quick Reference

| Service Type     | ClusterIP           | External Access        | Use Case                     |
| ---------------- | ------------------- | ---------------------- | ---------------------------- |
| **ClusterIP**    | Yes (virtual)       | No                     | Internal services            |
| **NodePort**     | Yes + NodePort      | Via node IP:port       | Dev/test, non-cloud          |
| **LoadBalancer** | Yes + NodePort + LB | Via cloud LB public IP | Production external          |
| **ExternalName** | No (CNAME)          | N/A                    | External service alias       |
| **Headless**     | None                | No                     | StatefulSets, client-side LB |

| CNI          | Data Plane        | Network Policy | kube-proxy Replacement | Best For                |
| ------------ | ----------------- | -------------- | ---------------------- | ----------------------- |
| **Calico**   | iptables/eBPF/BGP | Yes            | Partial                | Production, multi-cloud |
| **Cilium**   | eBPF              | Yes (extended) | Yes (full)             | Security, observability |
| **Flannel**  | VXLAN             | No             | No                     | Simple clusters, dev    |
| **WeaveNet** | VXLAN             | Partial        | No                     | Small clusters          |
