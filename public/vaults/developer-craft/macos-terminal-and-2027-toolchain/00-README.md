# The 2027 macOS & Native CLI Stack: Sub-50ms Cognitive Flow

Between 2020 and 2027, the daily developer environment on Apple Silicon underwent a foundational systems rewrite. Interpreted CLI wrappers, Electron terminal emulators, single-threaded AST linters, cloud-synced API suites, and static-RAM Linux hypervisors were systematically replaced by ahead-of-time (AOT) compiled binaries and native workbenches written in **Zig**, **Rust**, **Go**, **LuaJIT**, and **Swift** (`Ghostty`, `Neovim 0.11+`, `Zed`, `uv`, `ruff`, `ty`, `tsgo`, `oxlint`, `Rolldown`, `OrbStack`, `AeroSpace`, `Atuin`, `DuckDB`, `k9s`, `xh`, `hurl`).

This guide documents the architecture, configuration, and failure modes of a zero-friction macOS workstation engineered around one invariant: **every interactive local action must complete below the $50\,\text{ms}$ human perceptual immediacy threshold**.

---

## 1. The Physics of Developer Latency & Flow Preservation

Human-computer interaction research (Card, Robertson, Doherty) establishes three perceptual regimes that govern cognitive load during programming:

| Perceptual Regime | Latency Bound ($\tau$) | Neurological & Workflow Consequence |
| :--- | :--- | :--- |
| **Immediate Physical Coupling** | $\tau \le 50\,\text{ms}$ | Brain perceives keystroke-to-feedback as a direct physical tool extension (shell prompt, window focus, fuzzy jump). |
| **Unbroken Working-Memory Flow** | $50\,\text{ms} < \tau \le 200\,\text{ms}$ | Perceived as instantaneous software response; short-term phonological/spatial working memory remains intact. |
| **Micro-Distraction & Context Loss** | $\tau > 1{,}000\,\text{ms}$ | Attention detaches from the AST mental model; triggers tab-switching, Slack checks, and $15\text{--}45\,\text{s}$ recovery cost. |

### Cold-Start Execution Cost Model

Why did legacy Python and Node.js CLIs fail the $50\,\text{ms}$ budget even on M3/M4 Max silicon? Total wall-clock latency $T_{\text{cmd}}$ of a developer CLI invocation decomposes into four terms:

$$
T_{\text{cmd}} = T_{\text{spawn}} + N_{\text{mod}} \cdot \bar{t}_{\text{stat+parse}} + T_{\text{VM/JIT}} + \frac{W_{\text{bytes}}}{P_{\text{cores}} \cdot \eta_{\text{cache}} \cdot B_{\text{SIMD}}}
$$

1. **Process & Linker Init ($T_{\text{spawn}}$)**: `posix_spawn` + macOS `dyld` shared cache resolution takes $\sim 1.8\,\text{ms}$ for a statically linked Rust/Zig Mach-O binary.
2. **Module Graph Discovery ($N_{\text{mod}} \cdot \bar{t}_{\text{stat+parse}}$)**: Invoking `mypy` or `eslint` triggers $800\text{--}4{,}500$ `stat64`/`open` syscalls across `site-packages` or `node_modules` before user code is even opened, burning $180\text{--}750\,\text{ms}$ in VFS metadata traversal.
3. **Interpreter / JIT Warmup ($T_{\text{VM/JIT}}$)**: V8 bytecode compilation and tier-up (`Sparkplug` $\to$ `Maglev` $\to$ `TurboFan`) only amortize over long-lived servers—for short-lived CLI runs, JIT compilation costs more CPU cycles than the work itself.
4. **Parallelism & Memory Layout ($P_{\text{cores}} \cdot \eta_{\text{cache}}$)**: CPython's GIL and JavaScript's single-threaded isolate strand $11\text{--}15$ Apple Silicon cores while pointer-chasing boxed heap objects (`PyObject`, V8 hidden classes) that thrash L1/L2 caches. Native tools (`ty`, `tsgo`, `oxlint`, `DuckDB`) pack arena-allocated AST nodes and columnar vectors contiguously in memory, scaling linearly across all P-cores.

> [!IMPORTANT]
> **Agentic Multiplier Effect in 2027**: Modern coding agents (`Claude Code`, background verification harnesses, git pre-push hooks) execute lint, typecheck, and test loops $40\text{--}150\times$ per session. Cutting `typecheck + lint + env sync` from $14.2\,\text{s}$ to $0.28\,\text{s}$ compresses a 20-iteration autonomous verification loop from **4.7 minutes of idle waiting** down to **5.6 seconds**.

