# Version Control in the Multi-Agent Era

Modern software engineering has crossed a structural threshold: a single developer workstation routinely orchestrates **3 to 6 concurrent autonomous coding agents** (Claude Code, Codex, background test-healers, and PR review fixers) operating against the same repository simultaneously. Classic Git porcelain—designed in 2005 around one human, one mutable working directory, and one `.git/index` lockfile—collapses under parallel agentic mutation.

This five-part reference dissects Git's content-addressable storage engine from raw zlib-compressed Merkle objects and packfile delta chains up through **parallel `git worktree` fleets** (backed by APFS Copy-on-Write reflinks and deterministic port hashing), **stacked diffs & automated `git bisect`**, and **Jujutsu (`jj`)**, a Git-compatible VCS engineered around indexless `@` commits, algebraic conflict trees, and transactional operation logs.

---

## 1. Why Single-Clone `stash` & `checkout` Fails Parallel Agents

In a standard `git clone`, three distinct architectural layers share a single filesystem root:

1. **The Object & Ref Store (`.git/objects`, `.git/refs`)**: Append-mostly content-addressable DAG. Safe under concurrent reads and atomic ref-CAS updates.
2. **The Staging Index (`.git/index`)**: A single binary state cache protected by an exclusive `O_CREAT | O_EXCL` lockfile (`.git/index.lock`).
3. **The Mutable Working Tree (`./*`)**: Uncommitted POSIX files shared across every process running inside the repository directory.

When $N$ parallel agents execute edit-build-commit loops inside one working copy at mutation rate $\lambda$ (operations/minute) with lock or dirty-tree window $\tau$ (minutes), pairwise interference scales quadratically with $\binom{N}{2}$:

$$P_{\text{collision}}(N) = 1 - \exp\!\left(-\binom{N}{2}\lambda\tau\right) = 1 - \exp\!\left(-\frac{N(N-1)}{2}\lambda\tau\right)$$

Even for conservative parameters ($N = 4$ agents, $\lambda = 1.5\text{ min}^{-1}$, $\tau = 0.25\text{ min}$ across `git add`, typechecking, and test execution), $P_{\text{collision}}(4) = 1 - e^{-6 \times 0.375} \approx 89.5\%$ per minute. Worse than explicit `.git/index.lock` crashes are **silent state corruptions**:

- **Cross-Branch AST Contamination**: Agent A edits `src/auth.ts` while Agent B runs `git checkout -b fix/billing`. Non-conflicting dirty hunks ride silently into `fix/billing` and get committed into the wrong PR.
- **Stash Stack Shift (`stash@{n}` Race)**: `git stash` is a LIFO reflog stack on `refs/stash`. If Agent A pushes `stash@{0}` and Agent B pushes another stash 200 ms later, Agent A's subsequent `git stash pop` pops Agent B's incomplete diff into Agent A's working tree.
- **Build Daemon Thrashing**: `next dev`, `tsc --watch`, Cargo incremental caches, and language servers (`tsserver`, `rust-analyzer`) invalidate their entire dependency graphs whenever `HEAD` flips branches in place.

> [!WARNING]
> Never instruct multiple autonomous coding sessions to "coordinate via branches or `git stash`" inside the same working directory. Process-level isolation requires **filesystem-level working-copy isolation** (`git worktree` or separate `jj workspace` roots).

---

## 2. Architectural Evolution: Git Porcelain vs Worktrees vs Jujutsu (`jj`)

| Dimension | Single-Clone Git Porcelain | Bare-Hub `git worktree` Fleet | Jujutsu (`jj`) Colocated / Workspaces |
| :--- | :--- | :--- | :--- |
| **Working Copy Model** | 1 mutable tree + `.git/index` staging area | $N$ isolated sibling trees sharing 1 `.bare/objects` store | Every working copy **is** a real commit (`@`); zero staging index |
| **Stable Identity** | Mutable branch ref $\to$ ephemeral SHA | 1 locked branch ref per worktree (`HEAD`) | **Change ID** (`qpvuntsm`) survives rebases, amends, and squashes |
| **Conflict Semantics** | Halts mid-rebase; injects `<<<<<<<` text markers | Halts per-worktree rebase (`rebase-merge/`) | **First-class algebraic trees** ($A - O + B$); stack rebases never halt |
| **Undo & Auditability** | Per-branch `.git/logs/` (`reflog`); misses index/WT | Per-worktree `HEAD` reflog + shared branch reflogs | Atomic repo-wide **Operation Log (`jj op log`)** + transactional `jj undo` |
| **Branch Lock Rule** | Only 1 branch checked out total | Enforces **at most 1 worktree per branch** (`--detach` bypass) | Anonymous heads by default; bookmarks move freely across commits |
| **GitHub Compatibility** | Native `git push` | Native `git push` from any worktree | 100% wire-compatible (`jj git push` writes standard Git commits/refs) |

