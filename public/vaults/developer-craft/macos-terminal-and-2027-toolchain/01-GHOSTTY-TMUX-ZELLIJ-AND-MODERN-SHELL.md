# Ghostty, Tmux vs. Zellij & the Sub-25ms Modern Shell

A terminal emulator and shell execute thousands of times per week. When opening a split takes $450\,\text{ms}$ because `nvm.sh` and `conda` block `.zshrc`, or when cursor motion tears at $60\,\text{Hz}$ inside an Electron wrapper, micro-frictions compound into continuous cognitive drag. This chapter engineers the terminal, multiplexer, and shell pipeline down to **$< 2\,\text{ms}$ GPU frame pacing** and **$< 25\,\text{ms}$ interactive shell readiness**.

---

## 1. Ghostty Internals: Zig Core + Metal GPU + Native AppKit

Created by Mitchell Hashimoto and reaching 1.x maturity as the macOS geek standard, **Ghostty** rejects the false dichotomy between "fast cross-platform SDL/winit window" (Alacritty, Kitty) and "native macOS UI with legacy CPU/CoreText bottlenecks" (Terminal.app, older iTerm2 paths).

- **Split Architecture (`libghostty` in Zig + Swift/AppKit Shell)**: Terminal state machines, VT/ANSI SIMD parser, grapheme cluster width calculation (Unicode 15.1 ZWJ sequences and CJK wide cells), scrollback ring buffers, and the Metal shader glyph atlas live in zero-GC **Zig**. The macOS frontend links `libghostty` directly into a native Swift `NSDocument`/`NSWindow` hierarchy—delivering real macOS native tabs, native split views, Touch ID `sudo` compatibility, Secure Keyboard Entry indicators, and a global **Quick Terminal** visor (`ctrl+\``) without Electron IPC serialization.
- **ProMotion $120\,\text{Hz}$ Metal Pipeline**: At $120\,\text{Hz}$, the render budget per frame is $\tau_{\text{frame}} = \frac{1000}{120} = 8.33\,\text{ms}$. Ghostty rasterizes glyphs once into a packed GPU texture atlas via CoreText and issues a single instanced draw call per viewport pane, sustaining multi-megabyte `cat`/`rg` streams without starving the PTY reader thread.
- **Modern Terminal Escape Protocols**:
  - **OSC 133 (Semantic Shell Integration)**: Marks prompt boundaries (`A`), command input (`B`), command output start (`C`), and exit status (`D`). Enables `cmd+up` / `cmd+down` jumping directly between historical prompts and `cmd+shift+click` copying an entire command's output cleanly.
  - **Kitty Graphics Protocol**: Renders inline PNG/RGBA buffers directly in terminal cells (`chafa -f kitty`, DuckDB plots, terminal image previews) without brittle Sixel palette limits.
  - **OSC 52 Clipboard**: Allows remote `tmux`, `neovim`, or SSH boxes to copy text directly into the local macOS pasteboard over the encrypted SSH stream—zero X11 forwarding or reverse sockets required.

```ini
# ~/.config/ghostty/config — Production Apple Silicon Profile
font-family = "JetBrains Mono"
font-size = 13.5
font-feature = -calt, -liga          # Crisp unambiguous operators in code/diffs
adjust-cell-height = 12%

window-padding-x = 10
window-padding-y = 8
macos-titlebar-style = tabs
macos-option-as-alt = left           # Left Option = Meta/Alt for Zsh/Neovim; Right Option = symbols
quick-terminal-position = top
quick-terminal-animation-duration = 0.08

clipboard-read = allow
clipboard-write = allow
copy-on-select = clipboard
shell-integration = zsh
shell-integration-features = cursor,sudo,title

# Native Split Navigation (mirrors Vim / AeroSpace muscle memory)
keybind = global:ctrl+grave_accent=toggle_quick_terminal
keybind = super+d=new_split:right
keybind = super+shift+d=new_split:down
keybind = super+alt+h=goto_split:left
keybind = super+alt+l=goto_split:right
keybind = super+alt+k=goto_split:top
keybind = super+alt+j=goto_split:bottom
```