---

## 2. The 2020 Legacy vs. 2027 Native Stack Matrix

| Workstation Layer | 2020 Legacy Default | 2027 Native Standard | Impl. Core | Typical Speedup / Footprint Delta |
| :--- | :--- | :--- | :--- | :--- |
| **Terminal Emulator** | iTerm2 / Hyper (Electron) | **Ghostty 1.x+** | Zig + Metal + AppKit | $120\,\text{Hz}$ locked, $< 2\,\text{ms}$ input-to-photon, native splits |
| **Remote / Agent Mux** | Unconfigured screen / raw SSH | **Tmux 3.5+ / Zellij 0.41+** | C / Rust + WASM | Persistent agent panes, OSC 52 clipboard, zero-lag `escape-time 0` |
| **Shell & History** | Oh-My-Zsh + `nvm` + `~/.zsh_history` | **Deferred Zsh + Atuin + zoxide** | Zsh `.zwc` + Rust SQLite | Prompt startup $620\,\text{ms} \to 14\,\text{ms}$; encrypted SQLite history |
| **macOS Windowing** | Dragging mice / SIP-disabled `yabai` | **AeroSpace + Raycast + Karabiner** | Swift `AXUIElement` + C++ | $0\,\text{ms}$ workspace switch with **SIP fully enabled** |
| **Python Toolchain** | `pyenv` + `pip` + `poetry` + `mypy` + `black` | **`uv` + `ruff` + `ty`** (Astral) | Rust + APFS `clonefile` | $10\text{--}100\times$ faster installs, lints, and incremental typechecks |
| **TS / Web / CSS** | `tsc` (JS) + `eslint` + `PostCSS` + `webpack` | **`tsgo` + `oxlint` + `Rolldown` + LightningCSS** | Go + Rust + `pnpm` | $10\times$ faster full typechecks; $100\times$ Rust CSS/AST pass |
| **Java 21–25 & Go** | Cold `mvn` + IDE-only debug + `tools.go` | **`mvnd` + `jbang` + Arthas TUI + Go 1.24 `tool`** | GraalVM + Bytecode + Go | $< 650\,\text{ms}$ warm JVM builds; 0-restart live `trace`/`tt` |
| **Containers & Linux** | Docker Desktop ($8\,\text{GB}$ static VM) | **OrbStack** | Swift + Dynamic Balloon VM | $2\,\text{s}$ boot, dynamic RAM release, zero-config `*.orb.local` HTTPS |
| **Local Data & SSH** | Local Postgres / pandas + raw `~/.ssh/id_rsa` | **DuckDB CLI + FIDO2 `ed25519-sk`** | C++ SIMD + Hardware Key | $5\,\text{GB/s}$ local Parquet SQL; non-extractable YubiKey/Touch ID SSH |
| **Code Editors & LSP** | 70-plugin global VS Code / legacy Vimscript | **Neovim 0.11+ + Scoped VS Code + Zed** | LuaJIT + Rust (`blink.cmp` / GPUI) | $< 18\,\text{ms}$ `nvim` cold start; $120\,\text{Hz}$ Metal UI; native `tsgo`/`ty` |
| **DB & Search Clients** | Heavy JVM GUIs / raw `curl` / plaintext `.env` | **TablePlus + `psql`/`pspg` + Elasticvue + `op`** | Swift + C + Rust/Tauri | Zero plaintext creds; $0\,\text{GB}$ Kibana JVM overhead; lock-safe SQL |
| **K8s, APIs & TUIs** | Cloud Postman + raw `kubectl` + global `kubectx` | **`k9s` + `kubie` + Bruno / Yaak + `hurl` + `lazygit`** | Go + Rust + Tauri | Per-PTY isolated `$KUBECONFIG`; Git-versioned `.bru` & `.hurl` specs |
| **Inner-Loop CLI** | Fragile `sed` + 5 tabs + browser CI logs | **`ast-grep` + `process-compose` + `mirrord` + `lnav`** | Rust + Go + C++ SQLite | AST-exact polyglot codemods; staging traffic mirror; SQL on logs |

---

## 3. Interactive Benchmark: 2020 Legacy vs. 2027 Native CLI Race Track

