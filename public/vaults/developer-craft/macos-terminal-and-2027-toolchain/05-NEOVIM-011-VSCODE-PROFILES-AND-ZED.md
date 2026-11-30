# Neovim 0.11+, Tuned VS Code Profiles & Zed: The 2027 Editor Triad

An engineer executes $8{,}000\text{--}15{,}000$ buffer navigations, symbol renames, diagnostic inspections, and hunk reviews per day. Treating your code editor as a monolithic, 70-plugin Electron sink guarantees $40\text{--}120\,\text{ms}$ input-to-glyph jitter and multi-gigabyte Extension Host stalls. In 2027, high-output practitioners standardize on **one universal modal AST grammar** deployed across a **purpose-split editor triad**: **Neovim 0.11+** for $< 18\,\text{ms}$ terminal and SSH worktree surgery, **Profile-Isolated VS Code** wired to native Rust/Go LSPs (`tsgo`, `ty`, `ruff`, `oxlint`) for visual debugging and PR review, and **Zed** for $120\,\text{Hz}$ Metal rendering and CRDT pairing.

---

## 1. Compositional Modal Grammar & the Two-Tier Editor Strategy

Chord-based editing (`Cmd+Shift+K`, `Opt+Up`, mouse drag-selection) scales multiplicatively: learning $O$ operations across $M$ syntactic targets requires memorizing $O \cdot M$ arbitrary shortcuts. **Modal grammar** factors editing into orthogonal algebraic slots—**Operator** ($\mathcal{O}$: `d` delete, `c` change, `y` yank, `gc` comment, `gs` surround) composed with **Motion** ($\mathcal{M}$: `w`, `f`, `/`, `s` Flash jump) or **Tree-sitter AST TextObject** ($\mathcal{T}$: `af` outer function, `if` inner function, `ac` class, `aa` argument):

$$
C_{\text{chord}} = |\mathcal{O}| \cdot (|\mathcal{M}| + |\mathcal{T}|) \quad \longrightarrow \quad C_{\text{modal}} = |\mathcal{O}| + |\mathcal{M}| + |\mathcal{T}|
$$

Memorizing $8$ operators, $12$ motions, and $10$ Tree-sitter AST objects ($30$ primitives total) yields $8 \times 22 = 176$ deterministic structural mutations (`daf` deletes an entire Python/Rust/TS function regardless of viewport scroll; `cia` swaps a call argument; `gsa"(` re-wraps a string in parentheses) with zero trackpad travel. Crucially, this single grammar transfers intact across **Neovim**, **VS Code (`vscode-neovim`)**, **Zed (`vim_mode`)**, **Ghostty / Tmux splits**, and **`k9s`**.

| Dimension | Neovim 0.11+ (`nvim`) | VS Code (Scoped Profile + Native LSP) | Zed (`aarch64` Rust + GPUI) | Legacy VS Code (70+ Global Exts) |
| :--- | :--- | :--- | :--- | :--- |
| **Cold Start to Editable** | **$12\text{--}18\,\text{ms}$** (`lazy.nvim` bytecode) | $420\text{--}680\,\text{ms}$ | **$55\text{--}90\,\text{ms}$** | $2{,}400\text{--}4{,}800\,\text{ms}$ |
| **Keystroke-to-Photon** | $< 2\,\text{ms}$ (inside Ghostty Metal) | $12\text{--}22\,\text{ms}$ (Chromium compositor) | **$4\text{--}8\,\text{ms}$** ($120\,\text{Hz}$ Metal GPUI) | $35\text{--}140\,\text{ms}$ (ExtHost GC spikes) |
| **300k-LOC Repo RSS** | **$95\text{--}160\,\text{MB}$** (+ shared LSP) | $680\text{--}1{,}100\,\text{MB}$ | **$180\text{--}340\,\text{MB}$** | $2.8\text{--}5.2\,\text{GB}$ |
| **Remote SSH / Worktrees** | **Zero-install king** (runs directly inside remote Tmux) | Strong (`remote-ssh` exec server, heavier daemon) | Native SSH remoting (maturing extension parity) | Frequent remote OOMs on small bastion VMs |
| **Sweet-Spot Workload** | Parallel Git/Jujutsu agent worktrees, SSH surgery, config/code refactoring | Interactive DAP debugging, Jupyter/SQL notebooks, multi-file GitHub PR diffs | $120\,\text{Hz}$ deep-focus authoring, zero-lag CRDT pair programming, ACP agents | None (retire global extension hoarding) |

---

## 2. Neovim 0.11+ Architecture: Built-In LSP, Tree-sitter AST & the Rust Plugin Stack

Between Neovim 0.9 and **Neovim 0.11+**, core maintainers absorbed the most fragile parts of 2022-era Lua distributions directly into C/Lua runtime primitives—eliminating thousands of lines of third-party glue:

1. **Native `vim.lsp.config` & `vim.lsp.enable`**: Previously, `nvim-lspconfig` scanned root markers and loaded Lua wrappers on startup. Neovim 0.11+ ships declarative `vim.lsp.config('<server>', { cmd, filetypes, root_markers })` and `vim.lsp.enable({...})`, binding native binaries (`ty`, `ruff`, `tsgo`, `oxlint`, `gopls`, `rust-analyzer`) directly over stdio RPC in $< 1\,\text{ms}$.
2. **Native Virtual-Line Diagnostics & OSC 52**: `vim.diagnostic.config({ virtual_lines = { current_line = true } })` renders multi-line compiler type mismatches cleanly under the active cursor line without external virtual-text plugins, while built-in **OSC 52** syncs `"+y` yanks across nested SSH + Tmux sessions back to the macOS pasteboard automatically.
3. **Rust-Accelerated Plugin Core**: Where Lua hits algorithmic ceilings on fuzzy matching across $200{,}000$ symbols, the 2027 ecosystem delegates hot loops to prebuilt Rust FFI binaries:
   - **`lazy.nvim` + `vim.loader.enable()`**: Compiles Lua modules into cached LuaJIT bytecode (`~/.cache/nvim/luac`) and defers 90% of plugins behind `event = "VeryLazy"`, `ft`, or `keys` triggers.
   - **`blink.cmp`**: Replaces multi-source Lua `nvim-cmp` pipelines with a SIMD-accelerated Rust fuzzy matcher (`frizbee`), rendering LSP + snippet + path completions in **$0.4\text{--}0.9\,\text{ms}$** with zero typing stutter.
   - **`snacks.nvim` / `fzf-lua`**: Unifies fuzzy file/live-grep pickers (`rg --vimgrep`), LSP symbol navigation, floating Ghostty terminals, and Git blame popups without `telescope.nvim` Lua sorter lag on monorepos.
   - **`oil.nvim`**: Replaces sidebar file trees (`neo-tree` / `nvim-tree`) that waste 30 columns of horizontal screen space. Press `-` to open the parent directory as a normal Vim buffer: rename, copy, move, or delete files using `ciw`, `dd`, `p`, and `:w`.
   - **`flash.nvim` + `mini.ai` + `conform.nvim` + `diffview.nvim`**: Two-keystroke viewport label jumping (`s` + `<2 chars>` + `<label>`), enhanced AST textobjects (`vaq`, `cin(`), deterministic format-on-save (`ruff format`, `oxfmt`, `gofumpt`), and 3-way merge surgery (`zdiff3` ancestor view).

<doc-tabs>
  <doc-tab title="~/.config/nvim/init.lua (Neovim 0.11+ Native LSP)">

```lua
-- ~/.config/nvim/init.lua — Sub-16ms Neovim 0.11+ Core
vim.loader.enable() -- Bytecode-cache all Lua modules before anything else

vim.g.mapleader = " "
vim.g.maplocalleader = "\\"

local opt = vim.opt
opt.number = true
opt.relativenumber = true
opt.signcolumn = "yes"
opt.updatetime = 150
opt.timeoutlen = 280
opt.undofile = true
opt.ignorecase = true
opt.smartcase = true
opt.splitright = true
opt.splitbelow = true
opt.clipboard = "unnamedplus" -- Auto-uses OSC 52 over SSH in Neovim 0.11+
opt.scrolloff = 8

-- Neovim 0.11+ Native Virtual-Line Diagnostics (cursor line only = zero visual clutter)
vim.diagnostic.config({
  severity_sort = true,
  virtual_text = { spacing = 4, prefix = "●" },
  virtual_lines = { current_line = true },
})

-- Neovim 0.11+ Native LSP Wiring (Zero nvim-lspconfig dependency required)
vim.lsp.config("ty", {
  cmd = { "ty", "server" },
  filetypes = { "python" },
  root_markers = { "pyproject.toml", "uv.lock", ".git" },
})

vim.lsp.config("ruff", {
  cmd = { "ruff", "server" },
  filetypes = { "python" },
  root_markers = { "pyproject.toml", "ruff.toml", ".git" },
})

vim.lsp.config("tsgo", {
  cmd = { "tsgo", "--lsp", "--stdio" },
  filetypes = { "typescript", "typescriptreact", "javascript", "javascriptreact" },
  root_markers = { "tsconfig.json", "pnpm-workspace.yaml", "package.json" },
})

vim.lsp.config("gopls", {
  cmd = { "gopls" },
  filetypes = { "go", "gomod" },
  root_markers = { "go.work", "go.mod", ".git" },
  settings = { gopls = { staticcheck = true, gofumpt = true } },
})

vim.lsp.enable({ "ty", "ruff", "tsgo", "gopls" })

-- Ergonomic LspAttach Keymaps (built-in grn/gra/grr augmented with gd/K)
vim.api.nvim_create_autocmd("LspAttach", {
  callback = function(ev)
    local map = function(lhs, rhs, desc)
      vim.keymap.set("n", lhs, rhs, { buffer = ev.buf, desc = desc })
    end
    map("gd", vim.lsp.buf.definition, "Goto Definition")
    map("gr", vim.lsp.buf.references, "Goto References")
    map("<leader>ca", vim.lsp.buf.code_action, "Code Action")
    map("<leader>rn", vim.lsp.buf.rename, "Symbol Rename")
  end,
})
```

  </doc-tab>
  <doc-tab title="~/.config/nvim/lua/plugins/core.lua (lazy + blink + oil + flash)">