> [!WARNING]
> **SSH `xterm-ghostty` Terminfo Failure Mode**: Ghostty sets `TERM=xterm-ghostty`. Minimal Debian/Alpine containers or older bastion hosts without ncurses 6.5+ will fail with `unknown terminal type: xterm-ghostty` when running `top` or `vim`. Enable `shell-integration-features = ssh-terminfo` (which auto-copies the compiled terminfo entry on first SSH login) or keep a fallback `infocmp -x xterm-ghostty | ssh user@host -- tic -x -` one-liner handy.

---

## 2. Tmux vs. Zellij: When Native Splits Need a Multiplexer

If Ghostty provides native splits and tabs locally, why run a terminal multiplexer in 2027? **Process lifecycle decoupling**: closing a Ghostty window kills child PTYs, whereas **remote GPU boxes**, **ephemeral cloud devboxes**, and **parallel local AI coding worktrees** require detached daemon sessions that survive Wi-Fi drops, macOS reboots, and headless agent orchestration.

| Dimension | Ghostty Native Splits | Tmux 3.5+ (C Daemon) | Zellij 0.41+ (Rust + WASM) |
| :--- | :--- | :--- | :--- |
| **Session Persistence** | None (bound to AppKit GUI) | Daemon survives SSH drops & GUI restarts | Daemon + session resurrection from KDL layout |
| **AI Agent Scriptability** | AppleScript / basic CLI | **Gold standard** (`tmux new -d`, `send-keys`, `capture-pane`) | Good (`zellij action`), steeper CLI ergonomics |
| **Discoverability & UI** | Native macOS menu / shortcuts | Modal prefix (`Ctrl-a`); invisible until learned | Floating panes + bottom modal keybind ribbon |
| **Remote Availability** | Local client only | Installed on 99% of Linux hosts | Single static Rust binary (`cargo-binstall` / `curl`) |

<doc-tabs>
  <doc-tab title="Tmux 3.5+ (~/.tmux.conf)">

```tmux
# Zero keystroke delay for Neovim/Helix ESC transitions (default 500ms breaks modal editing!)
set -sg escape-time 0
set -g focus-events on
set -g mouse on
set -g history-limit 100000
set -g base-index 1
setw -g pane-base-index 1
set -g renumber-windows on

# 24-bit TrueColor + Undercurl + OSC 52 / Kitty Passthrough to Ghostty
set -g default-terminal "tmux-256color"
set -as terminal-features ",xterm-ghostty:RGB:usstyle:clipboard:extkeys"
set -g set-clipboard on
set -g allow-passthrough on

# Ergonomic Prefix (Ctrl-Space works seamlessly with CapsLock->Ctrl/Hyper)
unbind C-b
set -g prefix C-Space
bind C-Space send-prefix
bind | split-window -h -c "#{pane_current_path}"
bind - split-window -v -c "#{pane_current_path}"
```

  </doc-tab>
  <doc-tab title="Zellij 0.41+ (~/.config/zellij/config.kdl)">

```kdl
// Lock mode by default so Ctrl-p / Ctrl-n / Ctrl-o pass straight through to Neovim & fzf
default_mode "locked"
pane_frames false
copy_on_select true
scroll_buffer_size 50000
simplified_ui true

keybinds clear-defaults=false {
    locked {
        bind "Ctrl g" { SwitchToMode "normal"; }
        bind "Alt h" { MoveFocusOrTab "left"; }
        bind "Alt l" { MoveFocusOrTab "right"; }
        bind "Alt f" { ToggleFloatingPanes; }
    }
}
```

  </doc-tab>
</doc-tabs>

---

## 3. Engineering a Sub-25ms Zsh Startup

Run `hyperfine --warmup 3 'zsh -i -c exit'`. If the mean exceeds $40\,\text{ms}$, your shell is executing synchronous subshells during initialization. The prompt readiness equation must satisfy:

$$
T_{\text{prompt}} = T_{\text{zshenv}} + T_{\text{compinit}} + \sum_{m \in \mathcal{M}_{\text{sync}}} t_m \le 25\,\text{ms}
$$