Use the Ghostty benchmark multiplexer below to run realistic side-by-side developer workflows across repository scales and inspect where process spawn, VFS discovery, and parallel execution time are spent.

```html preview title="Ghostty Benchmark Multiplexer — 2020 Legacy vs. 2027 Native CLI Race Track"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --term-bg: #0d1117;
    --term-chrome: #161b22;
    --term-pane: #090d13;
    --term-border: #283140;
    --term-fg: #e2e8f0;
    --term-dim: #7d899c;
    --term-green: #3fb950;
    --term-amber: #d29922;
    --term-red: #f85149;
    --term-cyan: #58a6ff;
  }
  html:not(.dark):not([data-theme="dark"]) {
    --term-bg: #11161f;
    --term-chrome: #1b2230;
    --term-pane: #0d121a;
    --term-border: #2e3a4d;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace;
    background: transparent;
    color: var(--docs-fg, #0f172a);
    padding: 6px;
  }
  .ghostty-win {
    background: var(--term-bg);
    color: var(--term-fg);
    border: 1px solid var(--term-border);
    border-radius: 11px;
    overflow: hidden;
    box-shadow: 0 14px 34px rgba(0, 0, 0, 0.34);
  }
  .titlebar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    background: var(--term-chrome);
    border-bottom: 1px solid var(--term-border);
    padding: 8px 12px;
    flex-wrap: wrap;
  }
  .traffic {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
  .dot.close { background: #ff5f57; border: 1px solid #e0443e; }
  .dot.min { background: #febc2e; border: 1px solid #d89e24; }
  .dot.max { background: #28c840; border: 1px solid #1aab29; }
  .win-title {
    font-size: 11.5px;
    color: var(--term-dim);
    letter-spacing: 0.02em;
  }
  .win-title strong { color: var(--term-fg); font-weight: 600; }
  .tabstrip {
    display: flex;
    background: #121720;
    border-bottom: 1px solid var(--term-border);
    overflow-x: auto;
  }
  .tab-btn {
    appearance: none;
    background: transparent;
    border: 0;
    border-right: 1px solid var(--term-border);
    color: var(--term-dim);
    font-family: inherit;
    font-size: 11.5px;
    padding: 7px 12px;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.15s, color 0.15s;
  }
  .tab-btn:hover { color: var(--term-fg); background: rgba(255,255,255,0.03); }
  .tab-btn.active {
    color: #ffffff;
    background: var(--term-bg);
    box-shadow: inset 0 2px 0 var(--docs-accent, #38bdf8);
  }
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--term-border);
    background: rgba(255, 255, 255, 0.015);
    flex-wrap: wrap;
    font-size: 11.5px;
  }
  .scale-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .scale-label { color: var(--term-dim); }
  .chip {
    background: #18202c;
    border: 1px solid var(--term-border);
    color: var(--term-dim);
    font-family: inherit;
    font-size: 11px;
    padding: 3px 8px;
    border-radius: 4px;
    cursor: pointer;
  }
  .chip.active {
    border-color: var(--docs-accent, #38bdf8);
    color: #fff;
    background: rgba(56, 189, 248, 0.14);
  }
  .run-btn {
    background: var(--docs-accent, #0ea5e9);
    color: #fff;
    border: 0;
    border-radius: 4px;
    padding: 5px 12px;
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .run-btn:hover { filter: brightness(1.08); }
  .split-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    border-bottom: 1px solid var(--term-border);
  }
  @media (max-width: 680px) {
    .split-grid { grid-template-columns: 1fr; }
  }
  .pane {
    padding: 12px;
    background: var(--term-pane);
  }
  .pane + .pane { border-left: 1px solid var(--term-border); }
  @media (max-width: 680px) {
    .pane + .pane { border-left: 0; border-top: 1px solid var(--term-border); }
  }
  .pane-hdr {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11px;
    color: var(--term-dim);
    margin-bottom: 8px;
    padding-bottom: 6px;
    border-bottom: 1px dashed var(--term-border);
  }
  .badge-legacy { color: var(--term-red); }
  .badge-native { color: var(--term-green); }
  .cmd-line {
    font-size: 11.5px;
    color: #cbd5e1;
    margin-bottom: 10px;
    word-break: break-all;
  }
  .prompt-sym { color: var(--docs-accent, #38bdf8); margin-right: 5px; }
  .track-wrap { margin-bottom: 10px; }
  .track-bar {
    height: 16px;
    background: #151c27;
    border: 1px solid var(--term-border);
    border-radius: 3px;
    overflow: hidden;
    display: flex;
  }
  .seg { height: 100%; transition: width 0.25s ease-out; }
  .seg-spawn { background: #6e7681; }
  .seg-vfs { background: #d29922; }
  .seg-exec { background: #f85149; }
  .seg-native { background: #3fb950; }
  .phase-list {
    margin-top: 8px;
    font-size: 11px;
    line-height: 1.65;
    color: var(--term-dim);
  }
  .phase-row { display: flex; justify-content: space-between; }
  .phase-val { color: var(--term-fg); }
  .status-ribbon {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    background: #121822;
    padding: 7px 12px;
    font-size: 11px;
    color: var(--term-dim);
  }
  .mode-pill {
    background: var(--docs-accent, #0ea5e9);
    color: #fff;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 2px;
    margin-right: 6px;
  }
  .speedup-hi { color: var(--term-green); font-weight: 700; }
</style>
</head>
<body>
<div class="ghostty-win">
  <div class="titlebar">
    <div class="traffic">
      <span class="dot close"></span>
      <span class="dot min"></span>
      <span class="dot max"></span>
    </div>
    <div class="win-title"><strong>ghostty 1.1</strong> &mdash; hyperfine-race &mdash; Apple M4 Pro (14P + Unified Memory)</div>
    <div class="win-title">120Hz Metal</div>
  </div>

  <div class="tabstrip" id="workloadTabs">
    <button class="tab-btn active" data-wl="python">[1] Python Sync + Check</button>
    <button class="tab-btn" data-wl="ts">[2] TypeScript Check + Lint</button>
    <button class="tab-btn" data-wl="container">[3] Linux VM + Compose Cold</button>
    <button class="tab-btn" data-wl="shell">[4] Interactive Shell + Search</button>
  </div>

  <div class="toolbar">
    <div class="scale-group">
      <span class="scale-label">repo_scale:</span>
      <button class="chip" data-scale="0">15k LOC (Service)</button>
      <button class="chip active" data-scale="1">140k LOC (Product)</button>
      <button class="chip" data-scale="2">650k LOC (Monorepo)</button>
    </div>
    <button class="run-btn" id="runRaceBtn">&#9654; Run hyperfine --warmup 3</button>
  </div>

  <div class="split-grid">
    <div class="pane">
      <div class="pane-hdr">
        <span>pane 0: legacy-2020 (interpreted / VM)</span>
        <span class="badge-legacy" id="legTotalBadge">-- ms</span>
      </div>
      <div class="cmd-line"><span class="prompt-sym">&#10095;</span><span id="legCmd"></span></div>
      <div class="track-wrap">
        <div class="track-bar" id="legBar"></div>
      </div>
      <div class="phase-list" id="legPhases"></div>
    </div>

    <div class="pane">
      <div class="pane-hdr">
        <span>pane 1: native-2027 (Zig / Rust / Go)</span>
        <span class="badge-native" id="natTotalBadge">-- ms</span>
      </div>
      <div class="cmd-line"><span class="prompt-sym">&#10095;</span><span id="natCmd"></span></div>
      <div class="track-wrap">
        <div class="track-bar" id="natBar"></div>
      </div>
      <div class="phase-list" id="natPhases"></div>
    </div>
  </div>

  <div class="status-ribbon">
    <div><span class="mode-pill">NORMAL</span><span>split:v | mux:ghostty | perceptual_gate: 50ms</span></div>
    <div id="summaryReadout"></div>
  </div>
</div>

<script>
(function() {
  var WORKLOADS = {
    python: {
      legCmd: "poetry install --sync && flake8 . && mypy src/",
      natCmd: "uv sync --frozen && ruff check . && ty check src/",
      scales: [
        { leg: [95, 420, 1850], nat: [3, 9, 28], runsPerDay: 45 },
        { leg: [110, 890, 6400], nat: [4, 18, 62], runsPerDay: 45 },
        { leg: [130, 1950, 21800], nat: [5, 41, 165], runsPerDay: 45 }
      ],
      labels: ["interpreter_boot", "vfs_pkg_resolve", "ast_typecheck"]
    },
    ts: {
      legCmd: "npx tsc --noEmit && npx eslint 'src/**/*.{ts,tsx}'",
      natCmd: "tsgo --noEmit && oxlint --type-aware src/",
      scales: [
        { leg: [140, 510, 2900], nat: [4, 14, 190], runsPerDay: 60 },
        { leg: [165, 1180, 14200], nat: [5, 29, 890], runsPerDay: 60 },
        { leg: [190, 2800, 51400], nat: [6, 68, 3450], runsPerDay: 60 }
      ],
      labels: ["node_v8_warmup", "node_modules_stat", "checker_lint_pass"]
    },
    container: {
      legCmd: "open -a Docker && docker compose up -d postgres redis",
      natCmd: "orb start && docker compose up -d postgres redis",
      scales: [
        { leg: [3200, 4800, 6900], nat: [280, 520, 940], runsPerDay: 8 },
        { leg: [3500, 5900, 8800], nat: [310, 640, 1180], runsPerDay: 8 },
        { leg: [3900, 7400, 12400], nat: [350, 810, 1590], runsPerDay: 8 }
      ],
      labels: ["vm_kernel_boot", "virtiofs_mount", "container_net_tls"]
    },
    shell: {
      legCmd: "zsh -i -c 'grep -rn \"AuthToken\" .'",
      natCmd: "zsh -i -c 'rg --hidden \"AuthToken\"'",
      scales: [
        { leg: [580, 110, 390], nat: [14, 3, 11], runsPerDay: 120 },
        { leg: [620, 240, 1680], nat: [14, 6, 31], runsPerDay: 120 },
        { leg: [650, 590, 7900], nat: [15, 14, 98], runsPerDay: 120 }
      ],
      labels: ["zsh_rc_init", "dir_walk_ignore", "simd_regex_scan"]
    }
  };

  var curWl = "python";
  var curScale = 1;
  var animTimer = null;

  function fmtMs(ms) {
    return ms >= 1000 ? (ms / 1000).toFixed(2) + " s" : Math.round(ms) + " ms";
  }

  function render(progress) {
    var w = WORKLOADS[curWl];
    var sc = w.scales[curScale];
    var legSum = sc.leg[0] + sc.leg[1] + sc.leg[2];
    var natSum = sc.nat[0] + sc.nat[1] + sc.nat[2];
    var maxMs = legSum;

    document.getElementById("legCmd").textContent = w.legCmd;
    document.getElementById("natCmd").textContent = w.natCmd;

    var legElapsed = Math.min(legSum, progress * legSum);
    var natElapsed = Math.min(natSum, progress * legSum);

    document.getElementById("legTotalBadge").textContent = fmtMs(legElapsed);
    document.getElementById("natTotalBadge").textContent =
      fmtMs(natElapsed) + (natSum <= 50 ? " [SUB-50MS FLOW]" : " [DONE]");

    var legBar = document.getElementById("legBar");
    legBar.innerHTML = "";
    var rem = legElapsed;
    var classes = ["seg-spawn", "seg-vfs", "seg-exec"];
    for (var i = 0; i < 3; i++) {
      var take = Math.max(0, Math.min(sc.leg[i], rem));
      rem -= take;
      var d = document.createElement("div");
      d.className = "seg " + classes[i];
      d.style.width = ((take / maxMs) * 100).toFixed(2) + "%";
      legBar.appendChild(d);
    }

    var natBar = document.getElementById("natBar");
    natBar.innerHTML = "";
    var natPct = Math.max(1.2, (natElapsed / maxMs) * 100);
    var nd = document.createElement("div");
    nd.className = "seg seg-native";
    nd.style.width = natPct.toFixed(2) + "%";
    natBar.appendChild(nd);

    var lp = document.getElementById("legPhases");
    var np = document.getElementById("natPhases");
    lp.innerHTML = "";
    np.innerHTML = "";
    for (var j = 0; j < 3; j++) {
      var r1 = document.createElement("div");
      r1.className = "phase-row";
      r1.innerHTML = "<span>" + w.labels[j] + "</span><span class='phase-val'>" + fmtMs(sc.leg[j]) + "</span>";
      lp.appendChild(r1);

      var r2 = document.createElement("div");
      r2.className = "phase-row";
      r2.innerHTML = "<span>" + w.labels[j] + "</span><span class='phase-val'>" + fmtMs(sc.nat[j]) + "</span>";
      np.appendChild(r2);
    }

    var speedup = (legSum / natSum).toFixed(1);
    var savedMinPerDay = (((legSum - natSum) * sc.runsPerDay) / 60000).toFixed(1);
    document.getElementById("summaryReadout").innerHTML =
      "speedup: <span class='speedup-hi'>" + speedup + "x faster</span> | saved/day (" +
      sc.runsPerDay + " runs): <span class='speedup-hi'>" + savedMinPerDay + " min</span>";
  }

  function runAnimation() {
    if (animTimer) clearInterval(animTimer);
    var step = 0;
    var totalSteps = 22;
    render(0.04);
    animTimer = setInterval(function() {
      step++;
      render(Math.min(1, step / totalSteps));
      if (step >= totalSteps) clearInterval(animTimer);
    }, 28);
  }

  var tabs = document.querySelectorAll("#workloadTabs .tab-btn");
  tabs.forEach(function(btn) {
    btn.addEventListener("click", function() {
      tabs.forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      curWl = btn.getAttribute("data-wl");
      runAnimation();
    });
  });

  var chips = document.querySelectorAll(".chip[data-scale]");
  chips.forEach(function(ch) {
    ch.addEventListener("click", function() {
      chips.forEach(function(c) { c.classList.remove("active"); });
      ch.classList.add("active");
      curScale = parseInt(ch.getAttribute("data-scale"), 10);
      runAnimation();
    });
  });

  document.getElementById("runRaceBtn").addEventListener("click", runAnimation);
  render(1);
})();
</script>
</body>
</html>
```