```lua
-- ~/.config/nvim/lua/plugins/core.lua — High-Signal 2027 Spec (< 12 Plugins Total)
return {
  -- 1. Rust SIMD Completion Engine (< 1ms latency, replaces nvim-cmp + 6 adapters)
  {
    "Saghen/blink.cmp",
    version = "1.*",
    event = "InsertEnter",
    opts = {
      keymap = { preset = "super-tab" },
      sources = { default = { "lsp", "path", "snippets", "buffer" } },
      fuzzy = { implementation = "prefer_rust_with_warning" },
      signature = { enabled = true },
    },
  },

  -- 2. Filesystem-as-a-Buffer (Press '-' to edit directories with Vim motions)
  {
    "stevearc/oil.nvim",
    keys = { { "-", "<cmd>Oil<cr>", desc = "Open Parent Directory Buffer" } },
    opts = { view_options = { show_hidden = true }, skip_confirm_for_simple_edits = true },
  },

  -- 3. Unified SIMD Picker, Grep & Git Browse
  {
    "folke/snacks.nvim",
    priority = 1000,
    lazy = false,
    opts = { picker = { enabled = true }, notifier = { enabled = true }, bigfile = { enabled = true } },
    keys = {
      { "<leader><space>", function() Snacks.picker.smart() end, desc = "Smart Find Files" },
      { "<leader>/",       function() Snacks.picker.grep() end,  desc = "Ripgrep Workspace" },
      { "<leader>gs",      function() Snacks.picker.git_status() end, desc = "Git Status Hunks" },
    },
  },

  -- 4. Sub-Second Structural Viewport Jump + AST Textobjects + Format-on-Save
  {
    "folke/flash.nvim",
    keys = {
      { "s", mode = { "n", "x", "o" }, function() require("flash").jump() end, desc = "Flash Jump" },
      { "S", mode = { "n", "x", "o" }, function() require("flash").treesitter() end, desc = "Flash AST Node" },
    },
  },
  { "echasnovski/mini.ai", event = "VeryLazy", opts = {} },
  { "echasnovski/mini.surround", event = "VeryLazy", opts = {} },
  {
    "stevearc/conform.nvim",
    event = "BufWritePre",
    opts = {
      format_on_save = { timeout_ms = 400, lsp_format = "fallback" },
      formatters_by_ft = {
        python = { "ruff_organize_imports", "ruff_format" },
        typescript = { "oxfmt", "prettier", stop_after_first = true },
        typescriptreact = { "oxfmt", "prettier", stop_after_first = true },
        go = { "gofumpt" },
        lua = { "stylua" },
      },
    },
  },
  { "sindrets/diffview.nvim", cmd = { "DiffviewOpen", "DiffviewFileHistory" } },
}
```

  </doc-tab>
</doc-tabs>

> [!WARNING]
> **macOS Press-and-Hold Breaks Modal `hjkl` Repeat in GUI Editors**: By default, holding `j` or `k` inside VS Code, Cursor, or Zed opens an iOS-style accented character popup instead of repeating cursor motion! Disable it globally (`defaults write -g ApplePressAndHoldEnabled -bool false`, as configured in Chapter 02) or scope it specifically to editors (`defaults write com.microsoft.VSCode ApplePressAndHoldEnabled -bool false && defaults write dev.zed.Zed ApplePressAndHoldEnabled -bool false`), then restart the app.

---

## 3. De-Bloating VS Code: Scoped Profiles, Native Bridges & High-Signal Extensions

Stock VS Code degrades on large repositories for a specific architectural reason: all extensions share **one single-threaded Node.js Extension Host V8 isolate** per window. When 65 globally installed extensions (Python, Prisma, Docker, Tailwind, GraphQL, Rust, Kubernetes, Markdown linters, AI chat sidebars) all subscribe to `workspace.onDidChangeTextDocument`, every keystroke serializes document deltas over IPC and triggers competing AST parses.

Fix this permanently via two disciplines:
1. **Language-Scoped Profiles (`Cmd+Shift+P` $\to$ `Profiles: Create Profile`)**: Maintain three lean profiles—**`Base + Web`** (`tsgo`, `oxc`, Tailwind), **`Python + Data`** (`ruff`, `ty`, Jupyter), and **`Systems + Cloud`** (`gopls` / `rust-analyzer`, YAML/K8s)—capping active extensions at **$\le 12$ per workspace**. Check culprits anytime via `Developer: Show Running Extensions`.
2. **Real Embedded Neovim (`asvetliakov.vscode-neovim`) over JS Emulation (`vscodevim.vim`)**: `VSCodeVim` re-implements Vim in JavaScript inside the Extension Host, blocking keystrokes on >5,000-line files. **`vscode-neovim`** spawns a genuine headless `nvim --embed` child process: normal/visual edits, macros, `mini.ai`, `mini.surround`, and `flash.nvim` execute natively inside LuaJIT at $< 1\,\text{ms}$, delegating UI rendering and LSP code actions back to VS Code.

