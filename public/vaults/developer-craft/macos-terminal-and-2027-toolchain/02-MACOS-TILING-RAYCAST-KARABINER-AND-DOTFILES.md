# AeroSpace Tiling, Raycast, Karabiner HID Layers & Dotfiles

Out-of-the-box macOS window management optimizes for trackpad gestures at the expense of deterministic spatial memory: `Cmd+Tab` cycles applications rather than windows, Mission Control Spaces lock input behind a $450\,\text{ms}$ spring animation, and `CapsLock` occupies prime home-row real estate doing nothing. This chapter builds a **zero-animation, keyboard-driven macOS desktop** without disabling System Integrity Protection (SIP).

---

## 1. AeroSpace: Instant Tree Tiling Without Disabling SIP

Historically, tiling on macOS meant **yabai**, which required booting into Apple Silicon Recovery OS to weaken **System Integrity Protection (SIP)** and inject a Mach scripting addition into `Dock.app`. On corporate MDM fleets and modern macOS releases, disabling SIP is non-viable: it breaks Apple Pay, iOS/visionOS apps, Passkey attestation, and silently breaks on minor macOS point updates.

**AeroSpace** solves macOS tiling cleanly in user space via two architectural insights:
1. **Virtual Workspaces Without Mission Control**: Instead of creating native macOS Spaces (which cannot be switched instantaneously without private Dock APIs), AeroSpace keeps a *single* macOS Space per monitor and emulates workspaces `1..9` by moving inactive workspace windows to a $1\,\text{px}$ off-screen anchor at the bottom-right monitor corner via `AXUIElementSetAttributeValue`. Switching workspaces takes **$< 2\,\text{ms}$** with zero animation.
2. **Strict i3-Style Normalized Tree**: Windows live in an $n$-ary tree of alternating `h_tiles` / `v_tiles` or stacked `h_accordion` / `v_accordion` containers. Enabling `enable-normalization-flatten-containers = true` guarantees predictable tree depth so you never get trapped in nested invisible splits.

```toml
# ~/.aerospace.toml — Production Zero-Animation Tiling Config
start-at-login = true
enable-normalization-flatten-containers = true
enable-normalization-opposite-orientation-for-nested-containers = true
accordion-padding = 28
default-root-container-layout = 'tiles'
default-root-container-orientation = 'auto'

[gaps]
inner.horizontal = 8
inner.vertical = 8
outer.left = 8
outer.bottom = 8
outer.top = 8
outer.right = 8

[mode.main.binding]
# Hyper = Cmd+Ctrl+Alt+Shift (synthesized by Karabiner when holding CapsLock)
cmd-ctrl-alt-shift-h = 'focus left'
cmd-ctrl-alt-shift-j = 'focus down'
cmd-ctrl-alt-shift-k = 'focus up'
cmd-ctrl-alt-shift-l = 'focus right'

cmd-ctrl-alt-shift-1 = 'workspace 1'   # 1: Ghostty Terminal
cmd-ctrl-alt-shift-2 = 'workspace 2'   # 2: Editor / IDE
cmd-ctrl-alt-shift-3 = 'workspace 3'   # 3: Browser / Docs
cmd-ctrl-alt-shift-4 = 'workspace 4'   # 4: Slack / Linear / Mail

cmd-ctrl-alt-shift-slash = 'layout tiles horizontal vertical'
cmd-ctrl-alt-shift-comma = 'layout accordion horizontal vertical'
cmd-ctrl-alt-shift-f     = 'fullscreen'
cmd-ctrl-alt-shift-semicolon = 'mode service'

[mode.service.binding]
esc = ['reload-config', 'mode main']
r   = ['flatten-workspace-tree', 'mode main']
f   = ['layout floating tiling', 'mode main']

# Float transient macOS dialogs, 1Password prompts, and Picture-in-Picture
[[on-window-detected]]
if.app-id = 'com.1password.1password'
run = 'layout floating'
```