---

## 4. Complete Module Index

<doc-cards cols="2">
  <doc-card title="01 · Ghostty, Multiplexers & Sub-25ms Shell" icon="bolt" badge="Terminal & Shell" href="./01-GHOSTTY-TMUX-ZELLIJ-AND-MODERN-SHELL.md">

Zig + Metal GPU terminal internals, OSC 133/52 sequences, Tmux vs. Zellij for persistent remote/agent sessions, `zsh-defer` + `.zwc` wordcode compilation, Atuin SQLite history, and modern Unix pipelines (`rg`, `fd`, `fzf`, `delta`).

  </doc-card>
  <doc-card title="02 · AeroSpace, Karabiner, Raycast & Dotfiles" icon="cpu" badge="macOS Ergonomics" href="./02-MACOS-TILING-RAYCAST-KARABINER-AND-DOTFILES.md">

Instant i3-style tree tiling without disabling SIP, Karabiner-Elements dual-role `CapsLock` Hyper + home-row modifiers, Raycast programmable workflows, and GNU Stow + `Brewfile` vs. `nix-darwin` + Home Manager.

  </doc-card>
  <doc-card title="03 · Next-Gen Polyglot Tooling (Py, TS/CSS, Go, Java)" icon="rocket" badge="Build & Check" href="./03-NEXT-GEN-POLYGLOT-TOOLING-UV-TY-TSGO-OXC.md">