### Curated 2027 High-ROI VS Code Extension Matrix

| Extension (`publisher.name`) | Role | Why It Earns Its Slot | Mandatory Low-Noise Tuning |
| :--- | :--- | :--- | :--- |
| **`asvetliakov.vscode-neovim`** | Modal Engine | Real embedded `nvim 0.11+` process; shares `mini.ai`/`flash.nvim` Lua config | Gate heavy UI plugins with `if not vim.g.vscode then ... end` |
| **`typescriptteam.native-preview`** | TS 7 LSP | Replaces JS `tsserver` with Go-native **`tsgo`** ($10\times$ faster project-wide diagnostics) | Set `"typescript.experimental.useTsgo": true` |
| **`charliermarsh.ruff` + `astral-sh.ty`** | Python LSP | Replaces Pylance/Black/isort/Flake8/mypy with two sub-10ms Rust servers | Disable legacy `python.analysis` typecheckers to avoid duplicate diagnostics |
| **`oxc.oxc-vscode`** | JS/TS Linter | Rust `oxlint` diagnostics in $< 5\,\text{ms}$ on save without Node ESLint heap bloat | Disable `dbaeumer.vscode-eslint` unless custom JS rules require it |
| **`usernamehw.errorlens`** | Inline Diag | Surfaces compiler errors right on the offending line—eliminates mouse-hovering squiggles | Restrict `"errorLens.enabledDiagnosticLevels": ["error", "warning"]` (hide `"info"`/`"hint"`!) |
| **`yoavbls.pretty-ts-errors`** | TS Ergonomics | Formats deeply nested Zod/tRPC/React generic type diffs into readable hover cards | Zero background overhead (activates lazily on hover) |
| **`eamodio.gitlens`** | Git Archaeology | Unmatched inline current-line blame & commit graph inspection | Turn **OFF** CodeLens headers, status-bar promos & Launchpad (`gitlens.codeLens.enabled: false`) |
| **`github.vscode-pull-request-github`** | PR Review | Review, comment, and check out PR branches with full `tsgo`/`ty` go-to-definition | Pair with `git worktree` (Chapter 02 of Git Vault) so reviews never dirty `main` |
| **`tamasfe.even-better-toml` + `redhat.vscode-yaml`** | Config Schemas | Taplo/JSON-Schema validation for `pyproject.toml`, `Cargo.toml`, K8s CRDs & Compose | Map `kubernetes` schema glob selectively (`k8s/**/*.yaml`) |
| **`humao.rest-client`** (or **Bruno**) | Inline HTTP | Execute Git-tracked `.http` requests with `{{env}}` variables directly in a split pane | Keep secrets in `.env` ignored by Git or injected via `op run -- code .` |
| **`ms-vscode-remote.remote-ssh`** | Remote Dev | Connects local macOS UI to remote Linux/GPU boxes or OrbStack Linux machines | Enable `"remote.SSH.useExecServer": true` + Chapter 04 `ControlMaster` |

<doc-tabs>
  <doc-tab title="settings.json (Sub-16ms UI + Native LSPs)">

```jsonc
{
  // 1. Visual Silence & Zero-Animation Compositor Path
  "editor.fontFamily": "'JetBrains Mono', Menlo, monospace",
  "editor.fontSize": 13.5,
  "editor.lineHeight": 1.55,
  "editor.lineNumbers": "relative",
  "editor.cursorBlinking": "solid",
  "editor.cursorSmoothCaretAnimation": "off",
  "editor.smoothScrolling": false,
  "editor.minimap.enabled": false,
  "editor.stickyScroll.enabled": true,
  "editor.renderWhitespace": "selection",
  "editor.inlineSuggest.enabled": true,
  "workbench.startupEditor": "none",
  "workbench.tips.enabled": false,
  "breadcrumbs.enabled": true,

  // 2. Wire 2027 Native Rust / Go Language Servers
  "typescript.experimental.useTsgo": true,
  "[python]": {
    "editor.defaultFormatter": "charliermarsh.ruff",
    "editor.formatOnSave": true,
    "editor.codeActionsOnSave": {
      "source.organizeImports.ruff": "explicit"
    }
  },

  // 3. Tame Error Lens & GitLens Noise
  "errorLens.enabledDiagnosticLevels": ["error", "warning"],
  "errorLens.delay": 250,
  "gitlens.codeLens.enabled": false,
  "gitlens.currentLine.enabled": true,
  "gitlens.hovers.currentLine.over": "line",
  "gitlens.plusFeatures.enabled": false,

  // 4. Prevent macOS FSEvents Watcher Storms on Monorepos & Agent Worktrees
  "files.watcherExclude": {
    "**/.git/objects/**": true,
    "**/node_modules/**": true,
    "**/.venv/**": true,
    "**/target/**": true,
    "**/.next/**": true,
    "**/out/**": true
  },
  "search.exclude": {
    "**/pnpm-lock.yaml": true,
    "**/uv.lock": true,
    "**/.venv": true,
    "**/out": true
  },

  // 5. Embedded Neovim 0.11+ & Ghostty-Matched Integrated Terminal
  "extensions.experimental.affinity": {
    "asvetliakov.vscode-neovim": 1
  },
  "terminal.integrated.defaultProfile.osx": "zsh",
  "terminal.integrated.gpuAcceleration": "on",
  "remote.SSH.useExecServer": true
}
```

  </doc-tab>
  <doc-tab title="keybindings.json (Seamless Split & Sidebar Parity)">

