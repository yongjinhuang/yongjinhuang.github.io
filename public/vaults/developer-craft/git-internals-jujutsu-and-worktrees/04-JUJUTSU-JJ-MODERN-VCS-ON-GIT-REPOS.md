# Jujutsu (`jj`): Modern VCS on Git Repos

**Jujutsu (`jj`)**—originated at Google and backed directly by standard `.git/objects` repositories—replaces Git's leaky 2005 abstractions (the `.git/index` staging area, textual conflict markers halting rebases, fragile per-branch reflogs, and `index.lock` contention) with three unifying primitives: **Working-Copy-is-a-Commit (`@`)**, **first-class commutative conflict algebra**, and a **lock-free transactional Operation Log (`jj op log`)**.

---

## 1. Working-Copy-is-a-Commit (`@`) & Dual Commit Identity

In `jj`, there is no staging index and no "dirty working tree." Every time you run any `jj` command, Jujutsu automatically snapshots modified POSIX files into the current working-copy commit denoted **`@`** (bounded by `snapshot.max-new-file-size = "1MiB"`). Consequently, `git add`, `git stash`, and `"error: cannot pull with rebase: You have unstaged changes"` cease to exist.

Every revision in `jj` carries **two distinct identifiers**:

| Identifier | Alphabet & Example | Mutability Semantics |
| :--- | :--- | :--- |
| **Change ID** | Reverse-hex `[k-z]` (`qpvuntsm`, unique prefix **`qpv`**) | **Invariant logical identity**. Survives `jj describe`, `jj squash`, `jj amend`, and `jj rebase`. Encoded in `k`–`z` so prefixes never collide syntactically with hex SHAs. |
| **Commit ID** | Standard hex `[0-9a-f]` (`7e2a91b4`) | **Underlying Git Merkle SHA-1**. Recomputed whenever tree bytes, parent SHAs, message, or timestamps change. |

### Git-to-Jujutsu Command Translation

| Workflow Intent | Classic Git Sequence | Jujutsu (`jj`) Equivalent |
| :--- | :--- | :--- |
| Start new unit of work | `git stash && git checkout -b feat` | `jj new main -m "feat: rate limiter"` (anonymous head!) |
| Amend parent commit in stack | `git stash && git rebase -i HEAD~3` | `jj squash --into <change-id>` (auto-rebases descendants!) |
| Auto-route hunks to ancestors | Manual `git commit --fixup` + `autosquash` | **`jj absorb`** (blames modified lines & amends origin commits!) |
| Split current work into two | `git reset HEAD~1 && git add -p` | `jj split` |
| Multi-agent isolated trees | `git worktree add ../wt-1 -b b1` | `jj workspace add ../ws-1` (shares `.jj/repo`, own `@`) |

---

## 2. First-Class Algebraic Conflict Trees ($A - O + B$)

In Git, a `tree` object can only store resolved file blobs; if commit 1 of an 8-commit stack conflicts during `git rebase main`, Git halts mid-flight in `.git/rebase-merge/` and pollutes source files with `<<<<<<<` markers.

Jujutsu generalizes trees into a **commutative algebraic group** (alternating multisets of positive added trees and negative subtracted base trees). Merging side $A$ and side $B$ relative to common base $O$ is represented directly as:

$$\operatorname{Merge}(A, B; O) = A - O + B$$

Because term addition is **associative and commutative**:
1. **Clean Reduction**: Whenever $A = O$, the expression reduces algebraically: $O - O + B = B$.
2. **Non-Blocking Stack Rebases**: When $A \neq B \neq O$ on overlapping lines, `jj rebase -s <stack-root> -d main` **still succeeds in milliseconds**, storing the structured $(A - O + B)$ conflict object inside commit metadata and rebasing all descendant commits on top immediately!
3. **Automatic Descendant Resolution Propagation**: When you edit the conflicted base commit (`jj edit <id>`) to produce resolved tree $R$, `jj` rebases every descendant $T_k$ via:

$$T_k' = T_k - (A - O + B) + R$$

canceling the $(A - O + B)$ term across all 7 upper commits in a single atomic transaction.

---

## 3. Lock-Free `jj op log`, `jj undo` & Colocated GitHub PRs

Every mutation writes an immutable **View snapshot** (all visible heads, bookmarks, and workspace `@` pointers) into `.jj/repo/op_store/`. Unlike `.git/index.lock`, concurrent processes (e.g., an IDE status poller and two coding agents) never block or crash: if two processes write concurrent operations $O_1$ and $O_2$ off parent $O_0$, the next `jj` invocation automatically merges the divergent operation DAG!

<doc-tabs>

<doc-tab title="Colocated GitHub Workflow">

Initialize `jj` inside **any existing Git repository** without affecting teammates or CI:

```bash
# Creates .jj/ alongside .git/ — bi-directionally syncs refs on every command
jj git init --colocate

# Author a 2-PR stack without naming branches upfront
jj new main -m "feat(db): add audit_events table"
# ... edit schema.sql ...
jj new -m "feat(api): stream audit events endpoint"
# ... edit handler.ts ...

# Auto-create `push-<change-id>` remote branch & push to GitHub for `gh pr create`
jj git push --change @-
jj git push --change @
```

</doc-tab>

<doc-tab title="Revset Queries & jj absorb">

`jj` includes a functional DAG query language (**revsets**) usable in `jj log -r`, `jj rebase`, and `jj abandon`:

```bash
# Show all mutable commits authored by me not yet in trunk, highlighting conflicts
jj log -r '(mine() ~ ::trunk()) | conflicts()'

# Route every dirty hunk in @ back into the mutable ancestor that last touched those lines!
jj absorb

# Undo ANY botched rebase, fetch, or absorb atomically
jj op log -n 5
jj undo
```

</doc-tab>

</doc-tabs>

> [!TIP]
> **Why `jj` Bookmarks Don't Auto-Advance on `jj new`**: Unlike Git branches, `jj` bookmarks stay where you put them until you run `jj bookmark move main --to @-` or `jj bookmark tug`. This lets you branch freely off any commit (`jj new <change-id>`) without inventing throwaway branch names.

---

## 4. Interactive Jujutsu (`@`) Graph, Algebraic Conflict & `op log` Sandbox

Experiment with Jujutsu's live DAG below: observe **Change IDs** (`qpv`, `kkm`, `zsu`) staying invariant while **Commit SHAs** update, rebase an entire 3-commit stack onto a conflicting `main` **without halting**, resolve the base commit to watch algebraic propagation clear all descendants, and unwind history with **`jj undo`**.