Astral's Python stack (`uv`, PEP 723 scripts, `ruff`, `ty`), Go-ported TypeScript 7 (`tsgo`), `oxlint` + `Rolldown` + Lightning CSS / Tailwind v4 Oxide, Go 1.24+ `tool` stanzas, and terminal-first Java 21–25 (`mvnd`, `jbang`, Arthas TUI).

  </doc-card>
  <doc-card title="04 · OrbStack, Split Proxies, FIDO2 SSH & DuckDB" icon="shield" badge="Infra & Data CLI" href="./04-ORBSTACK-LOCAL-PROXIES-SSH-AND-DATA-CLI.md">

Lightweight Apple Silicon Linux containers with `*.orb.local` TLS, Surge/sing-box TUN vs. `HTTP_PROXY` split-horizon routing without breaking gRPC/localhost, YubiKey `ed25519-sk` SSH keys, and vectorized local Parquet analytics with DuckDB.

  </doc-card>
  <doc-card title="05 · Neovim 0.11+, VS Code Profiles & Zed" icon="code" badge="Editor Triad" href="./05-NEOVIM-011-VSCODE-PROFILES-AND-ZED.md">

Compositional modal AST grammar, Neovim 0.11+ native `vim.lsp.config` + `blink.cmp` + `oil.nvim` + `flash.nvim`, latency-tuned VS Code language profiles & high-ROI extensions (`vscode-neovim`, `tsgo`, `ty`, Error Lens), and $120\,\text{Hz}$ Zed GPUI pairing.

  </doc-card>
  <doc-card title="06 · PostgreSQL, Elasticsearch, Redis & Secrets" icon="chart" badge="Data Workbench" href="./06-POSTGRESQL-ELASTICSEARCH-AND-DATA-CLIENTS.md">