Three classic anti-patterns blow up $T_{\text{prompt}}$ to $500\text{--}950\,\text{ms}$:
1. **`nvm.sh` / `pyenv init` / `conda initialize`**: Shell scripts that traverse version directories and invoke Python/Node subshells on *every* new pane. Replace `nvm` with **`fnm --use-on-cd`** (Rust, $1.6\,\text{ms}$) and replace `pyenv`/`conda` with **`uv`** virtualenvs on `PATH`.
2. **Unconditional `autoload -Uz compinit && compinit`**: Scans hundreds of `_completion` files across `fpath` for insecure permissions on every shell launch ($85\text{--}140\,\text{ms}$). Gate full `compinit` behind a 24-hour `stat` check on `~/.zcompdump` and use `compinit -C` otherwise ($2.5\,\text{ms}$).
3. **Subshell `eval "$(tool init zsh)"` on every boot**: Forks `starship`, `zoxide`, `atuin`, and `fzf` four separate times. Cache their generated init scripts to `$XDG_CACHE_HOME/zsh/*.zsh`, compile them to Zsh wordcode (`.zwc`) via `zcompile`, and defer syntax highlighting/autosuggestions until *after* the first prompt draw using **`zsh-defer`**.

```zsh
# ~/.zshrc — Sub-15ms Production Architecture
zmodload zsh/stat

# 1. Fast 24h-cached completion initialization + wordcode compilation
autoload -Uz compinit
local zcd="${ZDOTDIR:-$HOME}/.zcompdump"
if [[ -f "$zcd" && $(( EPOCHSECONDS - $(zstat +mtime "$zcd") )) -lt 86400 ]]; then
  compinit -C -d "$zcd"
else
  compinit -d "$zcd"
  { [[ ! -f "${zcd}.zwc" || "$zcd" -nt "${zcd}.zwc" ]] && zcompile "$zcd" } &!
fi

# 2. Cached static init helper (avoids forking binary on every split pane)
_cached_eval() {
  local name="$1" bin="$2"; shift 2
  local cache="${XDG_CACHE_HOME:-$HOME/.cache}/zsh/${name}.zsh"
  if [[ ! -s "$cache" || "$commands[$bin]" -nt "$cache" ]]; then
    mkdir -p "${cache:h}"
    "$bin" "$@" >| "$cache"
    zcompile "$cache"
  fi
  source "$cache"
}

_cached_eval starship starship init zsh
_cached_eval zoxide   zoxide   init zsh
_cached_eval fnm      fnm      env --use-on-cd --shell zsh
_cached_eval atuin    atuin    init zsh --disable-up-arrow

# 3. Defer cosmetic ZLE widgets until after first prompt renders (0ms perceived cost)
source "${HOMEBREW_PREFIX}/share/zsh-defer/zsh-defer.zsh"
zsh-defer source "${HOMEBREW_PREFIX}/share/zsh-autosuggestions/zsh-autosuggestions.zsh"
zsh-defer source "${HOMEBREW_PREFIX}/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh"
```

---

## 4. Atuin, zoxide & the Modern Unix Search Pipeline

Plaintext `~/.zsh_history` truncates on concurrent shell exits, records broken multi-line commands, and loses directory/exit-status context. **Atuin** replaces history storage with an encrypted local SQLite database (`~/.local/share/atuin/history.db` in WAL mode) recording `(command, cwd, exit_code, duration_ns, hostname, session_id)`. Filtering `Ctrl-R` to `exit=0` in the current Git root eliminates re-running typoed commands.

Meanwhile, **`zoxide`** ranks directories by **frecency**—an exponentially decaying weighted score over visit timestamps $t_i$:

$$
\text{Frecency}(d, t_{\text{now}}) = \sum_{i=1}^{k} \exp\!\left(-\frac{\ln 2}{\lambda}\,(t_{\text{now}} - t_i)\right)
$$

Paired with **`fd`** (gitignore-aware parallel directory walker), **`ripgrep`** (`rg`, SIMD-accelerated regex over memory-mapped files), **`fzf`**, and **`delta`** (tree-sitter/syntect side-by-side Git pager), the interactive pipeline replaces `find`, `grep`, and raw `git diff`:

```ini
# ~/.gitconfig — Delta Side-by-Side Syntax Diffs
[core]
    pager = delta
[interactive]
    diffFilter = delta --color-only
[delta]
    navigate = true          # Jump between diff files/sections with n and N
    side-by-side = true
    line-numbers = true
[merge]
    conflictstyle = zdiff3   # Shows base ancestor block alongside ours/theirs!
```

---

## 5. Interactive Profiler: Ghostty Split-Pane & Zsh Startup Flame-Bar

Toggle legacy synchronous shell hooks against deferred native alternatives in Pane 0 to observe real-time `zsh/zprof` flame bars against the $25\,\text{ms}$ instantaneous budget, and query the simulated Atuin SQLite history in Pane 2.

