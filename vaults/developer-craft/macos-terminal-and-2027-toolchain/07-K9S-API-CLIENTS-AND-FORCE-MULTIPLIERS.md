# k9s, Git-Native API Clients & High-Leverage Daily Force Multipliers

Even with a sub-25ms shell and native compilers, daily backend velocity bleeds away inside operational glue: re-typing 90-character `kubectl` incantations during an incident, mutating global `~/.kube/config` contexts across split panes, leaking staging bearer tokens into cloud-synced Electron API clients, or squinting at blurry external 4K monitors. This chapter completes the 2027 macOS workstation with **blast-radius-isolated Kubernetes TUIs (`k9s` + `kubie`)**, **Git-native HTTP/gRPC contract runners (`Bruno`, `Yaak`, `xh`, `hurl`, `grpcurl`)**, **surgical terminal TUIs (`lazygit`, `yazi`, `mise`)**, and **native Swift micro-utilities**.

---

## 1. `k9s` Mastery, Per-Shell `kubie` Isolation & Ephemeral Pod Surgery

During a production latency spike, typing iterative `kubectl get po -n ...` $\to$ `kubectl describe po ...` $\to$ `kubectl logs -f ...` loops turns every diagnostic hypothesis into $15\text{--}30\,\text{s}$ of copy-paste friction. Worse, traditional **`kubectx`** rewrites the global `current-context:` field inside `~/.kube/config`. If you open two Ghostty splits—Pane 1 tailing `staging` and Pane 2 inspecting `prod-us-east-1`—switching Pane 2 via `kubectx prod` **silently switches Pane 1 to production as well**, turning a routine `kubectl delete deploy` in Pane 1 into a career-limiting outage.

### Mathematical Compression of Incident Triage Loops
For an incident requiring $H$ diagnostic hops across pods, events, configmaps, and logs, total triage latency $T_{\text{MTTR-diag}}$ scales as:

$$
T_{\text{MTTR-diag}} = \sum_{i=1}^{H} \left( t_{\text{ctx\_verify}} + t_{\text{cmd\_compose}}^{(i)} + t_{\text{apiserver\_RTT}}^{(i)} \right)
$$

Pairing **`kubie`** (which spawns an isolated subshell backed by an ephemeral `/var/folders/.../kubie-config-*.yaml` `$KUBECONFIG` per PTY) with **`k9s`** (which maintains persistent Kubernetes Watch informers in Go memory) collapses $t_{\text{ctx\_verify}} \to 0$ (via color-coded cluster skins) and $t_{\text{cmd\_compose}} \to 1\text{ keystroke}$ (`l` logs, `d` describe, `y` YAML, `s` shell, `Shift+F` port-forward, `:xray deploy` dependency graph, `:pulses` cluster radar).

> [!IMPORTANT]
> **macOS XDG Path Gotcha for `k9s` & `lazygit`**: On Darwin, Go's `adrg/xdg` library defaults config lookup to `~/Library/Application Support/k9s` rather than `~/.config/k9s`—breaking cross-platform GNU Stow dotfiles (Chapter 02). Export `export K9S_CONFIG_DIR="$HOME/.config/k9s"` and `export XDG_CONFIG_HOME="$HOME/.config"` inside `~/.zshenv` so macOS and Linux devboxes share identical dotfile paths.

<doc-tabs>
  <doc-tab title="~/.config/k9s/config.yaml + Prod Read-Only Skin">

```yaml
# ~/.config/k9s/config.yaml — Global Defaults
k9s:
  liveViewAutoRefresh: true
  refreshRate: 2
  maxConnRetry: 5
  readOnly: false
  noExitOnCtrlC: true
  ui:
    enableMouse: false
    headless: false
    logoless: true
    crumbsless: false
    reactive: true
    skin: ghostty-cyan
```

```yaml
# ~/.config/k9s/clusters/arn:aws:eks:us-east-1:123456:cluster/prod/prod-eks/config.yaml
# Per-Cluster Override: Enforce Read-Only Guard + Unmistakable Crimson Header!
k9s:
  readOnly: true
  skin: prod-crimson
  namespace:
    active: checkout
```