```html preview title="Jujutsu (jj) @ Graph, Algebraic Conflict Propagation & op log Sandbox"
<style>
  .jj-shell {
    border: 1px solid var(--docs-border, #cbd5e1);
    border-radius: 10px;
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #0f172a);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    overflow: hidden;
  }
  .jj-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 9px 12px;
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    background: color-mix(in srgb, var(--docs-fg, #0f172a) 3%, var(--docs-bg, #ffffff));
  }
  .jj-btn {
    padding: 4px 8px;
    font-size: 11px;
    border-radius: 5px;
    border: 1px solid var(--docs-border, #cbd5e1);
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #0f172a);
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s;
  }
  .jj-btn:hover {
    border-color: var(--docs-accent, #0ea5e9);
    background: color-mix(in srgb, var(--docs-accent, #0ea5e9) 9%, var(--docs-bg, #ffffff));
  }
  .jj-btn.undo { border-color: #10b981; color: #10b981; font-weight: 700; }
  svg.jj-svg { display: block; width: 100%; height: auto; }
  .jj-node { cursor: pointer; }
  .jj-node:hover rect { stroke-width: 2.5px; }
  .jj-foot {
    padding: 8px 12px;
    font-size: 11px;
    border-top: 1px solid var(--docs-border, #cbd5e1);
    background: color-mix(in srgb, var(--docs-fg, #0f172a) 2.5%, var(--docs-bg, #ffffff));
  }
  .j-acc { color: var(--docs-accent, #0ea5e9); font-weight: 700; }
  .j-ok { color: #10b981; font-weight: 700; }
  .j-warn { color: #f59e0b; font-weight: 700; }
</style>

<div class="jj-shell">
  <div class="jj-bar">
    <button type="button" class="jj-btn" id="jNew">$ jj new -m "layer"</button>
    <button type="button" class="jj-btn" id="jDesc">$ jj describe @ (keep ChangeID)</button>
    <button type="button" class="jj-btn" id="jSquash">$ jj squash</button>
    <button type="button" class="jj-btn" id="jRebaseConflict">$ rebase stack onto conflicting main</button>
    <button type="button" class="jj-btn" id="jResolveBase">$ resolve base (propagate R!)</button>
    <button type="button" class="jj-btn undo" id="jUndo">$ jj undo</button>
    <button type="button" class="jj-btn" id="jReset">reset</button>
  </div>

  <svg class="jj-svg" id="jjSvg" viewBox="0 0 780 310" aria-label="Jujutsu @ Commit Graph and Operation Log"></svg>
  <div class="jj-foot" id="jjStatus"></div>
</div>

<script>
(function() {
  var svg = document.getElementById('jjSvg');
  var statEl = document.getElementById('jjStatus');

  var changePool = ['qpvuntsm', 'kkmpptxz', 'zsuskuln', 'royxmykx', 'vruxwmqv', 'yostqsxw'];
  var historyStack = [];
  var S = {};

  function hexSha(seed) {
    var h = 2166136261 ^ seed;
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
    return (h >>> 0).toString(16).padStart(7, '0').slice(0, 7);
  }

  function cloneState(obj) { return JSON.parse(JSON.stringify(obj)); }

  function recordOp(opLabel) {
    historyStack.push(cloneState(S));
    if (historyStack.length > 10) historyStack.shift();
    S.seq += 1;
    S.ops.unshift({ id: hexSha(S.seq * 97).slice(0, 6), cmd: opLabel });
    S.ops = S.ops.slice(0, 5);
  }

  function init() {
    historyStack = [];
    S = {
      seq: 3,
      mainMoved: false,
      mainSha: '4d10a8c',
      wcIndex: 2,
      stack: [
        { cid: 'qpvuntsm', sha: '7e2a91b', desc: 'feat(db): audit table', conflict: false },
        { cid: 'kkmpptxz', sha: '3b18f04', desc: 'feat(repo): batch insert', conflict: false },
        { cid: 'zsuskuln', sha: '9c64e21', desc: 'feat(api): stream route', conflict: false }
      ],
      ops: [
        { id: 'c81f02', cmd: 'new feat(api): stream route' },
        { id: '90a4e1', cmd: 'new feat(repo): batch insert' },
        { id: '11b7d0', cmd: 'init --colocate' }
      ]
    };
    statEl.innerHTML = '<span class="j-acc">[jj @]</span> Click any commit node to move <code>@</code> (<code>jj edit</code>), or test non-blocking conflict rebases + <code>jj undo</code>.';
    render();
  }

  document.getElementById('jNew').onclick = function() {
    if (S.stack.length >= 4) {
      statEl.innerHTML = '<span class="j-warn">[stack=4]</span> Use <code>jj squash</code> to fold a layer before adding more.';
      return;
    }
    recordOp('jj new -m "feat(ui): audit table"');
    var cid = changePool[S.stack.length % changePool.length];
    S.stack.push({
      cid: cid,
      sha: hexSha(S.seq * 41),
      desc: 'feat(ui): filter panel',
      conflict: S.stack[S.stack.length - 1].conflict
    });
    S.wcIndex = S.stack.length - 1;
    statEl.innerHTML = '<span class="j-ok">[jj new]</span> Minted working-copy commit <code>@ ' + cid.slice(0, 3) + '</code> cleanly without creating a branch name.';
    render();
  };

  document.getElementById('jDesc').onclick = function() {
    recordOp('jj describe @');
    var cur = S.stack[S.wcIndex];
    var oldSha = cur.sha;
    cur.desc = cur.desc.replace(' (v2)', '') + ' (v2)';
    // Cascade SHA updates up the stack while Change IDs stay invariant!
    for (var i = S.wcIndex; i < S.stack.length; i++) {
      S.stack[i].sha = hexSha(S.seq * 67 + i);
    }
    statEl.innerHTML = '<span class="j-acc">[invariant Change ID]</span> Commit SHA changed <code>' + oldSha + ' -> ' + cur.sha + '</code> (and auto-rebased descendants), while Change ID <code>' + cur.cid + '</code> stayed identical!';
    render();
  };

  document.getElementById('jSquash').onclick = function() {
    if (S.wcIndex === 0 || S.stack.length <= 1) {
      statEl.innerHTML = '<span class="j-warn">[root of stack]</span> Select an upper commit (<code>@</code> > base) to squash into its parent.';
      return;
    }
    recordOp('jj squash');
    var parent = S.stack[S.wcIndex - 1];
    var child = S.stack[S.wcIndex];
    parent.sha = hexSha(S.seq * 83);
    parent.desc = parent.desc + ' + squashed';
    if (S.wcIndex === S.stack.length - 1) {
      child.sha = hexSha(S.seq * 89);
      child.desc = '(empty) working copy';
    } else {
      S.stack.splice(S.wcIndex, 1);
      S.wcIndex = Math.max(0, S.wcIndex - 1);
    }
    for (var i = S.wcIndex; i < S.stack.length; i++) S.stack[i].sha = hexSha(S.seq * 101 + i);
    statEl.innerHTML = '<span class="j-ok">[jj squash]</span> Folded diff into parent <code>' + parent.cid.slice(0, 3) + '</code> and auto-rebased descendants.';
    render();
  };

  document.getElementById('jRebaseConflict').onclick = function() {
    recordOp('rebase -s ' + S.stack[0].cid.slice(0, 3) + ' -d main');
    S.mainMoved = true;
    S.mainSha = hexSha(S.seq * 131);
    S.stack.forEach(function(c, i) {
      c.sha = hexSha(S.seq * 149 + i);
      c.conflict = true;
    });
    statEl.innerHTML = '<span class="j-warn">[algebraic conflict A-O+B]</span> Rebase onto <code>main (' + S.mainSha + ')</code> SUCCEEDED in 1 step! All ' + S.stack.length + ' commits recorded conflict trees without halting.';
    render();
  };

  document.getElementById('jResolveBase').onclick = function() {
    if (!S.stack[0].conflict) {
      statEl.innerHTML = '<span class="j-acc">[no conflict]</span> Click "rebase stack onto conflicting main" first to trigger an algebraic conflict.';
      return;
    }
    recordOp('squash resolution R -> ' + S.stack[0].cid.slice(0, 3));
    S.stack.forEach(function(c, i) {
      c.conflict = false;
      c.sha = hexSha(S.seq * 173 + i);
    });
    statEl.innerHTML = '<span class="j-ok">[T\' = T - (A-O+B) + R]</span> Resolved conflict in base <code>' + S.stack[0].cid.slice(0, 3) + '</code> -> resolution propagated cleanly through ALL descendant commits!';
    render();
  };

  document.getElementById('jUndo').onclick = function() {
    if (historyStack.length === 0) {
      statEl.innerHTML = '<span class="j-warn">[op root]</span> Already at initial operation snapshot.';
      return;
    }
    S = historyStack.pop();
    statEl.innerHTML = '<span class="j-ok">[jj undo]</span> Atomically restored prior repository View from <code>.jj/repo/op_store</code>!';
    render();
  };

  document.getElementById('jReset').onclick = init;

  function curve(x1, y1, x2, y2, col) {
    var dy = Math.abs(y2 - y1) * 0.45;
    return '<path d="M ' + x1 + ' ' + y1 + ' C ' + x1 + ' ' + (y1 + dy) + ', ' + x2 + ' ' + (y2 - dy) + ', ' + x2 + ' ' + y2 +
      '" fill="none" stroke="' + col + '" stroke-width="2"/>';
  }

  function render() {
    var border = 'var(--docs-border, #cbd5e1)';
    var fg = 'var(--docs-fg, #0f172a)';
    var muted = 'var(--docs-muted, #64748b)';
    var acc = 'var(--docs-accent, #0ea5e9)';
    var bg = 'var(--docs-bg, #ffffff)';

    var h = '<defs><pattern id="jDots" width="18" height="18" patternUnits="userSpaceOnUse">' +
      '<circle cx="2" cy="2" r="1" fill="' + border + '" opacity="0.65"/></pattern></defs>' +
      '<rect width="780" height="310" fill="url(#jDots)"/>';

    // Trunk base
    var rootY = 272;
    h += '<circle cx="88" cy="' + rootY + '" r="18" fill="' + bg + '" stroke="' + muted + '" stroke-width="2"/>' +
      '<text x="88" y="' + (rootY + 4) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + fg + '">◆ root</text>';

    var baseParentX = 88, baseParentY = rootY;
    if (S.mainMoved) {
      h += curve(88, rootY - 18, 88, 206 + 18, acc);
      h += '<circle cx="88" cy="206" r="19" fill="' + bg + '" stroke="' + acc + '" stroke-width="2.2"/>' +
        '<text x="88" y="203" text-anchor="middle" font-size="9" font-weight="700" fill="' + acc + '">◆ main</text>' +
        '<text x="88" y="214" text-anchor="middle" font-size="8.2" fill="' + fg + '">' + S.mainSha.slice(0, 5) + '</text>';
      baseParentX = 88;
      baseParentY = 206;
    } else {
      h += '<rect x="58" y="293" width="60" height="14" rx="3" fill="' + acc + '"/><text x="88" y="303" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff">main</text>';
    }

    // Stack nodes bottom-up (index 0 at bottom, top of stack at top)
    var n = S.stack.length;
    S.stack.forEach(function(c, i) {
      var y = 244 - i * 64;
      var x = 285;
      var px = (i === 0) ? baseParentX : 285;
      var py = (i === 0) ? (baseParentY - 18) : (244 - (i - 1) * 64 - 22);
      var stroke = c.conflict ? '#f59e0b' : (i === S.wcIndex ? '#10b981' : acc);

      if (i === 0) {
        h += '<path d="M ' + (x - 125) + ' ' + y + ' C 125 ' + y + ', ' + px + ' ' + py + ', ' + px + ' ' + py + '" fill="none" stroke="' + stroke + '" stroke-width="2"/>';
      } else {
        h += '<line x1="' + x + '" y1="' + (y + 22) + '" x2="' + x + '" y2="' + py + '" stroke="' + stroke + '" stroke-width="2"/>';
      }

      var glyph = c.conflict ? '×' : (i === S.wcIndex ? '@' : '○');
      h += '<g class="jj-node" data-jidx="' + i + '">' +
        '<rect x="' + (x - 125) + '" y="' + (y - 22) + '" width="295" height="44" rx="7" fill="' + bg + '" stroke="' + stroke + '" stroke-width="' + (i === S.wcIndex ? '2.5' : '1.8') + '"/>' +
        '<text x="' + (x - 112) + '" y="' + (y - 4) + '" font-size="11.5" font-weight="700" fill="' + stroke + '">' + glyph + ' ' + c.cid.slice(0, 3) + '</text>' +
        '<text x="' + (x - 70) + '" y="' + (y - 4) + '" font-size="10.5" fill="' + muted + '">' + c.cid.slice(3) + ' · sha:' + c.sha + '</text>' +
        '<text x="' + (x - 112) + '" y="' + (y + 13) + '" font-size="10" fill="' + fg + '">' + c.desc + (c.conflict ? ' [A-O+B]' : '') + '</text>' +
        '</g>';
    });

    // Right panel: Transactional Operation Log (`jj op log`)
    h += '<rect x="515" y="24" width="245" height="262" rx="8" fill="' + bg + '" stroke="' + border + '" stroke-width="1.6"/>' +
      '<text x="529" y="46" font-size="10.8" font-weight="700" fill="' + fg + '">jj op log (.jj/repo/op_store)</text>' +
      '<line x1="515" y1="56" x2="760" y2="56" stroke="' + border + '"/>';

    S.ops.forEach(function(op, idx) {
      var oy = 80 + idx * 42;
      var isHeadOp = (idx === 0);
      if (idx > 0) h += '<line x1="536" y1="' + (oy - 28) + '" x2="536" y2="' + (oy - 8) + '" stroke="' + muted + '" stroke-width="1.5"/>';
      h += '<circle cx="536" cy="' + oy + '" r="6" fill="' + (isHeadOp ? '#10b981' : bg) + '" stroke="' + (isHeadOp ? '#10b981' : muted) + '" stroke-width="1.8"/>' +
        '<text x="550" y="' + (oy - 2) + '" font-size="10" font-weight="700" fill="' + (isHeadOp ? acc : fg) + '">' + (isHeadOp ? '@ ' : '  ') + op.id + '</text>' +
        '<text x="550" y="' + (oy + 11) + '" font-size="9.3" fill="' + muted + '">' + op.cmd.slice(0, 29) + '</text>';
    });

    svg.innerHTML = h;
    svg.querySelectorAll('.jj-node').forEach(function(g) {
      g.onclick = function() {
        var idx = Number(g.getAttribute('data-jidx'));
        recordOp('jj edit ' + S.stack[idx].cid.slice(0, 3));
        S.wcIndex = idx;
        statEl.innerHTML = '<span class="j-acc">[jj edit]</span> Checked out working copy <code>@ -> ' + S.stack[idx].cid + '</code> (any edits here auto-rebase upper commits!).';
        render();
      };
    });
  }

  init();
})();
</script>
```