---

## 3. Interactive VCS Multi-Agent Topology Sandbox

Explore how **4 concurrent agents** behave across the three architectures. Click real VCS commands in the terminal bar to mutate commit nodes, `.git/index.lock` state, worktree pointers, and Jujutsu `@` working-copy commits on the live DAG canvas.

```html preview title="Multi-Agent VCS Topology & Pointer DAG Sandbox"
<style>
  .vcs-shell {
    border: 1px solid var(--docs-border, #cbd5e1);
    border-radius: 10px;
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #0f172a);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    overflow: hidden;
  }
  .vcs-topbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    background: color-mix(in srgb, var(--docs-fg, #0f172a) 3%, var(--docs-bg, #ffffff));
  }
  .vcs-modes {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .vcs-mode-btn {
    padding: 5px 10px;
    font-size: 11.5px;
    font-weight: 600;
    border-radius: 6px;
    border: 1px solid var(--docs-border, #cbd5e1);
    background: var(--docs-bg, #ffffff);
    color: var(--docs-muted, #64748b);
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .vcs-mode-btn:hover {
    border-color: var(--docs-accent, #0ea5e9);
    color: var(--docs-fg, #0f172a);
  }
  .vcs-mode-btn.active {
    background: color-mix(in srgb, var(--docs-accent, #0ea5e9) 14%, var(--docs-bg, #ffffff));
    border-color: var(--docs-accent, #0ea5e9);
    color: var(--docs-accent, #0ea5e9);
  }
  .vcs-cmdbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    background: color-mix(in srgb, var(--docs-fg, #0f172a) 1.5%, var(--docs-bg, #ffffff));
  }
  .vcs-prompt {
    font-size: 11px;
    color: var(--docs-muted, #64748b);
    margin-right: 4px;
  }
  .vcs-cmd {
    padding: 4px 9px;
    font-size: 11px;
    border-radius: 5px;
    border: 1px solid var(--docs-border, #cbd5e1);
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #0f172a);
    cursor: pointer;
    transition: border-color 0.15s, transform 0.1s;
  }
  .vcs-cmd:hover {
    border-color: var(--docs-accent, #0ea5e9);
    background: color-mix(in srgb, var(--docs-accent, #0ea5e9) 8%, var(--docs-bg, #ffffff));
  }
  .vcs-cmd:active { transform: translateY(1px); }
  .vcs-canvas-wrap {
    position: relative;
    width: 100%;
    background: var(--docs-bg, #ffffff);
  }
  svg.vcs-svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .dag-node { cursor: pointer; transition: opacity 0.2s; }
  .dag-node:hover rect, .dag-node:hover circle {
    stroke-width: 2.4px;
  }
  .vcs-console {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 9px 12px;
    font-size: 11.5px;
    border-top: 1px solid var(--docs-border, #cbd5e1);
    background: color-mix(in srgb, var(--docs-fg, #0f172a) 3.5%, var(--docs-bg, #ffffff));
  }
  .vcs-log {
    color: var(--docs-fg, #0f172a);
    flex: 1 1 320px;
  }
  .vcs-log .err { color: #ef4444; font-weight: 600; }
  .vcs-log .ok { color: #10b981; font-weight: 600; }
  .vcs-log .accent { color: var(--docs-accent, #0ea5e9); font-weight: 600; }
  .vcs-badge {
    font-size: 10.5px;
    padding: 2px 7px;
    border-radius: 4px;
    border: 1px solid var(--docs-border, #cbd5e1);
    color: var(--docs-muted, #64748b);
  }
</style>

<div class="vcs-shell" id="vcsRoot">
  <div class="vcs-topbar">
    <div class="vcs-modes" role="tablist" aria-label="VCS Architecture Mode">
      <button type="button" class="vcs-mode-btn active" data-mode="single">1. Single-Clone Stash Thrash</button>
      <button type="button" class="vcs-mode-btn" data-mode="worktree">2. Bare-Hub Worktree Fleet</button>
      <button type="button" class="vcs-mode-btn" data-mode="jj">3. Jujutsu (jj) @ Graph</button>
    </div>
    <button type="button" class="vcs-cmd" id="vcsResetBtn">reset topology</button>
  </div>

  <div class="vcs-cmdbar" id="vcsCmdBar"></div>

  <div class="vcs-canvas-wrap">
    <svg class="vcs-svg" id="vcsSvg" viewBox="0 0 780 300" aria-label="Commit DAG and Working Tree Pointer Graph"></svg>
  </div>

  <div class="vcs-console">
    <div class="vcs-log" id="vcsLog"></div>
    <div class="vcs-badge" id="vcsInspector">Click any commit or worktree node to inspect refs</div>
  </div>
</div>

<script>
(function() {
  var svg = document.getElementById('vcsSvg');
  var cmdBar = document.getElementById('vcsCmdBar');
  var logEl = document.getElementById('vcsLog');
  var inspEl = document.getElementById('vcsInspector');
  var modeBtns = document.querySelectorAll('.vcs-mode-btn');
  var resetBtn = document.getElementById('vcsResetBtn');

  var mode = 'single';
  var state = {};

  function shortSha(seed) {
    var h = 2166136261 ^ seed;
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return (h >>> 0).toString(16).padStart(7, '0').slice(0, 7);
  }

  function initMode(m) {
    mode = m;
    modeBtns.forEach(function(b) {
      b.classList.toggle('active', b.dataset.mode === m);
    });
    if (m === 'single') {
      state = {
        step: 1,
        branch: 'feat/auth',
        headSha: 'c4a91e0',
        lockHolder: null,
        dirtyOwner: 'agent-1 (auth.ts)',
        stashes: ['stash@{0}: WIP billing'],
        contaminated: false,
        commits: [
          { id: 'c0', sha: '8f12b04', label: 'main', x: 110, y: 150, parent: null },
          { id: 'c1', sha: 'c4a91e0', label: 'feat/auth', x: 265, y: 105, parent: 'c0' },
          { id: 'c2', sha: '91d0e3a', label: 'fix/pay', x: 265, y: 205, parent: 'c0' }
        ]
      };
      logEl.innerHTML = '<span class="accent">[single-clone]</span> 4 agents share 1 working directory and 1 <code>.git/index</code>.';
    } else if (m === 'worktree') {
      state = {
        step: 10,
        mainSha: '8f12b04',
        agents: [
          { name: 'wt/agent-1', branch: 'feat/auth', sha: 'c4a91e0', port: 3142, y: 58, commits: 1 },
          { name: 'wt/agent-2', branch: 'fix/pay', sha: '91d0e3a', port: 3289, y: 122, commits: 1 },
          { name: 'wt/agent-3', branch: 'perf/sql', sha: '55b701c', port: 3511, y: 186, commits: 1 },
          { name: 'wt/agent-4', branch: 'chore/ci', sha: '2e88f4d', port: 3764, y: 250, commits: 1 }
        ]
      };
      logEl.innerHTML = '<span class="ok">[bare-hub]</span> Central <code>.bare/objects</code> DAG feeds 4 isolated worktrees with distinct <code>index</code> + ports.';
    } else {
      state = {
        step: 20,
        mainSha: '8f12b04',
        rebased: false,
        changes: [
          { cid: 'qpvuntsm', sha: '71a9c02', desc: 'agent-1: oauth pkce', y: 66, conflict: false },
          { cid: 'kkmpptxz', sha: '3d80f14', desc: 'agent-2: stripe webhook', y: 148, conflict: false },
          { cid: 'zsuskuln', sha: 'b902e71', desc: 'agent-3: query planner', y: 230, conflict: false }
        ]
      };
      logEl.innerHTML = '<span class="ok">[jujutsu]</span> Working copies are indexless <code>@</code> commits with stable Change IDs (<code>qpv</code>, <code>kkm</code>, <code>zsu</code>).';
    }
    renderCmds();
    renderSvg();
  }

  function renderCmds() {
    cmdBar.innerHTML = '<span class="vcs-prompt">$</span>';
    var cmds = [];
    if (mode === 'single') {
      cmds = [
        { label: 'agent-1 & agent-2: parallel git add', fn: cmdLockRace },
        { label: 'agent-2: git checkout fix/pay (dirty WT)', fn: cmdDirtyCheckout },
        { label: 'agent-3: git stash && agent-1: git stash pop', fn: cmdStashRace }
      ];
    } else if (mode === 'worktree') {
      cmds = [
        { label: 'agent-1: git commit -m "pkce"', fn: function() { wtCommit(0); } },
        { label: 'agent-2: git commit -m "webhook"', fn: function() { wtCommit(1); } },
        { label: 'parallel commit all 4 worktrees', fn: wtParallelAll }
      ];
    } else {
      cmds = [
        { label: 'jj describe @ (keep Change ID)', fn: jjDescribe },
        { label: 'advance main (upstream conflict)', fn: jjAdvanceMain },
        { label: 'jj rebase -s all -d main', fn: jjRebaseAll }
      ];
    }
    cmds.forEach(function(c) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vcs-cmd';
      btn.textContent = c.label;
      btn.addEventListener('click', c.fn);
      cmdBar.appendChild(btn);
    });
  }

  function cmdLockRace() {
    state.lockHolder = 'agent-1 PID 48219';
    logEl.innerHTML = '<span class="err">fatal:</span> Unable to create <code>.git/index.lock</code>: File exists. agent-2 aborted while agent-1 holds staging lock.';
    renderSvg();
  }

  function cmdDirtyCheckout() {
    state.lockHolder = null;
    state.branch = 'fix/pay';
    state.headSha = '91d0e3a';
    state.contaminated = true;
    state.dirtyOwner = 'agent-1 auth.ts leaked into fix/pay!';
    logEl.innerHTML = '<span class="err">AST leak:</span> agent-2 switched <code>HEAD -> fix/pay</code>; agent-1\'s uncommitted <code>auth.ts</code> edits rode into billing branch!';
    renderSvg();
  }

  function cmdStashRace() {
    state.step += 1;
    state.stashes.unshift('stash@{0}: agent-3 partial SQL');
    state.contaminated = true;
    state.dirtyOwner = 'agent-1 popped agent-3 SQL stash!';
    logEl.innerHTML = '<span class="err">LIFO race:</span> agent-3 pushed <code>stash@{0}</code>; agent-1 ran <code>stash pop</code> and merged agent-3\'s SQL into auth!';
    renderSvg();
  }

  function wtCommit(idx) {
    state.step += 1;
    var a = state.agents[idx];
    a.commits += 1;
    a.sha = shortSha(state.step * 37 + idx);
    logEl.innerHTML = '<span class="ok">[' + a.name + ']</span> Wrote commit <code>' + a.sha + '</code> on <code>' + a.branch + '</code> (port :' + a.port + ', zero lock contention).';
    renderSvg();
  }

  function wtParallelAll() {
    state.agents.forEach(function(a, i) {
      state.step += 1;
      a.commits = Math.min(3, a.commits + 1);
      a.sha = shortSha(state.step * 91 + i);
    });
    logEl.innerHTML = '<span class="ok">[4x parallel]</span> All 4 agents committed simultaneously into shared <code>.bare/objects</code> via per-worktree <code>index</code> files.';
    renderSvg();
  }

  function jjDescribe() {
    state.step += 1;
    var ch = state.changes[0];
    ch.sha = shortSha(state.step * 53);
    ch.desc = 'agent-1: oauth + refresh rotation';
    logEl.innerHTML = '<span class="accent">[jj describe]</span> Commit SHA mutated to <code>' + ch.sha + '</code>, while Change ID <code>' + ch.cid + '</code> stayed invariant.';
    renderSvg();
  }

  function jjAdvanceMain() {
    state.step += 1;
    state.mainSha = shortSha(state.step * 71);
    state.rebased = false;
    logEl.innerHTML = '<span class="accent">[jj git fetch]</span> <code>main</code> advanced to <code>' + state.mainSha + '</code> touching shared config lines.';
    renderSvg();
  }

  function jjRebaseAll() {
    state.step += 1;
    state.rebased = true;
    state.changes.forEach(function(c, idx) {
      c.sha = shortSha(state.step * 113 + idx);
      c.conflict = (idx === 1);
    });
    logEl.innerHTML = '<span class="ok">[jj rebase]</span> All 3 agent workspaces rebased onto <code>' + state.mainSha + '</code> in 1 op! <code>kkmpptxz</code> recorded algebraic conflict tree without halting.';
    renderSvg();
  }

  function bezier(x1, y1, x2, y2, color, dashed) {
    var dx = Math.abs(x2 - x1) * 0.5;
    var d = 'M ' + x1 + ' ' + y1 + ' C ' + (x1 + dx) + ' ' + y1 + ', ' + (x2 - dx) + ' ' + y2 + ', ' + x2 + ' ' + y2;
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2" ' + (dashed ? 'stroke-dasharray="5 4"' : '') + ' />';
  }

  function renderSvg() {
    var borderCol = 'var(--docs-border, #cbd5e1)';
    var fgCol = 'var(--docs-fg, #0f172a)';
    var mutedCol = 'var(--docs-muted, #64748b)';
    var accentCol = 'var(--docs-accent, #0ea5e9)';
    var bgCol = 'var(--docs-bg, #ffffff)';

    var out = '<defs>' +
      '<pattern id="dotGrid" width="18" height="18" patternUnits="userSpaceOnUse">' +
      '<circle cx="2" cy="2" r="1" fill="' + borderCol + '" opacity="0.7" />' +
      '</pattern></defs>' +
      '<rect width="780" height="300" fill="url(#dotGrid)" />';

    if (mode === 'single') {
      var c0 = state.commits[0], c1 = state.commits[1], c2 = state.commits[2];
      out += bezier(c0.x + 24, c0.y, c1.x - 42, c1.y, accentCol, false);
      out += bezier(c0.x + 24, c0.y, c2.x - 42, c2.y, mutedCol, false);

      state.commits.forEach(function(c) {
        var isHead = (state.headSha === c.sha);
        var stroke = isHead ? accentCol : borderCol;
        out += '<g class="dag-node" data-info="commit ' + c.sha + ' (' + c.label + ')">' +
          '<rect x="' + (c.x - 42) + '" y="' + (c.y - 20) + '" width="88" height="40" rx="7" fill="' + bgCol + '" stroke="' + stroke + '" stroke-width="2" />' +
          '<text x="' + (c.x + 2) + '" y="' + (c.y - 3) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + fgCol + '">' + c.sha + '</text>' +
          '<text x="' + (c.x + 2) + '" y="' + (c.y + 12) + '" text-anchor="middle" font-size="10" fill="' + mutedCol + '">' + c.label + '</text></g>';
      });

      var wtY = state.branch === 'feat/auth' ? 105 : 205;
      var boxStroke = (state.lockHolder || state.contaminated) ? '#ef4444' : accentCol;
      out += bezier(311, wtY, 420, 150, boxStroke, true);

      out += '<g class="dag-node" data-info="Single shared .git/index + Working Directory">' +
        '<rect x="420" y="68" width="210" height="164" rx="9" fill="' + bgCol + '" stroke="' + boxStroke + '" stroke-width="2.2" />' +
        '<text x="525" y="92" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + fgCol + '">Shared Working Tree + Index</text>' +
        '<text x="525" y="112" text-anchor="middle" font-size="10.5" fill="' + accentCol + '">HEAD -> ' + state.branch + '</text>' +
        '<rect x="436" y="124" width="178" height="28" rx="5" fill="none" stroke="' + (state.lockHolder ? '#ef4444' : borderCol) + '" />' +
        '<text x="525" y="142" text-anchor="middle" font-size="10" fill="' + (state.lockHolder ? '#ef4444' : mutedCol) + '">' +
        (state.lockHolder ? 'LOCKED: ' + state.lockHolder : '.git/index (unlocked)') + '</text>' +
        '<text x="525" y="174" text-anchor="middle" font-size="10" fill="' + (state.contaminated ? '#ef4444' : fgCol) + '">' + state.dirtyOwner + '</text>' +
        '<text x="525" y="205" text-anchor="middle" font-size="9.5" fill="' + mutedCol + '">' + state.stashes[0] + '</text></g>';

      ['agent-1', 'agent-2', 'agent-3', 'agent-4'].forEach(function(ag, i) {
        var ay = 64 + i * 56;
        out += bezier(630, 150, 682, ay, (state.lockHolder && i > 0) ? '#ef4444' : mutedCol, state.lockHolder && i > 0);
        out += '<rect x="682" y="' + (ay - 14) + '" width="82" height="28" rx="5" fill="' + bgCol + '" stroke="' + borderCol + '" />' +
          '<text x="723" y="' + (ay + 4) + '" text-anchor="middle" font-size="10.5" fill="' + fgCol + '">' + ag + '</text>';
      });
    } else if (mode === 'worktree') {
      out += '<g class="dag-node" data-info="Shared .bare/objects & packfiles">' +
        '<rect x="34" y="96" width="148" height="108" rx="9" fill="' + bgCol + '" stroke="' + accentCol + '" stroke-width="2" />' +
        '<text x="108" y="124" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + fgCol + '">repo.git (.bare)</text>' +
        '<text x="108" y="145" text-anchor="middle" font-size="10" fill="' + mutedCol + '">objects/ + pack/</text>' +
        '<text x="108" y="165" text-anchor="middle" font-size="10" fill="' + accentCol + '">main @ ' + state.mainSha + '</text>' +
        '<text x="108" y="185" text-anchor="middle" font-size="9.5" fill="' + mutedCol + '">APFS CoW base store</text></g>';

      state.agents.forEach(function(a) {
        var lastX = 248;
        out += bezier(182, 150, 248, a.y, accentCol, false);
        for (var k = 0; k < a.commits; k++) {
          var cx = 272 + k * 72;
          if (k > 0) out += '<line x1="' + (cx - 48) + '" y1="' + a.y + '" x2="' + (cx - 24) + '" y2="' + a.y + '" stroke="' + accentCol + '" stroke-width="2" />';
          var shaTxt = (k === a.commits - 1) ? a.sha : shortSha(k + a.port);
          out += '<g class="dag-node" data-info="' + a.branch + ' commit ' + shaTxt + '">' +
            '<circle cx="' + cx + '" cy="' + a.y + '" r="18" fill="' + bgCol + '" stroke="' + accentCol + '" stroke-width="2" />' +
            '<text x="' + cx + '" y="' + (a.y + 3) + '" text-anchor="middle" font-size="9" font-weight="700" fill="' + fgCol + '">' + shaTxt.slice(0, 4) + '</text></g>';
          lastX = cx + 18;
        }
        out += bezier(lastX, a.y, 520, a.y, '#10b981', true);
        out += '<g class="dag-node" data-info="' + a.name + ' | own HEAD & index | port :' + a.port + '">' +
          '<rect x="520" y="' + (a.y - 22) + '" width="236" height="44" rx="7" fill="' + bgCol + '" stroke="' + borderCol + '" stroke-width="1.6" />' +
          '<text x="532" y="' + (a.y - 4) + '" font-size="11" font-weight="700" fill="' + fgCol + '">' + a.name + ' [' + a.branch + ']</text>' +
          '<text x="532" y="' + (a.y + 12) + '" font-size="9.8" fill="' + mutedCol + '">own index | CoW deps | :' + a.port + '</text></g>';
      });
    } else {
      var baseX = 110, mainX = state.rebased ? 250 : 110;
      out += '<g class="dag-node" data-info="Immutable trunk commit 8f12b04">' +
        '<circle cx="110" cy="148" r="22" fill="' + bgCol + '" stroke="' + mutedCol + '" stroke-width="2" />' +
        '<text x="110" y="145" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + fgCol + '">◆ root</text>' +
        '<text x="110" y="158" text-anchor="middle" font-size="8.5" fill="' + mutedCol + '">8f12b04</text></g>';

      if (state.mainSha !== '8f12b04') {
        out += '<line x1="132" y1="148" x2="228" y2="148" stroke="' + accentCol + '" stroke-width="2.2" />';
        out += '<g class="dag-node" data-info="Bookmark main @ ' + state.mainSha + '">' +
          '<circle cx="250" cy="148" r="22" fill="' + bgCol + '" stroke="' + accentCol + '" stroke-width="2.2" />' +
          '<text x="250" y="145" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + accentCol + '">◆ main</text>' +
          '<text x="250" y="158" text-anchor="middle" font-size="8.5" fill="' + fgCol + '">' + state.mainSha + '</text></g>';
        if (state.rebased) baseX = 250;
      }

      state.changes.forEach(function(c) {
        var stroke = c.conflict ? '#f59e0b' : '#10b981';
        out += bezier(baseX + 22, 148, 420, c.y, stroke, false);
        out += '<g class="dag-node" data-info="Change ID: ' + c.cid + ' | Commit SHA: ' + c.sha + '">' +
          '<rect x="420" y="' + (c.y - 25) + '" width="325" height="50" rx="8" fill="' + bgCol + '" stroke="' + stroke + '" stroke-width="2" />' +
          '<text x="434" y="' + (c.y - 5) + '" font-size="11.5" font-weight="700" fill="' + accentCol + '">@ ' + c.cid.slice(0, 3) + '</text>' +
          '<text x="478" y="' + (c.y - 5) + '" font-size="11" fill="' + mutedCol + '">' + c.cid.slice(3) + ' · ' + c.sha + '</text>' +
          '<text x="434" y="' + (c.y + 13) + '" font-size="10.5" fill="' + fgCol + '">' + c.desc + (c.conflict ? ' [× tree A-O+B]' : '') + '</text></g>';
      });
    }
    svg.innerHTML = out;

    svg.querySelectorAll('.dag-node').forEach(function(g) {
      g.addEventListener('click', function() {
        inspEl.textContent = g.getAttribute('data-info');
      });
    });
  }

  modeBtns.forEach(function(btn) {
    btn.addEventListener('click', function() { initMode(btn.dataset.mode); });
  });
  resetBtn.addEventListener('click', function() { initMode(mode); });

  initMode('single');
})();
</script>
```