> [!TIP]
> **macOS System Settings Prerequisite**: Disable *System Settings $\to$ Desktop & Dock $\to$ Displays have separate Spaces* only if you want spanned workspaces; keep it **enabled** (AeroSpace recommended default) combined with *Group windows by application = ON* so Exposé never scrambles off-screen parked windows.

---

## 2. Karabiner-Elements HID Pipeline & Rollover Timing Math

**Karabiner-Elements** intercepts raw USB/Bluetooth HID usages inside a DriverKit virtual HID keyboard (`karabiner_grabber`) *before* macOS WindowServer dispatches `NSEvent` keystrokes. Two layer transformations eliminate hand contortions:

1. **Dual-Role `CapsLock` (`Escape` on Tap / `Hyper` on Hold)**: Tapping `CapsLock` alone ($< 180\,\text{ms}$) emits `escape` for Vim/Tmux/Raycast; holding `CapsLock` with any other key synthesizes `Hyper` (`left_command + left_control + left_option + left_shift`), creating a **collision-free 36-key namespace** that never clashes with macOS or browser shortcuts.
2. **Bilateral Home-Row Mods (`A S D F` / `J K L ;`)**: Maps home-row keys to `Ctrl / Opt / Cmd / Shift` when held. Fast prose typists (>100 WPM) roll adjacent keys (`d` + `f` or `s` + `t`) with key-down overlap $\Delta t_{\text{roll}} \in [25, 75]\,\text{ms}$. Without bilateral filtering and hold thresholds, fast typing accidentally fires `Cmd+T` (new tab)!

To suppress rollover misfires while keeping deliberate chords snappy, tune the hold threshold $\theta_{\text{hold}}$ and alone timeout $\theta_{\text{alone}}$ such that:

$$
\max(\Delta t_{\text{roll}}) < \theta_{\text{hold}} \le 190\,\text{ms} \quad \text{and} \quad P(\text{misfire}) \to 0 \text{ via opposite-hand chord gating}
$$

---

## 3. Raycast as the Programmable macOS Command Bus

Replace Spotlight (`Cmd+Space` unbound in System Settings) with **Raycast** as a unified keyboard bus:
- **Encrypted Clipboard History (`Hyper+V`)**: Stores 30 days of text, hex colors, and screenshots locally with automatic exclusion rules for `com.1password.1password` and Keychain Access (`ConcealedType` pasteboard marker).
- **Script Commands & Quicklinks**: Drop executable PEP 723 `uv run --script` or bash scripts into `~/.config/raycast/scripts/` with `# @raycast.mode silent` metadata headers—turning PR lookups, localhost port killers (`lsof -ti :3000 | xargs kill -9`), and JWT decoders into $10\,\text{ms}$ fuzzy actions.

---

## 4. Dotfiles Reproducibility: Stow + Brewfile vs. nix-darwin

Every engineer eventually faces a clean-wiped MacBook replacement. In 2027, two declarative strategies dominate:

<doc-tabs>
  <doc-tab title="Pragmatic: GNU Stow + Brewfile (15-Min Setup)">

Symlinks `~/dotfiles/<pkg>/.config/...` directly into `$HOME` with zero read-only store indirection—meaning GUI apps that mutate their own config files never break symlinks.

```zsh
# ~/dotfiles/bootstrap.sh — Idempotent Fresh Mac Provisioning
xcode-select --install 2>/dev/null || true
brew bundle --file="$HOME/dotfiles/Brewfile" --no-lock

# Symlink modular packages cleanly into $HOME
cd "$HOME/dotfiles" && stow --restow ghostty zsh aerospace karabiner git

# Deterministic macOS keyboard repeat rates (bypass slow System Settings slider limits!)
defaults write -g InitialKeyRepeat -int 12     # 180ms delay before repeat starts
defaults write -g KeyRepeat -int 1             # 15ms per repeat tick (blazing cursor motion)
defaults write -g ApplePressAndHoldEnabled -bool false
```

  </doc-tab>
  <doc-tab title="Hermetic: nix-darwin + Home Manager Flake">

Pins exact binary hashes across macOS (`aarch64-darwin`) and Linux (`x86_64-linux`) devboxes via `flake.lock`, with atomic `darwin-rebuild switch --flake .` rollbacks.