---

## 5. Multi-Agent Guardrails with Jujutsu Workspaces

<doc-steps>

<doc-step title="Protect Shared Trunk Commits via immutable_heads()">

Jujutsu prevents rewriting `main`, `master`, or `trunk()` out of the box (`immutable_heads()` revset). Never pass `--ignore-immutable` in automated agent scripts—doing so rewrites public commit SHAs already pushed to origin.

</doc-step>

<doc-step title="Spawn Lightweight Agent Workspaces with jj workspace add">

Give parallel coding agents isolated working copies sharing `.jj/repo` via `jj workspace add ../ws-agent-1 --name agent-1`. Pair with the same APFS `cp -Rc` Copy-on-Write dependency cloning and deterministic port hashing from [Module 02](./02-GIT-WORKTREES-FOR-PARALLEL-AI-AGENTS.md): if an agent workspace becomes stale after another agent rewrites shared commits, run `jj workspace update-stale` to reconcile its `@` view cleanly.

</doc-step>

<doc-step title="Bound Auto-Snapshotting for Build Outputs">

Ensure untracked build directories (`node_modules/`, `.next/`, `target/`, `*.parquet`) are listed in `.gitignore` **before** agents run builds, and keep `snapshot.max-new-file-size = "1MiB"` in `~/.config/jj/config.toml` so `jj` refuses to snapshot multi-megabyte generated artifacts into `.git/objects`.

</doc-step>

</doc-steps>