---

## 4. Complete Module Index

<doc-cards cols="2">

<doc-card title="01 · Git Object DAG, Packfiles & Reflog Surgery" icon="cpu" badge="Internals" href="./01-GIT-OBJECT-DAG-PACKFILES-AND-REFLOG-SURGERY.md">

Content-addressable SHA-1/SHA-256 object framing (`blob`, `tree`, `commit`), `.git/index` binary `stat` cache, `OFS_DELTA` packfile chains, changed-path Bloom filters, and non-destructive recovery with `git reset` and `git reflog`.

</doc-card>

<doc-card title="02 · Git Worktrees for Parallel AI Agents" icon="bolt" badge="Concurrency" href="./02-GIT-WORKTREES-FOR-PARALLEL-AI-AGENTS.md">

Bare-hub repository layout, `.git/worktrees/<id>` per-agent pointer isolation, macOS APFS `cp -Rc` / Linux reflink zero-disk dependency cloning, and deterministic port/schema hashing for 3–5 concurrent coding agents.

</doc-card>

<doc-card title="03 · Stacked Diffs, Bisect, Rerere & Monorepos" icon="chart" badge="Scale" href="./03-STACKED-DIFFS-BISECT-RERERE-AND-MONOREPOS.md">

200-line stacked PR workflows via `git rebase --update-refs`, automated $O(\log_2 N)$ regression hunting with `git bisect run`, `.git/rr-cache` conflict replay, blobless clones (`--filter=blob:none`), and cone-mode `sparse-checkout`.