```nix
# ~/dotfiles/flake.nix (excerpt)
{
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    nix-darwin = { url = "github:LnL7/nix-darwin"; inputs.nixpkgs.follows = "nixpkgs"; };
    home-manager = { url = "github:nix-community/home-manager"; inputs.nixpkgs.follows = "nixpkgs"; };
  };
  outputs = { self, nixpkgs, nix-darwin, home-manager }: {
    darwinConfigurations."m4-workstation" = nix-darwin.lib.darwinSystem {
      system = "aarch64-darwin";
      modules = [ ./darwin.nix home-manager.darwinModules.home-manager ];
    };
  };
}
```

> **macOS Point-Update Gotcha**: Major/minor macOS upgrades overwrite `/etc/zshrc`, stripping the `/nix/var/nix/profiles/default/etc/profile.d/nix-daemon.sh` hook. Re-run `sudo darwin-rebuild switch --flake ~/dotfiles` from `/run/current-system/sw/bin` immediately after OS upgrades.

  </doc-tab>
</doc-tabs>

---

## 5. Interactive 65% Mechanical Keyboard Layer Explorer & AeroSpace Preview

Switch HID layers (`CapsLock Hyper`, `Home-Row Mods`, `AeroSpace Service`) to illuminate bound keycaps on the sculpted 65% mechanical keyboard, and **click illuminated keycaps** (`1–4`, `H/J/K/L`, `/`, `,`, `F`) to drive the live AeroSpace window tree above.