```yaml
# ~/.config/k9s/skins/prod-crimson.yaml — Visual Blast-Radius Firewall
k9s:
  body:
    fgColor: "#e2e8f0"
    bgColor: "#0d1117"
  prompt:
    fgColor: "#ffffff"
    bgColor: "#7f1d1d"
  info:
    fgColor: "#fca5a5"
    sectionColor: "#f87171"
  frame:
    border:
      fgColor: "#dc2626"
      focusColor: "#ef4444"
    title:
      fgColor: "#ffffff"
      bgColor: "#991b1b"
      highlightColor: "#fde047"
```

  </doc-tab>
  <doc-tab title="~/.config/k9s/plugins.yaml (Stern + Netshoot Debug)">

Modern production Go and Rust images use **distroless** or `scratch` base layers containing zero `/bin/sh`, `curl`, or `tcpdump` binaries—so pressing `s` (shell) inside `k9s` fails immediately. Wire **`kubectl debug`** ephemeral containers and **`stern`** multi-pod regex tailing directly into single-keystroke `k9s` plugins:

```yaml
# ~/.config/k9s/plugins.yaml — One-Keystroke Operational Superpowers
plugins:
  stern-logs:
    shortCut: Shift-S
    confirm: false
    description: "Stern regex multi-pod logs"
    scopes:
      - pods
      - deployments
      - statefulsets
    command: stern
    background: false
    args:
      - --tail
      - "120"
      - $FILTER
      - -n
      - $NAMESPACE
      - --context
      - $CONTEXT

  ephemeral-netshoot:
    shortCut: Shift-D
    confirm: true
    description: "Attach ephemeral netshoot debug container to distroless pod"
    scopes:
      - pods
    command: kubectl
    background: false
    args:
      - debug
      - -it
      - --context
      - $CONTEXT
      - -n
      - $NAMESPACE
      - $NAME
      - --image=nicolaka/netshoot:v0.13
      - --share-processes

  secret-json-decode:
    shortCut: Ctrl-B
    confirm: false
    description: "Base64-decode all Secret keys via jq ( supplement to built-in 'x' )"
    scopes:
      - secrets
    command: sh
    background: false
    args:
      - -c
      - "kubectl get secret --context \"$CONTEXT\" -n \"$NAMESPACE\" \"$NAME\" -o json | jq -r '.data | map_values(@base64d)' | less -R"
```

  </doc-tab>
</doc-tabs>

Pair `k9s` with **`kubie ctx`** (per-pane context isolation) and **`dyff`** (`export KUBECTL_EXTERNAL_DIFF="dyff between --omit-header --set-exit-code"`), which replaces unreadable 400-line unified `kubectl diff` walls with concise structural YAML path diffs.

---

## 2. Post-Postman API, GraphQL, gRPC & MITM Traffic Debugging

Cloud-synced legacy API suites force corporate credentials, internal service URLs, and GraphQL schemas into third-party SaaS workspaces while consuming $> 1.1\,\text{GB}$ of Electron memory and drifting out of sync with Git feature branches. The 2027 API stack splits cleanly between **Git-committed plain-text collections** and **native Rust/Go CLI runners**:

| Tool | Interface | Core Engine | Protocols | Primary Engineering Role |
| :--- | :--- | :--- | :--- | :--- |
| **Bruno** | Desktop GUI + `bru` CLI | Local Plaintext `.bru` | REST, GraphQL | API collections stored directly in repo `./api/*.bru`, reviewed inside Git PRs |
| **Yaak** | Native macOS GUI | **Rust + Tauri** ($< 80\,\text{MB}$) | REST, GraphQL, **gRPC**, WS, SSE | Ultra-fast offline multi-protocol desktop explorer with `1Password` / env template hooks |
| **`xh`** | Interactive CLI | **Rust** (`reqwest`) | HTTP/1.1, HTTP/2, TLS | Ergonomic `curl` replacement (`xh POST :8080/items sku=a qty:=2` auto-sets JSON headers & colors) |
| **`hurl`** | Declarative CLI / CI | **Rust** (`libcurl`) | HTTP + Assertions | Plain-text chained HTTP workflows asserting status codes, JSONPath, TLS certs, and p99 latency |
| **`grpcurl` + `evans`** | CLI / REPL | **Go** | gRPC (Unary + Stream) | Query Protobuf services via Server Reflection or `.proto` descriptors without writing client stubs |