```html preview title="Ghostty Split-Pane TUI & Zsh Startup Flame-Bar Profiler"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --g-bg: #0c1017;
    --g-chrome: #161c26;
    --g-border: #273244;
    --g-fg: #e2e8f0;
    --g-dim: #7f8ea3;
    --g-green: #3fb950;
    --g-amber: #e3b341;
    --g-red: #f85149;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace;
    background: transparent;
    padding: 6px;
    color: var(--g-fg);
  }
  .ghostty {
    background: var(--g-bg);
    border: 1px solid var(--g-border);
    border-radius: 11px;
    overflow: hidden;
    box-shadow: 0 12px 30px rgba(0,0,0,0.32);
  }
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    background: var(--g-chrome);
    border-bottom: 1px solid var(--g-border);
    font-size: 11.5px;
    flex-wrap: wrap;
    gap: 8px;
  }
  .dots { display: flex; gap: 7px; align-items: center; }
  .d { width: 12px; height: 12px; border-radius: 50%; }
  .d.r { background: #ff5f57; }
  .d.y { background: #febc2e; }
  .d.g { background: #28c840; }
  .top-splits {
    display: grid;
    grid-template-columns: 1.05fr 1fr;
    border-bottom: 1px solid var(--g-border);
  }
  @media (max-width: 700px) { .top-splits { grid-template-columns: 1fr; } }
  .pane { padding: 11px 12px; }
  .pane + .pane { border-left: 1px solid var(--g-border); }
  @media (max-width: 700px) { .pane + .pane { border-left: 0; border-top: 1px solid var(--g-border); } }
  .pane-title {
    font-size: 11px;
    color: var(--g-dim);
    border-bottom: 1px dashed var(--g-border);
    padding-bottom: 5px;
    margin-bottom: 8px;
    display: flex;
    justify-content: space-between;
  }
  .mod-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 5px 6px;
    border-radius: 4px;
    margin-bottom: 4px;
    background: #121823;
    border: 1px solid #1e2838;
    font-size: 11px;
    cursor: pointer;
    user-select: none;
  }
  .mod-row:hover { border-color: var(--docs-accent, #38bdf8); }
  .mod-state {
    font-size: 10.5px;
    padding: 1px 6px;
    border-radius: 3px;
    font-weight: 600;
    white-space: nowrap;
  }
  .st-fast { background: rgba(63,185,80,0.16); color: var(--g-green); border: 1px solid rgba(63,185,80,0.4); }
  .st-slow { background: rgba(248,81,73,0.16); color: var(--g-red); border: 1px solid rgba(248,81,73,0.4); }
  .preset-btns { display: flex; gap: 6px; margin-top: 8px; }
  .mini-btn {
    background: #182130;
    color: var(--g-fg);
    border: 1px solid var(--g-border);
    border-radius: 4px;
    padding: 4px 8px;
    font-family: inherit;
    font-size: 10.5px;
    cursor: pointer;
  }
  .mini-btn:hover { border-color: var(--docs-accent, #38bdf8); }
  .flame-row { margin-bottom: 7px; font-size: 11px; }
  .flame-meta { display: flex; justify-content: space-between; margin-bottom: 2px; color: var(--g-dim); }
  .flame-track {
    height: 11px;
    background: #141b26;
    border-radius: 2px;
    overflow: hidden;
    position: relative;
  }
  .flame-fill { height: 100%; transition: width 0.2s ease, background 0.2s; }
  .budget-box {
    margin-top: 10px;
    padding: 7px 9px;
    border-radius: 4px;
    font-size: 11px;
    border: 1px solid var(--g-border);
    background: #101620;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .atuin-pane {
    padding: 10px 12px;
    background: #090d13;
    border-bottom: 1px solid var(--g-border);
  }
  .atuin-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 7px;
    flex-wrap: wrap;
    font-size: 11px;
  }
  .atuin-input {
    flex: 1;
    min-width: 170px;
    background: #121925;
    border: 1px solid var(--docs-accent, #38bdf8);
    color: #fff;
    padding: 4px 8px;
    border-radius: 4px;
    font-family: inherit;
    font-size: 11px;
    outline: none;
  }
  .hist-table { width: 100%; border-collapse: collapse; font-size: 11px; }
  .hist-table td { padding: 3px 6px; border-bottom: 1px solid #151d2a; }
  .exit-ok { color: var(--g-green); }
  .exit-err { color: var(--g-red); }
  .tmux-ribbon {
    display: flex;
    justify-content: space-between;
    padding: 6px 12px;
    background: #121924;
    font-size: 10.5px;
    color: var(--g-dim);
    flex-wrap: wrap;
    gap: 6px;
  }
  .tmux-sess {
    background: var(--docs-accent, #0ea5e9);
    color: #fff;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 2px;
    margin-right: 6px;
  }
</style>
</head>
<body>
<div class="ghostty">
  <div class="bar">
    <div class="dots"><span class="d r"></span><span class="d y"></span><span class="d g"></span></div>
    <div><strong>ghostty</strong> &mdash; zsh/zprof + atuin sqlitewal &mdash; OSC 133 semantic prompt</div>
    <div id="fpsTag" style="color:var(--g-green)">120Hz (8.33ms/frame)</div>
  </div>

  <div class="top-splits">
    <div class="pane">
      <div class="pane-title">
        <span>pane 0: ~/.zshrc hook switches (click row)</span>
        <span>mode</span>
      </div>
      <div id="moduleList"></div>
      <div class="preset-btns">
        <button class="mini-btn" id="btnAllOptimized">Apply 2027 Sub-25ms Profile</button>
        <button class="mini-btn" id="btnAllLegacy">Simulate Bloated 2020 .zshrc</button>
      </div>
    </div>

    <div class="pane">
      <div class="pane-title">
        <span>pane 1: zmodload zsh/zprof waterfall</span>
        <span id="totalMsLabel"></span>
      </div>
      <div id="flameList"></div>
      <div class="budget-box" id="budgetVerdict"></div>
    </div>
  </div>

  <div class="atuin-pane">
    <div class="atuin-bar">
      <span style="color:var(--docs-accent,#38bdf8);font-weight:700">[Atuin SQLite Ctrl-R]</span>
      <input class="atuin-input" id="atuinSearch" type="text" placeholder="Filter history (e.g. uv, rg, git, docker)..." value="">
      <label style="cursor:pointer;color:var(--g-dim)">
        <input type="checkbox" id="onlySuccess" checked> filter exit=0 only
      </label>
    </div>
    <table class="hist-table" id="histRows"></table>
  </div>

  <div class="tmux-ribbon">
    <div><span class="tmux-sess">[0] dev-worktree</span> 1:zsh* 2:nvim 3:claude-agent | escape-time: 0ms</div>
    <div>OSC 52: active | terminfo: xterm-ghostty</div>
  </div>
</div>

<script>
(function() {
  var MODS = [
    { id: "node", slowLabel: "source nvm.sh (340ms)", fastLabel: "fnm env --use-on-cd (1.8ms)", slowMs: 340, fastMs: 1.8, optimized: true },
    { id: "py", slowLabel: "conda initialize block (215ms)", fastLabel: "uv venv PATH (0.4ms)", slowMs: 215, fastMs: 0.4, optimized: true },
    { id: "comp", slowLabel: "compinit full audit (96ms)", fastLabel: "compinit -C + .zwc (2.6ms)", slowMs: 96, fastMs: 2.6, optimized: true },
    { id: "plug", slowLabel: "oh-my-zsh + 8 sync plugins (175ms)", fastLabel: "zsh-defer post-prompt (3.2ms)", slowMs: 175, fastMs: 3.2, optimized: true },
    { id: "eval", slowLabel: "4x subshell eval $(... init) (44ms)", fastLabel: "_cached_eval .zwc (2.9ms)", slowMs: 44, fastMs: 2.9, optimized: true }
  ];

  var HIST = [
    { exit: 0, dur: "18ms", cwd: "~/repo/api", cmd: "rg --type rust 'allow_passthrough' crates/" },
    { exit: 0, dur: "64ms", cwd: "~/repo/api", cmd: "uv run pytest tests/auth -k token_refresh" },
    { exit: 1, dur: "12ms", cwd: "~/repo/api", cmd: "git push origin main --force-with-leas" },
    { exit: 0, dur: "41ms", cwd: "~/repo/web", cmd: "fd -e tsx | fzf --preview 'bat --color=always {}'" },
    { exit: 0, dur: "9ms",  cwd: "~/dotfiles", cmd: "hyperfine --warmup 5 'zsh -i -c exit'" },
    { exit: 127, dur: "4ms", cwd: "~/repo/web", cmd: "tsg --noEmit" },
    { exit: 0, dur: "310ms", cwd: "~/repo/web", cmd: "tsgo --noEmit && oxlint src/" }
  ];

  function renderProfiler() {
    var ml = document.getElementById("moduleList");
    var fl = document.getElementById("flameList");
    ml.innerHTML = "";
    fl.innerHTML = "";

    var baseKernelMs = 2.4;
    var total = baseKernelMs;
    MODS.forEach(function(m) { total += m.optimized ? m.fastMs : m.slowMs; });
    var scaleMax = Math.max(250, total);

    MODS.forEach(function(m, idx) {
      var row = document.createElement("div");
      row.className = "mod-row";
      var curLabel = m.optimized ? m.fastLabel : m.slowLabel;
      var badgeCls = m.optimized ? "mod-state st-fast" : "mod-state st-slow";
      var badgeTxt = m.optimized ? "OPTIMIZED" : "BLOCKING";
      row.innerHTML = "<span>" + curLabel + "</span><span class='" + badgeCls + "'>" + badgeTxt + "</span>";
      row.addEventListener("click", function() {
        MODS[idx].optimized = !MODS[idx].optimized;
        renderProfiler();
      });
      ml.appendChild(row);

      var val = m.optimized ? m.fastMs : m.slowMs;
      var pct = Math.max(1.5, (val / scaleMax) * 100);
      var color = m.optimized ? "var(--g-green)" : "var(--g-red)";
      var f = document.createElement("div");
      f.className = "flame-row";
      f.innerHTML =
        "<div class='flame-meta'><span>" + m.id + "_init</span><span style='color:#e2e8f0'>" + val.toFixed(1) + " ms</span></div>" +
        "<div class='flame-track'><div class='flame-fill' style='width:" + pct.toFixed(1) + "%;background:" + color + "'></div></div>";
      fl.appendChild(f);
    });

    document.getElementById("totalMsLabel").textContent = "total: " + total.toFixed(1) + " ms";
    var bv = document.getElementById("budgetVerdict");
    if (total <= 25) {
      bv.innerHTML = "<span style='color:var(--g-green);font-weight:700'>PASS: Sub-25ms Instantaneous Prompt</span><span>" + (total / 8.33).toFixed(1) + " frames @ 120Hz</span>";
    } else if (total <= 100) {
      bv.innerHTML = "<span style='color:var(--g-amber);font-weight:700'>WARN: Noticeable Split Lag (&gt;25ms)</span><span>" + Math.round(total / 8.33) + " frames dropped</span>";
    } else {
      bv.innerHTML = "<span style='color:var(--g-red);font-weight:700'>FAIL: Synchronous Subshell Stall</span><span>" + Math.round(total / 8.33) + " frames blocked</span>";
    }
  }

  function renderAtuin() {
    var q = document.getElementById("atuinSearch").value.toLowerCase();
    var okOnly = document.getElementById("onlySuccess").checked;
    var tb = document.getElementById("histRows");
    tb.innerHTML = "";
    HIST.filter(function(h) {
      if (okOnly && h.exit !== 0) return false;
      if (q && h.cmd.toLowerCase().indexOf(q) === -1 && h.cwd.toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).slice(0, 5).forEach(function(h) {
      var tr = document.createElement("tr");
      var cls = h.exit === 0 ? "exit-ok" : "exit-err";
      tr.innerHTML =
        "<td class='" + cls + "' style='width:54px'>exit=" + h.exit + "</td>" +
        "<td style='width:56px;color:var(--g-dim)'>" + h.dur + "</td>" +
        "<td style='width:105px;color:var(--docs-accent,#38bdf8)'>" + h.cwd + "</td>" +
        "<td>" + h.cmd + "</td>";
      tb.appendChild(tr);
    });
  }

  document.getElementById("btnAllOptimized").addEventListener("click", function() {
    MODS.forEach(function(m) { m.optimized = true; });
    renderProfiler();
  });
  document.getElementById("btnAllLegacy").addEventListener("click", function() {
    MODS.forEach(function(m) { m.optimized = false; });
    renderProfiler();
  });
  document.getElementById("atuinSearch").addEventListener("input", renderAtuin);
  document.getElementById("onlySuccess").addEventListener("change", renderAtuin);

  renderProfiler();
  renderAtuin();
})();
</script>
</body>
</html>
```