```jsonc
[
  // Navigate Editor Splits, Integrated Terminal & File Explorer with Ctrl+h/j/k/l
  { "key": "ctrl+h", "command": "workbench.action.navigateLeft" },
  { "key": "ctrl+l", "command": "workbench.action.navigateRight" },
  { "key": "ctrl+k", "command": "workbench.action.navigateUp" },
  { "key": "ctrl+j", "command": "workbench.action.navigateDown" },

  // Fast Fuzzy Pickers & Diagnostic Jumps Matching Neovim Muscle Memory
  { "key": "cmd+p", "command": "workbench.action.quickOpen" },
  { "key": "cmd+shift+f", "command": "workbench.action.findInFiles" },
  { "key": "ctrl+`", "command": "workbench.action.terminal.toggleTerminal" },
  {
    "key": "space e",
    "command": "workbench.action.toggleSidebarVisibility",
    "when": "neovim.mode == 'normal' && editorTextFocus"
  }
]
```

  </doc-tab>
</doc-tabs>

---

## 4. Zed on Apple Silicon: 120Hz GPUI Metal Shaders, CRDTs & Agent Client Protocol

Created by the original authors of Atom and Tree-sitter, **Zed** answers a foundational question: *what happens when a GUI code editor is architected like a $120\,\text{Hz}$ video game in Rust rather than a DOM browser?*

- **Direct Metal `GPUI` Rasterization**: Bypassing HTML/CSS layout engines entirely, Zed packs glyphs and vector primitives into Metal compute/fragment shaders—holding a rock-solid $8.33\,\text{ms}$ ProMotion frame budget even on 5K Studio Displays while consuming $\sim 20\%$ of Electron's idle RAM.
- **First-Class Tree-sitter Vim + Multiplayer CRDTs**: Unlike VS Code (which requires third-party extensions for modal editing), Zed compiles Vim mode and Tree-sitter syntax-aware textobjects (`af`, `if`, `ac`, `]m`) into core Rust buffers backed by **Conflict-Free Replicated Data Types (CRDTs)**—making live pair-programming screen-shares obsolete because teammates jump across files independently at local latency.
- **Agent Client Protocol (ACP)**: Zed standardized **ACP** so external CLI harnesses (`Claude Code`, custom MCP tool servers) attach cleanly as structured diff-review buffers without locking you into a closed editor fork.

```jsonc
// ~/.config/zed/settings.json — Minimal 120Hz Vim + Native Toolchain Profile
{
  "vim_mode": true,
  "relative_line_numbers": "enabled",
  "buffer_font_family": "JetBrains Mono",
  "buffer_font_size": 13.5,
  "ui_font_size": 14,
  "cursor_blink": false,
  "vertical_scroll_margin": 6,
  "inlay_hints": { "enabled": false },
  "lsp": {
    "ruff": { "initialization_options": { "settings": { "lineLength": 100 } } }
  },
  "languages": {
    "Python": { "language_servers": ["ty", "ruff"], "format_on_save": "on" },
    "TypeScript": { "format_on_save": "on" }
  }
}
```

---

## 5. Interactive Profiler: Editor Latency Budget & Modal AST Grammar Lab

Switch between the **Extension-Host & Frame-Budget Profiler** (comparing cold boot, keystroke latency, and RSS across the 2027 editor configurations) and the **Modal Tree-sitter AST Lab** (executing compositional Vim operator $\times$ AST textobject mutations on live TypeScript code).

```html preview title="2027 Editor Triad Profiler & Modal Tree-sitter Grammar Lab"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --e-bg: #0b1017;
    --e-chrome: #151c27;
    --e-pane: #090d14;
    --e-border: #273346;
    --e-fg: #e2e8f0;
    --e-dim: #7f8ea3;
    --e-ok: #3fb950;
    --e-warn: #e3b341;
    --e-err: #f85149;
    --e-cyan: #58a6ff;
  }
  html:not(.dark):not([data-theme="dark"]) {
    --e-bg: #0f1520;
    --e-chrome: #1a2230;
    --e-pane: #0d121a;
    --e-border: #2d3b52;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace;
    background: transparent;
    padding: 6px;
    color: var(--e-fg);
  }
  .win {
    background: var(--e-bg);
    border: 1px solid var(--e-border);
    border-radius: 11px;
    overflow: hidden;
    box-shadow: 0 12px 30px rgba(0,0,0,0.34);
  }
  .hdr {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    background: var(--e-chrome);
    border-bottom: 1px solid var(--e-border);
    font-size: 11.5px;
    flex-wrap: wrap;
    gap: 8px;
  }
  .dots { display: flex; gap: 7px; }
  .dot { width: 12px; height: 12px; border-radius: 50%; }
  .mode-tabs {
    display: flex;
    background: #101620;
    border-bottom: 1px solid var(--e-border);
    overflow-x: auto;
  }
  .m-tab {
    background: transparent;
    border: 0;
    border-right: 1px solid var(--e-border);
    color: var(--e-dim);
    font-family: inherit;
    font-size: 11.5px;
    padding: 7px 13px;
    cursor: pointer;
    white-space: nowrap;
  }
  .m-tab.active {
    color: #fff;
    background: var(--e-bg);
    box-shadow: inset 0 2px 0 var(--docs-accent, #38bdf8);
  }
  .body-pane { padding: 12px; background: var(--e-pane); }
  .preset-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 11px; }
  .chip {
    background: #141d2b;
    border: 1px solid var(--e-border);
    color: var(--e-dim);
    font-family: inherit;
    font-size: 11px;
    padding: 4px 9px;
    border-radius: 4px;
    cursor: pointer;
  }
  .chip.active {
    color: #fff;
    border-color: var(--docs-accent, #38bdf8);
    background: rgba(56, 189, 248, 0.14);
  }
  .metrics-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-bottom: 11px;
  }
  @media (max-width: 700px) { .metrics-grid { grid-template-columns: repeat(2, 1fr); } }
  .m-card {
    background: #111824;
    border: 1px solid var(--e-border);
    border-radius: 6px;
    padding: 8px 10px;
    min-width: 0;
  }
  .m-lbl { font-size: 10px; color: var(--e-dim); text-transform: uppercase; }
  .m-val { font-size: 14px; font-weight: 700; margin: 3px 0; }
  .m-sub { font-size: 10px; color: var(--e-dim); overflow-wrap: anywhere; }
  .bar-list { display: flex; flex-direction: column; gap: 7px; }
  .b-row { font-size: 11px; }
  .b-hdr { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 3px; color: #cbd5e1; }
  .b-track { height: 11px; background: #141c28; border-radius: 3px; overflow: hidden; }
  .b-fill { height: 100%; transition: width 0.22s ease; }
  .ast-split {
    display: grid;
    grid-template-columns: 0.95fr 1.05fr;
    gap: 10px;
  }
  .ast-split > div { min-width: 0; }
  @media (max-width: 700px) { .ast-split { grid-template-columns: 1fr; } }
  .chord-btn {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    text-align: left;
    background: #121a26;
    border: 1px solid var(--e-border);
    border-radius: 5px;
    padding: 6px 9px;
    margin-bottom: 6px;
    color: var(--e-fg);
    font-family: inherit;
    font-size: 11px;
    cursor: pointer;
  }
  .chord-btn.active { border-color: var(--docs-accent, #38bdf8); background: rgba(56,189,248,0.12); }
  .kbd {
    background: #1d293b;
    color: var(--e-cyan);
    padding: 1px 6px;
    border-radius: 3px;
    font-weight: 700;
  }
  .code-box {
    background: #0d131d;
    border: 1px solid var(--e-border);
    border-radius: 6px;
    padding: 10px;
    font-size: 11px;
    line-height: 1.55;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    color: #cbd5e1;
  }
  .hl-span {
    background: rgba(227, 179, 65, 0.24);
    border-bottom: 1px solid var(--e-warn);
    color: #fff;
  }
  .hl-new {
    background: rgba(63, 185, 80, 0.22);
    border-bottom: 1px solid var(--e-ok);
    color: #fff;
  }
  .status-bar {
    display: flex;
    justify-content: space-between;
    padding: 6px 12px;
    background: #131b27;
    border-top: 1px solid var(--e-border);
    font-size: 10.5px;
    color: var(--e-dim);
    flex-wrap: wrap;
    gap: 6px;
  }
</style>
</head>
<body>
<div class="win">
  <div class="hdr">
    <div class="dots">
      <span class="dot" style="background:#ff5f57"></span>
      <span class="dot" style="background:#febc2e"></span>
      <span class="dot" style="background:#28c840"></span>
    </div>
    <div><strong>editor-triad-bench</strong> &mdash; Apple M4 Pro (120Hz ProMotion Budget: 8.33ms)</div>
    <div id="topVerdict"></div>
  </div>

  <div class="mode-tabs">
    <button class="m-tab active" id="tabBench">[1] Latency, LSP &amp; Extension-Host Profiler</button>
    <button class="m-tab" id="tabAst">[2] Modal Operator &times; Tree-sitter AST Lab</button>
  </div>

  <div class="body-pane" id="paneBench">
    <div class="preset-row" id="editorChips">
      <button class="chip active" data-ed="nvim">Neovim 0.11 + blink.cmp + tsgo</button>
      <button class="chip" data-ed="zed">Zed GPUI Metal + Vim Mode</button>
      <button class="chip" data-ed="vscodeTuned">VS Code (10-Ext Profile + vscode-neovim + tsgo)</button>
      <button class="chip" data-ed="vscodeBloated">Legacy VS Code (68 Global Exts + JS tsc/ESLint)</button>
    </div>
    <div class="metrics-grid" id="metricsGrid"></div>
    <div class="bar-list" id="barList"></div>
  </div>

  <div class="body-pane" id="paneAst" style="display:none">
    <div class="ast-split">
      <div id="chordList"></div>
      <div>
        <div style="font-size:10.5px;color:var(--e-dim);margin-bottom:4px">BEFORE (Target Tree-sitter AST Span Highlighted):</div>
        <div class="code-box" id="astBefore"></div>
        <div style="font-size:10.5px;color:var(--e-ok);margin:8px 0 4px">AFTER DETERMINISTIC MODAL MUTATION:</div>
        <div class="code-box" id="astAfter"></div>
      </div>
    </div>
  </div>

  <div class="status-bar">
    <div id="footerLeft">NORMAL | ApplePressAndHoldEnabled=false | OSC52=active</div>
    <div id="footerRight"></div>
  </div>
</div>

<script>
(function() {
  var EDITORS = {
    nvim: {
      ok: true, badge: "SUB-18MS TERMINAL FLOW",
      cold: [15, "15 ms", "lazy.nvim + LuaJIT .luac"],
      key: [1.6, "1.6 ms", "Ghostty Metal + blink.cmp Rust"],
      lsp: [95, "95 ms", "tsgo --lsp project check"],
      ram: [135, "135 MB", "nvim + stdio language server"],
      bars: [
        { n: "Cold Startup to Normal Mode", v: 15, max: 3200, c: "var(--e-ok)" },
        { n: "Fuzzy Completion Popup (200k symbols)", v: 0.8, max: 85, c: "var(--e-ok)" },
        { n: "Workspace Rename Across 140k LOC", v: 95, max: 4200, c: "var(--e-ok)" },
        { n: "Peak Resident Memory (RSS)", v: 135, max: 3800, c: "var(--e-cyan)" }
      ]
    },
    zed: {
      ok: true, badge: "120HZ METAL GPUI LOCKED",
      cold: [68, "68 ms", "Native Mach-O + GPUI"],
      key: [5.2, "5.2 ms", "Direct Metal shader pass"],
      lsp: [105, "105 ms", "Native Rust buffer + LSP"],
      ram: [240, "240 MB", "CRDT + Tree-sitter arena"],
      bars: [
        { n: "Cold Startup to Normal Mode", v: 68, max: 3200, c: "var(--e-ok)" },
        { n: "Fuzzy Completion Popup (200k symbols)", v: 2.1, max: 85, c: "var(--e-ok)" },
        { n: "Workspace Rename Across 140k LOC", v: 105, max: 4200, c: "var(--e-ok)" },
        { n: "Peak Resident Memory (RSS)", v: 240, max: 3800, c: "var(--e-cyan)" }
      ]
    },
    vscodeTuned: {
      ok: true, badge: "SCOPED PROFILE (&lt;50MS)",
      cold: [490, "490 ms", "10-ext Scoped Profile"],
      key: [13.5, "13.5 ms", "vscode-neovim affinity=1"],
      lsp: [120, "120 ms", "typescript.experimental.useTsgo"],
      ram: [790, "790 MB", "Isolated ExtHost + GPU"],
      bars: [
        { n: "Cold Startup to Normal Mode", v: 490, max: 3200, c: "var(--e-ok)" },
        { n: "Fuzzy Completion Popup (200k symbols)", v: 9.0, max: 85, c: "var(--e-ok)" },
        { n: "Workspace Rename Across 140k LOC", v: 120, max: 4200, c: "var(--e-ok)" },
        { n: "Peak Resident Memory (RSS)", v: 790, max: 3800, c: "var(--e-cyan)" }
      ]
    },
    vscodeBloated: {
      ok: false, badge: "EXT-HOST JITTER (&gt;100MS)",
      cold: [3150, "3,150 ms", "68 global exts activating"],
      key: [64.0, "64.0 ms", "IPC + sync JS AST listeners"],
      lsp: [4100, "4,100 ms", "Legacy Node tsserver + ESLint"],
      ram: [3650, "3,650 MB", "Multiple V8 isolates thrashing"],
      bars: [
        { n: "Cold Startup to Normal Mode", v: 3150, max: 3200, c: "var(--e-err)" },
        { n: "Fuzzy Completion Popup (200k symbols)", v: 78.0, max: 85, c: "var(--e-err)" },
        { n: "Workspace Rename Across 140k LOC", v: 4100, max: 4200, c: "var(--e-err)" },
        { n: "Peak Resident Memory (RSS)", v: 3650, max: 3800, c: "var(--e-warn)" }
      ]
    }
  };

  var CHORDS = [
    {
      k: "cia", desc: "Change Inner Argument (mini.ai Tree-sitter parameter)",
      saved: "3 keys vs 19 arrow/select actions",
      before: "export async function settleInvoice(\n  tenantId: string,\n  <span class='hl-span'>retryBudgetMs = 2500</span>,\n  dryRun = false\n) {\n  return rpc.dispatch(tenantId, retryBudgetMs);\n}",
      after: "export async function settleInvoice(\n  tenantId: string,\n  <span class='hl-new'>signal: AbortSignal</span>,\n  dryRun = false\n) {\n  return rpc.dispatch(tenantId, retryBudgetMs);\n}"
    },
    {
      k: "daf", desc: "Delete Around Function (Tree-sitter function.outer)",
      saved: "3 keys regardless of function length",
      before: "const TAX_BPS = 825;\n\n<span class='hl-span'>function legacyRound(cents: number): number {\n  return Math.floor(cents + 0.5);\n}</span>\n\nexport const calcTax = (v: number) =&gt; (v * TAX_BPS) / 10000;",
      after: "const TAX_BPS = 825;\n\n<span class='hl-new'>// AST function node cleanly excised</span>\nexport const calcTax = (v: number) =&gt; (v * TAX_BPS) / 10000;"
    },
    {
      k: "gsa\"`", desc: "Replace Surround Quotes with Backticks (mini.surround)",
      saved: "5 keys vs jumping to both string ends",
      before: "const endpoint = <span class='hl-span'>\"https://es.search.orb.local/orders/_search\"</span>;",
      after: "const endpoint = <span class='hl-new'>`https://${cluster}.orb.local/orders/_search`</span>;"
    },
    {
      k: "S + b", desc: "Flash.nvim Tree-sitter Structural Selection Jump",
      saved: "2 keys to select exact parent AST block",
      before: "if (resp.status === 429) <span class='hl-span'>{\n  await backoff(attempt);\n  return retry(req);\n}</span>",
      after: "if (resp.status === 429) <span class='hl-new'>{\n  // Entire block selected in Visual Mode via label [b]\n}</span>"
    }
  ];

  var curEd = "nvim";
  var curChord = 0;

  function renderBench() {
    var d = EDITORS[curEd];
    document.getElementById("topVerdict").innerHTML = d.ok
      ? "<span style='color:var(--e-ok);font-weight:700'>&#10003; " + d.badge + "</span>"
      : "<span style='color:var(--e-err);font-weight:700'>&#10007; " + d.badge + "</span>";

    var cards = [
      ["Cold Start", d.cold[1], d.cold[2]],
      ["Input Latency", d.key[1], d.key[2]],
      ["LSP Refactor", d.lsp[1], d.lsp[2]],
      ["Memory RSS", d.ram[1], d.ram[2]]
    ];
    document.getElementById("metricsGrid").innerHTML = cards.map(function(c) {
      return "<div class='m-card'><div class='m-lbl'>" + c[0] + "</div>" +
        "<div class='m-val' style='color:" + (d.ok ? "#fff" : "var(--e-err)") + "'>" + c[1] + "</div>" +
        "<div class='m-sub'>" + c[2] + "</div></div>";
    }).join("");

    document.getElementById("barList").innerHTML = d.bars.map(function(b) {
      var pct = Math.max(1.8, Math.min(100, (b.v / b.max) * 100)).toFixed(1);
      var unit = b.n.indexOf("Memory") !== -1 ? " MB" : " ms";
      return "<div class='b-row'><div class='b-hdr'><span>" + b.n + "</span><span>" + b.v + unit + "</span></div>" +
        "<div class='b-track'><div class='b-fill' style='width:" + pct + "%;background:" + b.c + "'></div></div></div>";
    }).join("");

    document.getElementById("footerRight").textContent = "Profile: " + curEd + " | Perceptual Gate: <= 50ms";
  }

  function renderAst() {
    var list = document.getElementById("chordList");
    list.innerHTML = CHORDS.map(function(c, i) {
      return "<button class='chord-btn " + (i === curChord ? "active" : "") + "' data-idx='" + i + "'>" +
        "<span><span class='kbd'>" + c.k + "</span> &nbsp;" + c.desc + "</span></button>";
    }).join("");

    list.querySelectorAll(".chord-btn").forEach(function(btn) {
      btn.addEventListener("click", function() {
        curChord = parseInt(btn.getAttribute("data-idx"), 10);
        renderAst();
      });
    });

    var active = CHORDS[curChord];
    document.getElementById("astBefore").innerHTML = active.before;
    document.getElementById("astAfter").innerHTML = active.after;
    document.getElementById("footerRight").textContent = "Efficiency: " + active.saved;
  }

  document.querySelectorAll("#editorChips .chip").forEach(function(ch) {
    ch.addEventListener("click", function() {
      document.querySelectorAll("#editorChips .chip").forEach(function(x) { x.classList.remove("active"); });
      ch.classList.add("active");
      curEd = ch.getAttribute("data-ed");
      renderBench();
    });
  });

  var tb = document.getElementById("tabBench");
  var ta = document.getElementById("tabAst");
  tb.addEventListener("click", function() {
    tb.classList.add("active"); ta.classList.remove("active");
    document.getElementById("paneBench").style.display = "block";
    document.getElementById("paneAst").style.display = "none";
    renderBench();
  });
  ta.addEventListener("click", function() {
    ta.classList.add("active"); tb.classList.remove("active");
    document.getElementById("paneBench").style.display = "none";
    document.getElementById("paneAst").style.display = "block";
    renderAst();
  });

  renderBench();
})();
</script>
</body>
</html>
```