<doc-tabs>
  <doc-tab title="tests/checkout.hurl (Chained HTTP + Latency Assertions)">

Run locally via `hurl --test --variables-file local.env tests/checkout.hurl` and identically inside GitHub Actions CI in $< 40\,\text{ms}$:

```hurl
# Step 1: Mint ephemeral session token and capture JWT + CSRF header
POST https://api.ledger.orb.local/v1/auth/token
Content-Type: application/json
{
  "client_id": "{{client_id}}",
  "grant_type": "client_credentials"
}
HTTP 200
[Captures]
access_token: jsonpath "$.access_token"
[Asserts]
duration < 80
jsonpath "$.token_type" == "Bearer"

# Step 2: Execute idempotent order creation and verify schema + SLA
POST https://api.ledger.orb.local/v1/orders
Authorization: Bearer {{access_token}}
Idempotency-Key: ord-smoke-2027-01
{
  "currency": "USD",
  "amount_cents": 4900,
  "items": [{ "sku": "pro-seat", "qty": 1 }]
}
HTTP 201
[Asserts]
duration < 120
header "Content-Type" contains "application/json"
jsonpath "$.status" == "authorized"
jsonpath "$.amount_cents" == 4900
```

  </doc-tab>
  <doc-tab title="xh + grpcurl + websocat One-Liners">

```zsh
# 1. xh: JSON integers/booleans use ':='; strings use '='; headers use 'Header:Value'
xh POST https://api.ledger.orb.local/v1/webhooks \
  X-Signature:sha256=deadbeef \
  event_type="invoice.paid" \
  amount_cents:=4900 \
  livemode:=false

# 2. grpcurl: Inspect services via gRPC Server Reflection & invoke unary RPC
grpcurl -plaintext localhost:50051 list
grpcurl -plaintext -d '{"order_id": "ord_01J9Z8"}' \
  localhost:50051 ledger.v1.OrderService/GetOrder

# 3. websocat: Interactive bidirectional WebSocket stream piped with jq
websocat wss://ws.ledger.orb.local/v1/events | jq '.'
```

  </doc-tab>
</doc-tabs>

### Local TLS MITM Inspection: Proxyman & `mitmproxy`
When debugging opaque third-party SDK retries, webhook payloads, or iOS Simulator traffic on macOS, avoid heavyweight Java Swing proxies (Charles):
- **Proxyman (Native Swift/AppKit)**: Intercepts HTTPS/HTTP2/gRPC with $< 60\,\text{MB}$ RAM and provides **Automatic Terminal Setup**, injecting temporary `HTTP_PROXY`, `SSL_CERT_FILE`, `REQUESTS_CA_BUNDLE`, and `NODE_EXTRA_CA_CERTS` trust variables into a single Ghostty tab without polluting global Python/Node trust stores.
- **`mitmproxy` (`mitmweb` / TUI)**: Programmable via 15-line Python addons (`mitmdump -s chaos_503.py`) to inject deterministic $503$ errors, jitter, or header mutations into local microservices.

---

## 3. Terminal TUIs & Scoped Task Runners: `lazygit`, `yazi`, `mise` & `macmon`

Four terminal force multipliers bridge the gap between raw shell pipelines and full IDEs:

1. **`lazygit` (Surgical Git Hunk & Rebase TUI)**: Staging only lines `42..49` of a dirty file while leaving debug `print` statements unstaged takes two keys (`Enter` into file $\to$ `v` select range $\to$ `Space` stage lines). Fixing a typo three commits back is `c` (commit) $\to$ highlight target commit $\to$ `F` (create fixup commit & auto-autosquash)—zero `git rebase -i` editor context switches.
2. **`yazi` (Async Rust File Manager + Ghostty Kitty Graphics)**: Unlike legacy `ranger`/`lf`, `yazi` schedules I/O and preview rendering asynchronously across Tokio worker threads, displaying crisp inline PNGs, SVGs, PDF pages, syntax-highlighted code, and `jq` JSON trees directly inside Ghostty cells. Wrap it in a 6-line `y()` Zsh shell function so pressing `q` exits `yazi` directly into the directory you navigated to.
3. **`mise` + `just` (Scoped Polyglot Versions, Tasks & Env)**: Where Chapter 03's `uv` and `fnm` handle Python and Node, polyglot infra repos also pin `terraform`, `kubectl`, `helm`, `buf`, `protoc`, and `golangci-lint`. A single committed **`.mise.toml`** pins exact binary versions per directory *without* slow `asdf` bash shims (modifying `PATH` directly in $< 3\,\text{ms}$ on `cd`), replacing both `asdf` and `direnv`.
4. **`btop` + `macmon` (Rootless Apple Silicon Telemetry)**: Standard `htop` cannot see Apple Silicon P-core vs. E-core residency, GPU utilization, or Neural Engine (ANE) wattage. **`macmon`** queries macOS `IOReport` channels *without `sudo`* to stream live CPU/GPU/RAM/ANE power draw in watts inside a tiny Tmux pane.

```toml
# .mise.toml — Committed Repo-Scoped Infra Binary & Task Pinning
[tools]
kubectl = "1.32.2"
k9s = "0.32.7"
stern = "1.31.0"
hurl = "6.0.0"
buf = "1.50.0"

[env]
KUBE_EDITOR = "nvim"
KUBECTL_EXTERNAL_DIFF = "dyff between --omit-header --set-exit-code"

[tasks.smoke]
description = "Run local OrbStack Hurl API contract suite"
run = "hurl --test --variables-file tests/orb.env tests/*.hurl"
```

---

## 4. Curated macOS Native Micro-Utilities (Sub-10MB Swift Craft)

Avoid bloated background Electron menubar apps. Five lightweight native macOS utilities eliminate daily hardware and OS paper cuts:

| Utility | Footprint & License | Exact Engineering Friction Solved |
| :--- | :--- | :--- |
| **Shottr** | $\sim 2\,\text{MB}$ Swift (Free / Patron) | $120\,\text{fps}$ area & scrolling capture, **pixel ruler** for UI alignment verification, **offline VisionKit OCR** (`Cmd+Opt+O` copies text out of video calls/diagrams), and 1-drag **secret pixelation** before pasting screenshots into GitHub PRs. |
| **BetterDisplay** | Native Swift | Unlocks crisp fractional **HiDPI virtual framebuffers** ($2560 \times 1440$ Retina-scaled) on 27" 4K external monitors and maps MacBook brightness/volume keys to external monitor hardware **DDC/CI** controls. |
| **LinearMouse** | Open-Source Swift | Decouples MacBook trackpad **Natural Scrolling = ON** from external mechanical mouse wheel **Natural Scrolling = OFF**, and disables macOS's sluggish pointer/scroll acceleration curve per USB Vendor/Product ID. |
| **Ice** | Open-Source Swift | Hides noisy macOS menu-bar icons behind the MacBook Pro camera notch, expanding on hover or hotkey without paid Bartender telemetry/bloat. |
| **Dash** | Native AppKit | Instant $< 5\,\text{ms}$ offline API docsets (PostgreSQL, Kubernetes, Go, Rust, Python, MDN) triggered globally via Raycast or Neovim cursor word lookup—works on airplanes and corporate VPN lockouts. |

---

## 5. Interactive Simulator: `k9s` Cluster TUI, `kubie` Guard & Custom Plugins

Switch between **`orbstack-local`** (read-write cyan skin) and **`prod-eks-us-east-1`** (read-only crimson guard skin) inside an isolated `kubie` PTY. Trigger `[l] Logs`, `[Shift-S] Stern`, `[Shift-D] Netshoot Ephemeral Debug` on a distroless Go pod, `[Ctrl-B] Decode Secret`, or test the `[Ctrl-D] Delete Pod` blast-radius lock.