</doc-card>

<doc-card title="04 · Jujutsu (jj): Modern VCS on Git Repos" icon="sparkles" badge="Next-Gen" href="./04-JUJUTSU-JJ-MODERN-VCS-ON-GIT-REPOS.md">

Working-copy-as-a-commit (`@`), invariant Change IDs vs Merkle Commit IDs, commutative 3-way conflict algebra ($A - O + B$), transactional `jj op log` / `jj undo`, `jj absorb`, and colocated GitHub PR pipelines.

</doc-card>

</doc-cards>

---

## 5. Incremental Adoption Playbook

You do not need organization-wide buy-in or server migrations to upgrade local VCS ergonomics—both `git worktree` and `jj --colocate` read and write standard `.git/objects` commits:

<doc-steps>

<doc-step title="Harden Base Git Config Today">

Enable `rebase.updateRefs = true`, `rerere.enabled = true`, `merge.conflictStyle = zdiff3`, and `feature.manyFiles = true` in `~/.gitconfig` so rebases, conflict inspections, and `lstat(2)` index scans operate with full structural context.

</doc-step>

<doc-step title="Isolate Parallel Agent Sessions via Worktrees">

Convert multi-agent repositories to a bare-hub (`repo.git/.bare`) or sibling worktree layout (`../wt-<agent>`) paired with Copy-on-Write `node_modules` / `.venv` cloning and hashed local dev ports so $N$ agents never contend on `.git/index.lock`.

</doc-step>

<doc-step title="Layer Colocated Jujutsu (jj) for Stack & Conflict Velocity">

Run `jj git init --colocate` inside an existing Git repository or worktree. Author, split, `jj absorb`, and rebase multi-PR stacks without stashing or halting on conflicts, while CI tools and teammates continue reading `.git` transparently.

</doc-step>

</doc-steps>