Biometric zero-plaintext `1Password CLI` (`op run`) + SSH/K8s bastion tunnels, TablePlus vs. DataGrip vs. weaponized `~/.psqlrc` + `pspg`, lightweight OrbStack Elasticsearch with Elasticvue & `xh`+`jq` DSL pipelines, and Redis/Redpanda TUIs.

  </doc-card>
  <doc-card title="07 · k9s, Git-Native API Clients & Daily Craft" icon="globe" badge="K8s & Force Multipliers" href="./07-K9S-API-CLIENTS-AND-FORCE-MULTIPLIERS.md">

Per-shell isolated `kubie` contexts, production-hardened `k9s` skins & custom `stern`/`netshoot` plugins, Git-versioned API & gRPC testing (`Bruno`, `Yaak`, `xh`, `hurl`, `grpcurl`, Proxyman), `lazygit`, `yazi`, `mise`, and native Swift macOS utilities.

  </doc-card>
  <doc-card title="08 · Terminal Inner Loop: ast-grep, gh & mirrord" icon="sparkles" badge="CLI-Agent Isomorphism" href="./08-TERMINAL-INNER-LOOP-AST-GREP-GH-AND-PROCESS-COMPOSE.md">

CLI-Agent isomorphism math, Tree-sitter polyglot refactoring (`ast-grep`), bare-metal full-stack orchestration (`process-compose` + `watchexec` + `mirrord` staging traffic bridge), `gh-dash` + `gh run view --log-failed`, `lnav` log SQL, and headless Playwright UI checks.

  </doc-card>