```html preview title="65% Mechanical Keyboard HID Layer Explorer & Live AeroSpace Tiling Preview"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --desk-bg: #0c1118;
    --desk-chrome: #161d28;
    --desk-border: #293548;
    --desk-fg: #e2e8f0;
    --desk-dim: #7f8ea3;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace;
    background: transparent;
    padding: 6px;
    color: var(--desk-fg);
  }
  .shell-frame {
    background: var(--desk-bg);
    border: 1px solid var(--desk-border);
    border-radius: 11px;
    overflow: hidden;
    box-shadow: 0 14px 32px rgba(0,0,0,0.34);
  }
  .macos-menubar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    background: var(--desk-chrome);
    border-bottom: 1px solid var(--desk-border);
    font-size: 11px;
    flex-wrap: wrap;
    gap: 8px;
  }
  .ws-pills { display: flex; gap: 5px; align-items: center; }
  .ws-pill {
    padding: 2px 7px;
    border-radius: 3px;
    background: #111722;
    border: 1px solid var(--desk-border);
    color: var(--desk-dim);
    cursor: pointer;
    font-size: 10.5px;
  }
  .ws-pill.active {
    background: var(--docs-accent, #0ea5e9);
    border-color: var(--docs-accent, #0ea5e9);
    color: #fff;
    font-weight: 700;
  }
  .desktop-stage {
    height: 150px;
    padding: 8px;
    background: radial-gradient(circle at 20% 20%, rgba(56,189,248,0.09), #090d14 72%);
    border-bottom: 1px solid var(--desk-border);
    display: flex;
    gap: 7px;
  }
  .tile-win {
    flex: 1;
    background: #111824;
    border: 1px solid #2b384e;
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    transition: all 0.12s ease;
    cursor: pointer;
  }
  .tile-win.focused {
    border-color: var(--docs-accent, #38bdf8);
    box-shadow: 0 0 0 1px var(--docs-accent, #38bdf8);
  }
  .tile-hdr {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 4px 7px;
    background: #182131;
    border-bottom: 1px solid #263246;
    font-size: 10px;
    color: var(--desk-dim);
  }
  .mini-dot { width: 7px; height: 7px; border-radius: 50%; }
  .tile-body {
    padding: 7px 8px;
    font-size: 10.5px;
    color: #cbd5e1;
    line-height: 1.45;
    flex: 1;
  }
  .layer-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 7px 12px;
    background: #121822;
    border-bottom: 1px solid var(--desk-border);
    flex-wrap: wrap;
    gap: 6px;
  }
  .layer-btns { display: flex; gap: 5px; flex-wrap: wrap; }
  .l-btn {
    background: #192231;
    color: var(--desk-dim);
    border: 1px solid var(--desk-border);
    border-radius: 4px;
    padding: 4px 8px;
    font-family: inherit;
    font-size: 10.5px;
    cursor: pointer;
  }
  .l-btn.active {
    border-color: var(--docs-accent, #38bdf8);
    color: #fff;
    background: rgba(56,189,248,0.16);
  }
  .kbd-wrap {
    padding: 10px 10px 8px;
    background: #0d121a;
    border-bottom: 1px solid var(--desk-border);
  }
  svg.kbd { width: 100%; height: auto; display: block; user-select: none; }
  .key-group { cursor: pointer; }
  .key-outer { fill: #1a2230; stroke: #2c394e; stroke-width: 1; }
  .key-top { fill: #232d3f; stroke: #33425a; stroke-width: 0.8; transition: fill 0.12s, stroke 0.12s; }
  .key-group:hover .key-top { stroke: #94a3b8; }
  .key-group.hl-mod .key-top { fill: #1d4ed8; stroke: #60a5fa; }
  .key-group.hl-nav .key-top { fill: #0f5132; stroke: #3fb950; }
  .key-group.hl-ws .key-top  { fill: #0c4a6e; stroke: var(--docs-accent, #38bdf8); }
  .key-group.hl-act .key-top { fill: #5c3c09; stroke: #e3b341; }
  .key-lbl { fill: #e2e8f0; font-size: 9.5px; font-weight: 600; pointer-events: none; }
  .key-sub { fill: #93c5fd; font-size: 7.5px; pointer-events: none; }
  .trace-ribbon {
    display: flex;
    justify-content: space-between;
    padding: 6px 12px;
    font-size: 10.5px;
    background: #131a25;
    color: var(--desk-dim);
    flex-wrap: wrap;
    gap: 6px;
  }
</style>
</head>
<body>
<div class="shell-frame">
  <div class="macos-menubar">
    <div class="ws-pills" id="wsBar"></div>
    <div id="layoutIndicator" style="color:var(--desk-dim)">layout: h_tiles | SIP: enabled | anim: 0ms</div>
  </div>

  <div class="desktop-stage" id="desktopStage"></div>

  <div class="layer-bar">
    <div class="layer-btns" id="layerBtns">
      <button class="l-btn" data-layer="base">Layer 0: Base ANSI</button>
      <button class="l-btn active" data-layer="hyper">Layer 1: CapsLock Hyper (Held)</button>
      <button class="l-btn" data-layer="hrm">Layer 2: Home-Row Mods</button>
      <button class="l-btn" data-layer="service">Layer 3: AeroSpace Service (;)</button>
    </div>
    <span style="font-size:10.5px;color:var(--desk-dim)">Click highlighted keycaps to execute</span>
  </div>

  <div class="kbd-wrap">
    <svg class="kbd" id="kbdSvg" viewBox="0 0 656 218"></svg>
  </div>

  <div class="trace-ribbon">
    <div id="hidTrace">HID trace: CapsLock(hold) -&gt; Hyper [Cmd+Ctrl+Opt+Shift] armed</div>
    <div style="color:#3fb950">AXUIElement latency: 0.9ms</div>
  </div>
</div>

<script>
(function() {
  var WORKSPACES = {
    1: [
      { app: "Ghostty — zsh (uv/ty)", body: "❯ uv run pytest -n auto\n42 passed in 0.19s (APFS clonefile)" },
      { app: "Ghostty — claude-agent", body: "❯ tsgo --noEmit && oxlint\n0 errors across 312 files (410ms)" }
    ],
    2: [
      { app: "Cursor / Zed — vaults.ts", body: "export async function loadVault() {\n  // Tree-tiled 50/50 split\n}" },
      { app: "Ghostty — git delta", body: "Δ src/router.ts  +14 -3\nzdiff3 conflict-free hunk" }
    ],
    3: [
      { app: "Arc / Safari — localhost:3000", body: "https://api.project.orb.local\nHTTP/2 200 OK (TLS Validated)" },
      { app: "Dash / Docs — Zig & Rust", body: "std.Io.poll | tokio::select!\nSub-50ms reference pane" }
    ],
    4: [
      { app: "Slack — #eng-infra", body: "[Thread] Migrated CI from mypy to ty:\nPR gate dropped 6m -> 11s" }
    ]
  };

  var curWs = 1;
  var focusedIdx = 0;
  var modeLayout = "tiles"; // tiles | accordion | fullscreen
  var curLayer = "hyper";

  var ROWS = [
    [
      { k: "Esc", w: 1 }, { k: "1", w: 1 }, { k: "2", w: 1 }, { k: "3", w: 1 }, { k: "4", w: 1 },
      { k: "5", w: 1 }, { k: "6", w: 1 }, { k: "7", w: 1 }, { k: "8", w: 1 }, { k: "9", w: 1 },
      { k: "0", w: 1 }, { k: "-", w: 1 }, { k: "=", w: 1 }, { k: "Bksp", w: 2 }, { k: "~", w: 1 }
    ],
    [
      { k: "Tab", w: 1.5 }, { k: "Q", w: 1 }, { k: "W", w: 1 }, { k: "E", w: 1 }, { k: "R", w: 1 },
      { k: "T", w: 1 }, { k: "Y", w: 1 }, { k: "U", w: 1 }, { k: "I", w: 1 }, { k: "O", w: 1 },
      { k: "P", w: 1 }, { k: "[", w: 1 }, { k: "]", w: 1 }, { k: "\\", w: 1.5 }, { k: "Del", w: 1 }
    ],
    [
      { k: "Caps", w: 1.75 }, { k: "A", w: 1 }, { k: "S", w: 1 }, { k: "D", w: 1 }, { k: "F", w: 1, home: true },
      { k: "G", w: 1 }, { k: "H", w: 1 }, { k: "J", w: 1, home: true }, { k: "K", w: 1 }, { k: "L", w: 1 },
      { k: ";", w: 1 }, { k: "'", w: 1 }, { k: "Enter", w: 2.25 }, { k: "PgUp", w: 1 }
    ],
    [
      { k: "Shift", w: 2.25 }, { k: "Z", w: 1 }, { k: "X", w: 1 }, { k: "C", w: 1 }, { k: "V", w: 1 },
      { k: "B", w: 1 }, { k: "N", w: 1 }, { k: "M", w: 1 }, { k: ",", w: 1 }, { k: ".", w: 1 },
      { k: "/", w: 1 }, { k: "RShift", w: 1.75 }, { k: "Up", w: 1 }, { k: "PgDn", w: 1 }
    ],
    [
      { k: "Ctrl", w: 1.25 }, { k: "Opt", w: 1.25 }, { k: "Cmd", w: 1.25 }, { k: "Space", w: 6.25 },
      { k: "RCmd", w: 1 }, { k: "Fn", w: 1 }, { k: "Left", w: 1 }, { k: "Down", w: 1 }, { k: "Right", w: 1 }
    ]
  ];

  var LAYER_MAP = {
    base: {
      "Caps": { cls: "hl-mod", sub: "Tap:Esc", msg: "Tap <180ms -> Escape | Hold -> Hyper" },
      "Space": { cls: "hl-ws", sub: "Cmd:Ray", msg: "Cmd+Space -> Raycast Launcher (8ms)" }
    },
    hyper: {
      "Caps": { cls: "hl-mod", sub: "HYPER", msg: "CapsLock Held -> Cmd+Ctrl+Opt+Shift" },
      "1": { cls: "hl-ws", sub: "WS 1", ws: 1, msg: "aerospace workspace 1 (Ghostty)" },
      "2": { cls: "hl-ws", sub: "WS 2", ws: 2, msg: "aerospace workspace 2 (Code)" },
      "3": { cls: "hl-ws", sub: "WS 3", ws: 3, msg: "aerospace workspace 3 (Web)" },
      "4": { cls: "hl-ws", sub: "WS 4", ws: 4, msg: "aerospace workspace 4 (Comms)" },
      "H": { cls: "hl-nav", sub: "Foc ←", nav: -1, msg: "aerospace focus left" },
      "J": { cls: "hl-nav", sub: "Foc ↓", nav: 1, msg: "aerospace focus down" },
      "K": { cls: "hl-nav", sub: "Foc ↑", nav: -1, msg: "aerospace focus up" },
      "L": { cls: "hl-nav", sub: "Foc →", nav: 1, msg: "aerospace focus right" },
      "/": { cls: "hl-act", sub: "Tiles", lay: "tiles", msg: "aerospace layout tiles horizontal" },
      ",": { cls: "hl-act", sub: "Accord", lay: "accordion", msg: "aerospace layout accordion" },
      "F": { cls: "hl-act", sub: "Full", lay: "fullscreen", msg: "aerospace fullscreen toggle" },
      ";": { cls: "hl-act", sub: "SvcMode", toLayer: "service", msg: "aerospace mode service" }
    },
    hrm: {
      "A": { cls: "hl-mod", sub: "L_Ctrl", msg: "Hold >=175ms -> Left Control (bilateral)" },
      "S": { cls: "hl-mod", sub: "L_Opt",  msg: "Hold >=175ms -> Left Option" },
      "D": { cls: "hl-mod", sub: "L_Cmd",  msg: "Hold >=165ms -> Left Command" },
      "F": { cls: "hl-mod", sub: "L_Shft", msg: "Hold >=150ms -> Left Shift" },
      "J": { cls: "hl-mod", sub: "R_Shft", msg: "Hold >=150ms -> Right Shift" },
      "K": { cls: "hl-mod", sub: "R_Cmd",  msg: "Hold >=165ms -> Right Command" },
      "L": { cls: "hl-mod", sub: "R_Opt",  msg: "Hold >=175ms -> Right Option" },
      ";": { cls: "hl-mod", sub: "R_Ctrl", msg: "Hold >=175ms -> Right Control" }
    },
    service: {
      "Esc": { cls: "hl-mod", sub: "Reload", toLayer: "hyper", msg: "reload-config && mode main" },
      "R":   { cls: "hl-act", sub: "Flatten", lay: "tiles", msg: "flatten-workspace-tree -> h_tiles" },
      "F":   { cls: "hl-act", sub: "Float", lay: "accordion", msg: "toggle floating / accordion container" }
    }
  };

  function renderDesktop() {
    var wb = document.getElementById("wsBar");
    wb.innerHTML = "<span style='color:#94a3b8;font-weight:700;margin-right:4px'>AeroSpace</span>";
    var names = { 1: "1:term", 2: "2:code", 3: "3:web", 4: "4:comms" };
    [1, 2, 3, 4].forEach(function(n) {
      var s = document.createElement("span");
      s.className = "ws-pill" + (curWs === n ? " active" : "");
      s.textContent = names[n];
      s.addEventListener("click", function() { curWs = n; focusedIdx = 0; renderDesktop(); });
      wb.appendChild(s);
    });

    document.getElementById("layoutIndicator").textContent =
      "layout: " + modeLayout + " | SIP: enabled | switch: 0ms";

    var st = document.getElementById("desktopStage");
    st.innerHTML = "";
    st.style.flexDirection = modeLayout === "accordion" ? "column" : "row";

    var wins = WORKSPACES[curWs];
    wins.forEach(function(w, idx) {
      if (modeLayout === "fullscreen" && idx !== focusedIdx % wins.length) return;
      var el = document.createElement("div");
      var isFoc = idx === (focusedIdx % wins.length);
      el.className = "tile-win" + (isFoc ? " focused" : "");
      if (modeLayout === "accordion" && !isFoc) {
        el.style.flex = "0 0 26px";
      }
      el.innerHTML =
        "<div class='tile-hdr'>" +
        "<span class='mini-dot' style='background:#ff5f57'></span>" +
        "<span class='mini-dot' style='background:#febc2e'></span>" +
        "<span class='mini-dot' style='background:#28c840'></span>" +
        "<span style='margin-left:4px;color:" + (isFoc ? "#fff" : "#7f8ea3") + "'>" + w.app + "</span></div>" +
        "<pre class='tile-body'>" + w.body + "</pre>";
      el.addEventListener("click", function() { focusedIdx = idx; renderDesktop(); });
      st.appendChild(el);
    });
  }

  function renderKeyboard() {
    var svg = document.getElementById("kbdSvg");
    svg.innerHTML = "";
    var unit = 40;
    var gap = 4;
    var map = LAYER_MAP[curLayer] || {};

    ROWS.forEach(function(row, rIdx) {
      var x = 6;
      var y = 6 + rIdx * (unit + 1);
      row.forEach(function(key) {
        var w = key.w * unit + (key.w - 1) * 2 - gap;
        var h = unit - 3;
        var bind = map[key.k];
        var g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("class", "key-group" + (bind ? " " + bind.cls : ""));

        var outer = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        outer.setAttribute("class", "key-outer");
        outer.setAttribute("x", x);
        outer.setAttribute("y", y);
        outer.setAttribute("width", w);
        outer.setAttribute("height", h);
        outer.setAttribute("rx", 5);
        g.appendChild(outer);

        var top = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        top.setAttribute("class", "key-top");
        top.setAttribute("x", x + 3);
        top.setAttribute("y", y + 2);
        top.setAttribute("width", w - 6);
        top.setAttribute("height", h - 6);
        top.setAttribute("rx", 3.5);
        g.appendChild(top);

        var t1 = document.createElementNS("http://www.w3.org/2000/svg", "text");
        t1.setAttribute("class", "key-lbl");
        t1.setAttribute("x", x + 7);
        t1.setAttribute("y", y + 14);
        t1.textContent = key.k;
        g.appendChild(t1);

        if (bind && bind.sub) {
          var t2 = document.createElementNS("http://www.w3.org/2000/svg", "text");
          t2.setAttribute("class", "key-sub");
          t2.setAttribute("x", x + 6);
          t2.setAttribute("y", y + 27);
          t2.textContent = bind.sub;
          g.appendChild(t2);
        } else if (key.home) {
          var bar = document.createElementNS("http://www.w3.org/2000/svg", "line");
          bar.setAttribute("x1", x + w / 2 - 4);
          bar.setAttribute("x2", x + w / 2 + 4);
          bar.setAttribute("y1", y + h - 7);
          bar.setAttribute("y2", y + h - 7);
          bar.setAttribute("stroke", "#64748b");
          bar.setAttribute("stroke-width", "1.5");
          g.appendChild(bar);
        }

        g.addEventListener("click", function() {
          if (!bind) {
            document.getElementById("hidTrace").textContent = "HID trace: KeyCode(" + key.k + ") passthrough";
            return;
          }
          document.getElementById("hidTrace").textContent = "HID trace: " + bind.msg;
          if (bind.ws) { curWs = bind.ws; focusedIdx = 0; renderDesktop(); }
          if (bind.nav) {
            var len = WORKSPACES[curWs].length;
            focusedIdx = (focusedIdx + bind.nav + len) % len;
            renderDesktop();
          }
          if (bind.lay) {
            modeLayout = (modeLayout === bind.lay && bind.lay === "fullscreen") ? "tiles" : bind.lay;
            renderDesktop();
          }
          if (bind.toLayer) {
            curLayer = bind.toLayer;
            syncLayerBtns();
            renderKeyboard();
          }
        });

        svg.appendChild(g);
        x += w + gap;
      });
    });
  }

  function syncLayerBtns() {
    document.querySelectorAll("#layerBtns .l-btn").forEach(function(b) {
      b.classList.toggle("active", b.getAttribute("data-layer") === curLayer);
    });
  }

  document.querySelectorAll("#layerBtns .l-btn").forEach(function(btn) {
    btn.addEventListener("click", function() {
      curLayer = btn.getAttribute("data-layer");
      syncLayerBtns();
      renderKeyboard();
    });
  });

  renderDesktop();
  renderKeyboard();
})();
</script>
</body>
</html>
```