```html preview title="k9s Cluster TUI Simulator — kubie Isolation, XRay & Ephemeral Debug"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --k-bg: #0b1017;
    --k-chrome: #141c27;
    --k-border: #263449;
    --k-fg: #e2e8f0;
    --k-dim: #7f8ea3;
    --k-ok: #3fb950;
    --k-warn: #e3b341;
    --k-err: #f85149;
    --k-cyan: #38bdf8;
    --k-skin: #0ea5e9;
    --k-hdr-bg: #0f2942;
  }
  html:not(.dark):not([data-theme="dark"]) {
    --k-bg: #0f1520;
    --k-chrome: #192231;
    --k-border: #2d3c54;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace;
    background: transparent;
    padding: 6px;
    color: var(--k-fg);
  }
  .win {
    background: var(--k-bg);
    border: 2px solid var(--k-skin);
    border-radius: 11px;
    overflow: hidden;
    box-shadow: 0 12px 30px rgba(0,0,0,0.36);
    transition: border-color 0.2s;
  }
  .top-chrome {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 7px 12px;
    background: var(--k-chrome);
    border-bottom: 1px solid var(--k-border);
    font-size: 11px;
    flex-wrap: wrap;
    gap: 8px;
  }
  .dots { display: flex; gap: 7px; }
  .dot { width: 12px; height: 12px; border-radius: 50%; }
  .ctx-switch { display: flex; gap: 6px; flex-wrap: wrap; }
  .ctx-btn {
    background: #172232;
    border: 1px solid var(--k-border);
    color: var(--k-dim);
    font-family: inherit;
    font-size: 10.5px;
    padding: 3px 8px;
    border-radius: 4px;
    cursor: pointer;
  }
  .ctx-btn.active-dev { border-color: #38bdf8; color: #fff; background: rgba(56,189,248,0.18); }
  .ctx-btn.active-prod { border-color: #ef4444; color: #fff; background: rgba(239,68,68,0.26); font-weight: 700; }
  .k9s-banner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    background: var(--k-hdr-bg);
    border-bottom: 1px solid var(--k-border);
    font-size: 11px;
    flex-wrap: wrap;
    gap: 10px;
    transition: background 0.2s;
  }
  .k9s-meta span { display: inline-block; margin-right: 12px; }
  .k9s-keys { color: #fde047; font-size: 10.5px; }
  .view-bar {
    display: flex;
    background: #101722;
    border-bottom: 1px solid var(--k-border);
    overflow-x: auto;
  }
  .v-tab {
    background: transparent;
    border: 0;
    border-right: 1px solid var(--k-border);
    color: var(--k-dim);
    font-family: inherit;
    font-size: 11px;
    padding: 6px 12px;
    cursor: pointer;
    white-space: nowrap;
  }
  .v-tab.active { color: #fff; background: var(--k-bg); font-weight: 700; }
  .table-wrap { padding: 8px 10px; overflow-x: auto; border-bottom: 1px solid var(--k-border); }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th { text-align: left; color: var(--k-cyan); padding: 4px 6px; border-bottom: 1px dashed var(--k-border); font-weight: 600; }
  td { padding: 5px 6px; cursor: pointer; white-space: nowrap; }
  tr.pod-row:hover { background: rgba(255,255,255,0.04); }
  tr.pod-row.selected { background: rgba(56,189,248,0.16); color: #fff; }
  .st-run { color: var(--k-ok); }
  .st-crash { color: var(--k-err); font-weight: 700; }
  .st-warn { color: var(--k-warn); }
  .actions-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 8px 10px;
    background: #0e151f;
    border-bottom: 1px solid var(--k-border);
  }
  .act-btn {
    background: #182334;
    border: 1px solid var(--k-border);
    color: var(--k-fg);
    font-family: inherit;
    font-size: 10.5px;
    padding: 4px 8px;
    border-radius: 4px;
    cursor: pointer;
  }
  .act-btn:hover { border-color: var(--k-cyan); }
  .act-btn.danger { border-color: rgba(248,81,73,0.5); color: #fca5a5; }
  .console-pane {
    padding: 10px 12px;
    background: #070a0f;
    font-size: 11px;
    line-height: 1.55;
    min-height: 122px;
    white-space: pre-wrap;
    color: #cbd5e1;
  }
  .crumb-bar {
    display: flex;
    justify-content: space-between;
    padding: 5px 12px;
    background: #121a26;
    border-top: 1px solid var(--k-border);
    font-size: 10.5px;
    color: var(--k-dim);
    flex-wrap: wrap;
    gap: 6px;
  }
</style>
</head>
<body>
<div class="win" id="k9sWin">
  <div class="top-chrome">
    <div class="dots">
      <span class="dot" style="background:#ff5f57"></span>
      <span class="dot" style="background:#febc2e"></span>
      <span class="dot" style="background:#28c840"></span>
    </div>
    <div id="kubieEnv">KUBECONFIG=/tmp/kubie-config-9f2a.yaml (Per-PTY Isolated)</div>
    <div class="ctx-switch">
      <button class="ctx-btn active-dev" id="btnDev">kubie ctx orbstack-local</button>
      <button class="ctx-btn" id="btnProd">kubie ctx prod-eks-us-east-1</button>
    </div>
  </div>

  <div class="k9s-banner" id="k9sBanner">
    <div class="k9s-meta" id="bannerMeta"></div>
    <div class="k9s-keys">&lt;l&gt; Logs &nbsp;&lt;s&gt; Shell &nbsp;&lt;Shift-S&gt; Stern &nbsp;&lt;Shift-D&gt; Netshoot &nbsp;&lt;Ctrl-B&gt; DecodeSecret</div>
  </div>

  <div class="view-bar">
    <button class="v-tab active" data-view="pods">:po Pods (checkout)</button>
    <button class="v-tab" data-view="secrets">:sec Secrets (checkout)</button>
    <button class="v-tab" data-view="xray">:xray deploy/ledger-api</button>
  </div>

  <div class="table-wrap" id="tableWrap"></div>

  <div class="actions-bar">
    <button class="act-btn" data-act="logs">[l] Pod Logs</button>
    <button class="act-btn" data-act="shell">[s] Exec /bin/sh</button>
    <button class="act-btn" data-act="stern">[Shift-S] Plugin: Stern Regex</button>
    <button class="act-btn" data-act="netshoot">[Shift-D] Plugin: Ephemeral Netshoot</button>
    <button class="act-btn" data-act="decode">[Ctrl-B] Plugin: jq Secret Decode</button>
    <button class="act-btn danger" data-act="delete">[Ctrl-D] Delete Resource</button>
  </div>

  <div class="console-pane" id="consoleOut"></div>

  <div class="crumb-bar">
    <div id="crumbPath">&lt;ctx:orbstack-local&gt; [ns:checkout] &gt; pods</div>
    <div id="guardStatus">readOnly: false | skin: ghostty-cyan</div>
  </div>
</div>

<script>
(function() {
  var PODS = [
    { name: "ledger-api-7c9f8b6d4-x2k9p", ready: "1/1", status: "Running", restarts: 0, img: "gcr.io/distroless/static-debian12", cpu: "42m", mem: "68Mi", distroless: true },
    { name: "ledger-api-7c9f8b6d4-m8q4v", ready: "0/1", status: "CrashLoopBackOff", restarts: 6, img: "gcr.io/distroless/static-debian12", cpu: "8m", mem: "34Mi", distroless: true },
    { name: "outbox-worker-5d48c7b-z9t2w", ready: "1/1", status: "Running", restarts: 1, img: "alpine:3.21", cpu: "19m", mem: "51Mi", distroless: false }
  ];

  var curCluster = "dev";
  var curView = "pods";
  var selIdx = 1;

  function applySkin() {
    var win = document.getElementById("k9sWin");
    var banner = document.getElementById("k9sBanner");
    var bDev = document.getElementById("btnDev");
    var bProd = document.getElementById("btnProd");

    if (curCluster === "prod") {
      win.style.setProperty("--k-skin", "#dc2626");
      banner.style.background = "#450a0a";
      bProd.className = "ctx-btn active-prod";
      bDev.className = "ctx-btn";
      document.getElementById("kubieEnv").textContent = "KUBECONFIG=/tmp/kubie-prod-41c8.yaml (Pane-2 Isolated)";
      document.getElementById("bannerMeta").innerHTML =
        "<span><strong>Context:</strong> prod-eks-us-east-1 [READONLY]</span><span><strong>CPU:</strong> 64%</span><span><strong>MEM:</strong> 71%</span>";
      document.getElementById("guardStatus").innerHTML =
        "<span style='color:#f87171;font-weight:700'>GUARD ACTIVE: readOnly=true | skin=prod-crimson</span>";
    } else {
      win.style.setProperty("--k-skin", "#0ea5e9");
      banner.style.background = "#0f2942";
      bDev.className = "ctx-btn active-dev";
      bProd.className = "ctx-btn";
      document.getElementById("kubieEnv").textContent = "KUBECONFIG=/tmp/kubie-orb-9f2a.yaml (Pane-1 Isolated)";
      document.getElementById("bannerMeta").innerHTML =
        "<span><strong>Context:</strong> orbstack-local [RW]</span><span><strong>CPU:</strong> 11%</span><span><strong>MEM:</strong> 22%</span>";
      document.getElementById("guardStatus").textContent = "readOnly: false | skin: ghostty-cyan";
    }
    document.getElementById("crumbPath").textContent =
      "<ctx:" + (curCluster === "prod" ? "prod-eks-us-east-1" : "orbstack-local") + "> [ns:checkout] > " + curView;
  }

  function renderTable() {
    var wrap = document.getElementById("tableWrap");
    if (curView === "pods") {
      var rows = PODS.map(function(p, i) {
        var stCls = p.status === "Running" ? "st-run" : "st-crash";
        return "<tr class='pod-row " + (i === selIdx ? "selected" : "") + "' data-idx='" + i + "'>" +
          "<td>" + p.name + "</td><td>" + p.ready + "</td><td class='" + stCls + "'>" + p.status + "</td>" +
          "<td>" + p.restarts + "</td><td>" + p.cpu + "</td><td>" + p.mem + "</td><td>" + p.img + "</td></tr>";
      }).join("");
      wrap.innerHTML = "<table><thead><tr><th>NAME</th><th>PF/READY</th><th>STATUS</th><th>RESTARTS</th><th>CPU</th><th>MEM</th><th>BASE IMAGE</th></tr></thead><tbody>" + rows + "</tbody></table>";
      wrap.querySelectorAll(".pod-row").forEach(function(tr) {
        tr.addEventListener("click", function() {
          selIdx = parseInt(tr.getAttribute("data-idx"), 10);
          renderTable();
          runAction("logs");
        });
      });
    } else if (curView === "secrets") {
      wrap.innerHTML = "<table><thead><tr><th>SECRET NAME</th><th>TYPE</th><th>DATA KEYS</th><th>AGE</th></tr></thead><tbody>" +
        "<tr class='pod-row selected'><td>ledger-db-credentials</td><td>Opaque</td><td>3 (PGHOST, PGUSER, DSN_OPTS)</td><td>14d</td></tr></tbody></table>";
    } else {
      wrap.innerHTML = "<div style='font-size:11px;line-height:1.6;color:#cbd5e1;padding:4px'>" +
        "<strong>deploy/ledger-api</strong> (2/2 desired, 1 unavailable)\n" +
        "  &#9500;&#9472; svc/ledger-api-grpc (:50051 -&gt; HTTP/2 OK)\n" +
        "  &#9500;&#9472; configmap/ledger-env (mounted /etc/ledger/config.toml)\n" +
        "  &#9492;&#9472; secret/ledger-db-credentials &#9888; [Pod m8q4v: dial tcp 10.24.8.15:5432 i/o timeout]</div>";
    }
  }

  function runAction(act) {
    var pod = PODS[selIdx];
    var ctxName = curCluster === "prod" ? "prod-eks-us-east-1" : "orbstack-local";
    var out = document.getElementById("consoleOut");

    if (act === "logs") {
      out.innerHTML = "<span style='color:var(--k-cyan)'>$ kubectl logs --context " + ctxName + " -n checkout " + pod.name + "</span>\n" +
        (pod.status === "Running"
          ? "2027-03-14T09:42:11Z INFO grpc.server listening addr=\":50051\" tls=mtls\n2027-03-14T09:42:12Z INFO healthz.probe status=SERVING rtt_ms=0.4"
          : "2027-03-14T09:42:08Z ERROR db.pool connect failed host=\"rds-ro.prod.internal:5432\" err=\"context deadline exceeded (2000ms)\"\npanic: upstream datastore unreachable during readiness gate");
    } else if (act === "shell") {
      out.innerHTML = pod.distroless
        ? "<span style='color:var(--k-err)'>&#10007; OCI runtime exec failed: executable file \"/bin/sh\" not found in $PATH (Distroless image!)</span>\n" +
          "<span style='color:var(--k-warn)'>Tip: Press [Shift-D] to trigger plugins.yaml -&gt; ephemeral nicolaka/netshoot container!</span>"
        : "<span style='color:var(--k-ok)'>$ kubectl exec -it " + pod.name + " -- /bin/sh</span>\n/app # ps aux &amp;&amp; nc -zv pg.orb.local 5432 -&gt; open";
    } else if (act === "netshoot") {
      if (curCluster === "prod") {
        out.innerHTML = "<span style='color:var(--k-warn)'>[k9s readOnly=true] Mutating Pod ephemeralContainers spec blocked in Read-Only mode.</span>\n" +
          "Run explicit break-glass CLI in dedicated audit pane if authorized:\n" +
          "kubectl debug -it --context prod-eks-us-east-1 -n checkout " + pod.name + " --image=nicolaka/netshoot:v0.13";
      } else {
        out.innerHTML = "<span style='color:var(--k-ok)'>$ kubectl debug -it -n checkout " + pod.name + " --image=nicolaka/netshoot:v0.13 --share-processes</span>\n" +
          "Targeting pod process namespace... attached debugger-8xk2!\n" +
          "netshoot:~# ss -tlpn &amp;&amp; grpcurl -plaintext localhost:50051 grpc.health.v1.Health/Check -&gt; SERVING";
      }
    } else if (act === "stern") {
      out.innerHTML = "<span style='color:var(--k-cyan)'>$ stern --tail 120 ledger-api -n checkout --context " + ctxName + "</span>\n" +
        "<span style='color:#3fb950'>+ ledger-api-x2k9p</span> | INFO POST /v1/orders 201 duration_ms=11.4\n" +
        "<span style='color:#f85149'>+ ledger-api-m8q4v</span> | WARN retrying RDS replica handshake (attempt 3/3)";
    } else if (act === "decode") {
      out.innerHTML = "<span style='color:var(--k-cyan)'>$ kubectl get secret ledger-db-credentials -o json | jq -r '.data | map_values(@base64d)'</span>\n" +
        "{\n  \"PGHOST\": \"rds-ro.prod.internal\",\n  \"PGUSER\": \"ledger_readonly\",\n  \"DSN_OPTS\": \"sslmode=verify-full&statement_timeout=10000\"\n}";
    } else if (act === "delete") {
      out.innerHTML = curCluster === "prod"
        ? "<span style='color:var(--k-err);font-weight:700'>&#128721; BLOCKED BY K9S PROD FIREWALL (readOnly: true in clusters/.../prod-eks/config.yaml)!</span>\n" +
          "Zero packets sent to Kubernetes API server. Pane 1 (orbstack-local) remains completely unaffected thanks to kubie."
        : "<span style='color:var(--k-ok)'>Deleted pod/" + pod.name + " in orbstack-local [ns:checkout]; ReplicaSet spawning replacement...</span>";
    }
  }

  document.getElementById("btnDev").addEventListener("click", function() { curCluster = "dev"; applySkin(); runAction("logs"); });
  document.getElementById("btnProd").addEventListener("click", function() { curCluster = "prod"; applySkin(); runAction("delete"); });

  document.querySelectorAll(".v-tab").forEach(function(btn) {
    btn.addEventListener("click", function() {
      document.querySelectorAll(".v-tab").forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      curView = btn.getAttribute("data-view");
      applySkin();
      renderTable();
    });
  });

  document.querySelectorAll(".act-btn").forEach(function(btn) {
    btn.addEventListener("click", function() { runAction(btn.getAttribute("data-act")); });
  });

  applySkin();
  renderTable();
  runAction("logs");
})();
</script>
</body>
</html>
```