</doc-cards>

---

## 5. Incremental Migration Playbook (Zero Downtime)

Attempting to swap your shell, window manager, keyboard layers, nix store, and build tools on the same Monday morning guarantees muscle-memory paralysis. Roll out the 2027 stack in five isolated phases:

<doc-steps>
  <doc-step title="Phase 1: Drop-In Native CLI Replacements (30 Minutes, Zero Risk)">

Install `uv`, `ruff`, `ty`, `ripgrep`, `fd`, `fzf`, `zoxide`, `jq`, `yq`, and `duckdb` via Homebrew. Alias or wire them into `Makefile`/`Justfile` targets alongside existing CI scripts so local feedback drops below $100\,\text{ms}$ immediately without altering team lockfiles until verified.

  </doc-step>
  <doc-step title="Phase 2: Ghostty + Sub-25ms Zsh + Atuin (1 Hour)">

Move terminal sessions to Ghostty (`~/.config/ghostty/config`), audit `.zshrc` with `zprof`, replace synchronous `nvm`/`conda` hooks with `fnm --use-on-cd` and `uv`, and import `~/.zsh_history` into local-only encrypted Atuin SQLite storage.

  </doc-step>
  <doc-step title="Phase 3: Karabiner CapsLock-Hyper + AeroSpace Workspaces (Weekend)">

Bind `CapsLock` tap to `Escape` and hold to `Hyper` (`Cmd+Ctrl+Opt+Shift`) first. Once chord navigation is automatic, enable AeroSpace with four fixed workspaces (`1:term`, `2:code`, `3:web`, `4:comms`) to eliminate `Cmd+Tab` cycling.

  </doc-step>
  <doc-step title="Phase 4: OrbStack + Split-Horizon Proxy + FIDO2 Hardware SSH">

Migrate Docker Desktop volumes into OrbStack (`orb migrate docker`), configure `NO_PROXY` and `/etc/resolver` split DNS so VPN/TUN proxies never hijack `.orb.local` or gRPC, and generate resident `ed25519-sk` hardware keys on primary + backup YubiKeys.

  </doc-step>
  <doc-step title="Phase 5: Modal Editor Triad + Zero-Plaintext Data & Isolated K8s Stack">

Split bloated global VS Code plugins into language-scoped Profiles backed by `vscode-neovim` while adopting Neovim 0.11+ (`vim.lsp.config` + `blink.cmp` + `oil.nvim`) for terminal/SSH surgery. Replace plaintext `.env` DB credentials and cloud Postman workspaces with `op run`, `~/.psqlrc` + TablePlus, Elasticvue + `xh`, `.bru`/`.hurl` specs, and `kubie`-isolated `k9s`.

  </doc-step>
</doc-steps>
