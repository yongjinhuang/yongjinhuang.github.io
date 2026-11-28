# Git Worktrees for Parallel AI Agents

Running 3 to 5 concurrent coding agents (Claude Code, Codex, background CI healers) requires giving every agent its own **POSIX directory, `HEAD`, staging `.git/index`, dev-server port, and dependency tree**—without duplicating gigabytes of `.git/objects` history or waiting 90 seconds per worktree for `npm ci` / `cargo build`. `git worktree` paired with filesystem Copy-on-Write (CoW) reflinks solves this with near-zero disk and sub-second startup latency.

---

## 1. Internal `.git/worktrees/<id>` Pointer Architecture

When you run `git worktree add ../wt-auth -b feat/auth`, Git does **not** clone `.git/objects`. Instead, `../wt-auth/.git` is created as a **single-line plain-text pointer file**:

```text
gitdir: /Users/dev/hub/repo.git/worktrees/wt-auth
```

Inside `/Users/dev/hub/repo.git/worktrees/wt-auth/`, Git allocates only the per-worktree state machine while `commondir` points `../..` back to the shared object store:

| Shared Across All Worktrees (`commondir`) | Strictly Isolated Per Worktree (`worktrees/<id>/`) |
| :--- | :--- |
| `objects/` (loose blobs/trees/commits + `.pack` files) | `HEAD` (current symbolic ref or detached OID) |
| `refs/heads/*`, `refs/tags/*`, `refs/remotes/*` | `index` (staging `DIRC` stat cache & `index.lock`) |
| `rr-cache/` (`git rerere` conflict resolutions) | `logs/HEAD` (per-worktree `HEAD@{n}` reflog) |
| `config` (unless `extensions.worktreeConfig = true`) | `rebase-merge/`, `MERGE_HEAD`, `CHERRY_PICK_HEAD`, `BISECT_*` |

### The Single-Worktree Branch Lock Invariant
Git refuses to check out the same branch in two worktrees simultaneously (`fatal: 'feat/auth' is already used by worktree at ...`). If Worktree A committed to `feat/auth` while Worktree B also pointed `HEAD -> refs/heads/feat/auth`, Worktree B's `.git/index` and working files would immediately appear as an **inverted diff reverting Worktree A's commit**. For read-only inspection, benchmarking, or review agents against `main`, bypass branch locking with **`--detach`**:

```bash
git worktree add --detach ../wt-reviewer origin/main
```

---

## 2. Topology Choice: Bare-Repo Hub vs Sibling Worktrees

> [!WARNING]
> **Never nest worktrees inside an active working copy** (e.g., `./.worktrees/agent-1`). Upward config resolvers in TypeScript (`tsconfig.json`), ESLint flat configs, Next.js/Turbopack, and Cargo workspace roots walk parent directories, causing nested worktrees to inherit parent lockfiles or trigger double file-watcher storms.

<doc-tabs>

<doc-tab title="Pattern A: Sibling Worktrees (Zero Migration)">

Keep your primary repository at `~/code/app` on `main`, and spawn agent worktrees in a dedicated sibling folder `~/code/app-wt/<agent-slug>`:

```bash
# Inside ~/code/app — create isolated branch + sibling directory in one atomic step
git worktree add ../app-wt/claude-oauth -b feat/oauth origin/main

# List active worktrees, locked states, and checked-out SHAs
git worktree list

# Clean teardown after PR merge (deletes directory + unregisters .git/worktrees/<id>)
git worktree remove ../app-wt/claude-oauth && git worktree prune
```

</doc-tab>

<doc-tab title="Pattern B: Dedicated Bare-Repo Hub (.bare)">

For repositories driven primarily by parallel agent fleets, store the bare Git database in `~/code/app/.bare` with no primary working tree at the root:

```bash
mkdir -p ~/code/app && cd ~/code/app
git clone --bare git@github.com:org/app.git .bare
printf "gitdir: ./.bare\n" > .git

# CRITICAL FIX: git clone --bare omits remote fetch refspecs by default!
git config remote.origin.fetch "+refs/heads/*:refs/remotes/origin/*"
git fetch origin

# Spawn clean peer worktrees side-by-side
git worktree add ./main main
git worktree add ./agent-1 -b feat/billing origin/main
```

</doc-tab>

</doc-tabs>

---

## 3. Zero-Disk Instant Dependencies via APFS / Reflink Copy-on-Write

Symlinking `node_modules` across worktrees fails because Node.js resolves realpaths (`fs.realpathSync`), causing peer dependencies inside `../app/node_modules` to import source files from the wrong worktree. Instead, clone dependency directories using **filesystem Copy-on-Write (CoW) extent sharing**:

- **macOS (APFS)**: `cp -Rc ../app/node_modules ./node_modules` invokes `clonefile(2)`, duplicating only directory metadata entries in $\sim 250\text{ ms}$ while sharing 100% of 4 KB NVMe data blocks.
- **Linux (Btrfs / XFS / ZFS)**: `cp -a --reflink=auto ../app/node_modules ./node_modules` invokes `ioctl(FICLONE)`.

For baseline dependency footprint $B_{\text{deps}}$, $N$ concurrent worktrees, and per-agent mutated block fraction $\delta \in [0, 1]$, physical NVMe allocation is:

$$D_{\text{CoW}}(N) = B_{\text{deps}}\bigl(1 + (N - 1)\delta\bigr) \qquad \Longrightarrow \qquad \text{Savings} = 1 - \frac{1 + (N - 1)\delta}{N}$$

With $B_{\text{deps}} = 1.60\text{ GB}$ (`node_modules` + `.next/cache`), $N = 5$ agents, and $\delta = 0.03$, $D_{\text{CoW}}(5) = 1.79\text{ GB}$ instead of $8.00\text{ GB}$ (**77.6% physical disk saved**, $0\text{ s}$ network download).

---

## 4. Deterministic Port & Schema Hashing (`wt-spawn`)

Parallel agents running `npm run dev` or integration tests collide on `localhost:3000` and shared local Postgres databases unless each worktree derives deterministic, collision-resistant offsets from its slug $s$:

$$p_{\text{app}}(s) = 3100 + \bigl(\operatorname{H}_{32}(s) \bmod 800\bigr), \qquad p_{\text{inspect}}(s) = 9300 + \bigl(\operatorname{H}_{32}(s) \bmod 600\bigr)$$

```bash
#!/usr/bin/env bash
# wt-spawn <slug> <branch-name> [base-ref]
set -euo pipefail
SLUG="$1"; BRANCH="$2"; BASE="${3:-origin/main}"
ROOT="$(git rev-parse --show-toplevel)"
WT_DIR="$(dirname "$ROOT")/$(basename "$ROOT")-wt/$SLUG"

git fetch origin --quiet
git worktree add "$WT_DIR" -b "$BRANCH" "$BASE"

# Instant Copy-on-Write clone of heavy untracked dependency caches
for cache_dir in node_modules .venv target; do
  if [ -d "$ROOT/$cache_dir" ]; then
    cp -Rc "$ROOT/$cache_dir" "$WT_DIR/$cache_dir" 2>/dev/null \
      || cp -a --reflink=auto "$ROOT/$cache_dir" "$WT_DIR/$cache_dir"
  fi
done

# Deterministic port & DB schema derivation via SHA-256 prefix
HASH_HEX="$(printf '%s' "$SLUG" | shasum -a 256 | cut -c1-6)"
OFFSET=$(( 16#$HASH_HEX % 800 ))
APP_PORT=$(( 3100 + OFFSET ))
cat > "$WT_DIR/.env.local" <<EOF
PORT=$APP_PORT
DATABASE_SCHEMA=wt_${HASH_HEX}
COMPOSE_PROJECT_NAME=wt_${SLUG}
EOF
printf "Worktree ready: %s | branch=%s | http://localhost:%d\n" "$WT_DIR" "$BRANCH" "$APP_PORT"
```

---

## 5. Interactive Multi-Agent Worktree Fleet & CoW Topology Sandbox

Spawn parallel agent worktrees, commit independently without `.git/index.lock` contention, trigger Copy-on-Write extent splits, and test Git's branch-checkout lock guard live on the spatial pointer graph.

```html preview title="Multi-Agent Worktree Hub, Deterministic Port & APFS CoW Sandbox"
<style>
  .wt-wrap {
    border: 1px solid var(--docs-border, #cbd5e1);
    border-radius: 10px;
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #0f172a);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    overflow: hidden;
  }
  .wt-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 9px 12px;
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    background: color-mix(in srgb, var(--docs-fg, #0f172a) 3%, var(--docs-bg, #ffffff));
  }
  .wt-btn {
    padding: 4px 9px;
    font-size: 11px;
    border-radius: 5px;
    border: 1px solid var(--docs-border, #cbd5e1);
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #0f172a);
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s;
  }
  .wt-btn:hover {
    border-color: var(--docs-accent, #0ea5e9);
    background: color-mix(in srgb, var(--docs-accent, #0ea5e9) 9%, var(--docs-bg, #ffffff));
  }
  svg.wt-svg { display: block; width: 100%; height: auto; }
  .wt-node { cursor: pointer; }
  .wt-node:hover rect { stroke-width: 2.5px; }
  .wt-footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    font-size: 11px;
    border-top: 1px solid var(--docs-border, #cbd5e1);
    background: color-mix(in srgb, var(--docs-fg, #0f172a) 2.5%, var(--docs-bg, #ffffff));
  }
  .wt-accent { color: var(--docs-accent, #0ea5e9); font-weight: 700; }
  .wt-ok { color: #10b981; font-weight: 700; }
  .wt-err { color: #ef4444; font-weight: 700; }
</style>

<div class="wt-wrap">
  <div class="wt-bar">
    <button type="button" class="wt-btn" id="wtSpawn">$ wt-spawn agent (+CoW)</button>
    <button type="button" class="wt-btn" id="wtCommit">$ commit on selected WT</button>
    <button type="button" class="wt-btn" id="wtCowDelta">$ install pkg (+CoW delta)</button>
    <button type="button" class="wt-btn" id="wtLockTest">$ checkout duplicate branch</button>
    <button type="button" class="wt-btn" id="wtMerge">$ merge & worktree remove</button>
    <button type="button" class="wt-btn" id="wtReset">reset</button>
  </div>

  <svg class="wt-svg" id="wtSvg" viewBox="0 0 780 315" aria-label="Bare Hub and Linked Worktree Fleet Graph"></svg>

  <div class="wt-footer">
    <div id="wtMsg"></div>
    <div id="wtDisk"></div>
  </div>
</div>

<script>
(function() {
  var svg = document.getElementById('wtSvg');
  var msgEl = document.getElementById('wtMsg');
  var diskEl = document.getElementById('wtDisk');

  var presets = [
    { slug: 'claude-oauth', branch: 'feat/oauth' },
    { slug: 'codex-billing', branch: 'fix/stripe-idem' },
    { slug: 'claude-query', branch: 'perf/pg-index' },
    { slug: 'codex-ui', branch: 'feat/cmd-k' },
    { slug: 'reviewer-ro', branch: 'HEAD (detached)' }
  ];

  var S = {};
  function hash32(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeWt(spec, baseSha) {
    var h = hash32(spec.slug);
    var port = 3100 + (h % 800);
    var schema = 'wt_' + h.toString(16).padStart(6, '0').slice(0, 6);
    var sha = (h ^ 0x5a17).toString(16).slice(0, 7);
    return {
      slug: spec.slug,
      branch: spec.branch,
      sha: sha,
      baseSha: baseSha,
      commits: 1,
      port: port,
      schema: schema,
      deltaGb: 0.02,
      lockAlert: false
    };
  }

  function init() {
    S = {
      mainSha: '9a41c0e',
      baseGb: 1.60,
      nextIdx: 2,
      selected: 0,
      wts: [
        makeWt(presets[0], '9a41c0e'),
        makeWt(presets[1], '9a41c0e')
      ]
    };
    msgEl.innerHTML = '<span class="wt-ok">[ready]</span> Click a worktree node to focus it, or spawn up to 5 concurrent agent worktrees.';
    render();
  }

  document.getElementById('wtSpawn').onclick = function() {
    if (S.wts.length >= 5) {
      msgEl.innerHTML = '<span class="wt-err">[limit]</span> 5 parallel agent worktrees active; merge & prune one to reclaim slot.';
      return;
    }
    var spec = presets[S.nextIdx % presets.length];
    S.nextIdx += 1;
    var w = makeWt(spec, S.mainSha);
    S.wts.push(w);
    S.selected = S.wts.length - 1;
    msgEl.innerHTML = '<span class="wt-ok">[cp -Rc CoW]</span> Spawned <code>' + w.slug + '</code> on <code>:' + w.port + '</code> (' + w.schema + ') in 240 ms (+0.02 GB physical).';
    render();
  };

  document.getElementById('wtCommit').onclick = function() {
    var w = S.wts[S.selected];
    if (!w) return;
    w.lockAlert = false;
    w.commits += 1;
    w.sha = hash32(w.slug + '-' + w.commits).toString(16).padStart(7, '0').slice(0, 7);
    msgEl.innerHTML = '<span class="wt-accent">[' + w.slug + ']</span> Committed <code>' + w.sha + '</code> via private <code>worktrees/' + w.slug + '/index</code>.';
    render();
  };

  document.getElementById('wtCowDelta').onclick = function() {
    var w = S.wts[S.selected];
    if (!w) return;
    w.lockAlert = false;
    w.deltaGb = +(w.deltaGb + 0.08).toFixed(2);
    msgEl.innerHTML = '<span class="wt-accent">[APFS CoW split]</span> <code>' + w.slug + '</code> mutated package extents (+80 MB physical; 1.60 GB base still shared).';
    render();
  };

  document.getElementById('wtLockTest').onclick = function() {
    if (S.wts.length < 2) return;
    var targetIdx = (S.selected + 1) % S.wts.length;
    var src = S.wts[S.selected];
    var dst = S.wts[targetIdx];
    src.lockAlert = true;
    msgEl.innerHTML = '<span class="wt-err">fatal:</span> <code>\'' + dst.branch + '\'</code> is already checked out at <code>../wt/' + dst.slug + '</code>! Branch lock prevented index desync.';
    render();
  };

  document.getElementById('wtMerge').onclick = function() {
    if (S.wts.length <= 1) {
      msgEl.innerHTML = '<span class="wt-err">[keep >= 1]</span> Spawn another worktree before pruning the last active agent.';
      return;
    }
    var w = S.wts[S.selected];
    S.mainSha = w.sha;
    S.wts.splice(S.selected, 1);
    S.selected = Math.max(0, S.selected - 1);
    msgEl.innerHTML = '<span class="wt-ok">[merged & pruned]</span> Fast-forwarded <code>main -> ' + S.mainSha + '</code> and ran <code>git worktree remove ' + w.slug + '</code>.';
    render();
  };

  document.getElementById('wtReset').onclick = init;

  function bez(x1, y1, x2, y2, col, dash) {
    var dx = Math.abs(x2 - x1) * 0.45;
    return '<path d="M ' + x1 + ' ' + y1 + ' C ' + (x1 + dx) + ' ' + y1 + ', ' + (x2 - dx) + ' ' + y2 + ', ' + x2 + ' ' + y2 +
      '" fill="none" stroke="' + col + '" stroke-width="1.9" ' + (dash ? 'stroke-dasharray="4 3"' : '') + '/>';
  }

  function render() {
    var border = 'var(--docs-border, #cbd5e1)';
    var fg = 'var(--docs-fg, #0f172a)';
    var muted = 'var(--docs-muted, #64748b)';
    var acc = 'var(--docs-accent, #0ea5e9)';
    var bg = 'var(--docs-bg, #ffffff)';

    var h = '<defs><pattern id="wtDots" width="18" height="18" patternUnits="userSpaceOnUse">' +
      '<circle cx="2" cy="2" r="1" fill="' + border + '" opacity="0.65"/></pattern></defs>' +
      '<rect width="780" height="315" fill="url(#wtDots)"/>';

    // Central .bare hub
    h += '<rect x="24" y="54" width="176" height="206" rx="10" fill="' + bg + '" stroke="' + acc + '" stroke-width="2.2"/>' +
      '<text x="112" y="79" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + fg + '">repo.git (commondir)</text>' +
      '<rect x="38" y="92" width="148" height="44" rx="6" fill="none" stroke="' + border + '"/>' +
      '<text x="112" y="111" text-anchor="middle" font-size="10" font-weight="700" fill="' + acc + '">main @ ' + S.mainSha + '</text>' +
      '<text x="112" y="126" text-anchor="middle" font-size="9.5" fill="' + muted + '">shared objects/ & pack/</text>' +
      '<rect x="38" y="148" width="148" height="46" rx="6" fill="none" stroke="#10b981"/>' +
      '<text x="112" y="167" text-anchor="middle" font-size="10" font-weight="700" fill="#10b981">APFS Base Extents</text>' +
      '<text x="112" y="183" text-anchor="middle" font-size="9.5" fill="' + muted + '">1.60 GB shared blocks</text>' +
      '<text x="112" y="218" text-anchor="middle" font-size="9.3" fill="' + muted + '">worktrees/&lt;id&gt;/ registry</text>' +
      '<text x="112" y="236" text-anchor="middle" font-size="9.3" fill="' + fg + '">' + S.wts.length + ' active branch locks</text>';

    var count = S.wts.length;
    var gap = Math.min(58, 250 / Math.max(1, count));
    var startY = 157 - ((count - 1) * gap) / 2;

    S.wts.forEach(function(w, i) {
      var y = startY + i * gap;
      var isSel = (i === S.selected);
      var edgeCol = w.lockAlert ? '#ef4444' : (isSel ? acc : muted);

      // Commit node in DAG mid-column
      var cx = 296 + Math.min(3, w.commits - 1) * 26;
      h += bez(200, 114, cx - 28, y, edgeCol, false);
      h += '<circle cx="' + cx + '" cy="' + y + '" r="17" fill="' + bg + '" stroke="' + edgeCol + '" stroke-width="2"/>' +
        '<text x="' + cx + '" y="' + (y + 3) + '" text-anchor="middle" font-size="8.8" font-weight="700" fill="' + fg + '">' + w.sha.slice(0, 5) + '</text>';

      // Reflink dashed line from base extents + gitdir pointer
      h += bez(200, 171, 418, y + 6, '#10b981', true);
      h += bez(cx + 17, y, 418, y - 4, edgeCol, false);

      var boxStroke = w.lockAlert ? '#ef4444' : (isSel ? acc : border);
      h += '<g class="wt-node" data-idx="' + i + '">' +
        '<rect x="418" y="' + (y - 23) + '" width="340" height="46" rx="7" fill="' + bg + '" stroke="' + boxStroke + '" stroke-width="' + (isSel ? '2.4' : '1.6') + '"/>' +
        '<text x="430" y="' + (y - 4) + '" font-size="11" font-weight="700" fill="' + fg + '">../wt/' + w.slug + ' [' + w.branch + ']</text>' +
        '<text x="746" y="' + (y - 4) + '" text-anchor="end" font-size="10" font-weight="700" fill="' + acc + '">:' + w.port + '</text>' +
        '<text x="430" y="' + (y + 13) + '" font-size="9.6" fill="' + muted + '">commits:' + w.commits + ' · db:' + w.schema + ' · CoW delta:+' + w.deltaGb.toFixed(2) + ' GB</text>' +
        '</g>';
    });

    svg.innerHTML = h;
    svg.querySelectorAll('.wt-node').forEach(function(g) {
      g.onclick = function() {
        S.selected = Number(g.getAttribute('data-idx'));
        S.wts[S.selected].lockAlert = false;
        render();
      };
    });

    var naiveGb = S.wts.length * S.baseGb;
    var cowGb = S.baseGb + S.wts.reduce(function(accVal, w) { return accVal + w.deltaGb; }, 0);
    var pct = Math.round((1 - cowGb / naiveGb) * 100);
    diskEl.innerHTML = 'NVMe Physical: <span class="wt-ok">' + cowGb.toFixed(2) + ' GB</span> vs Naive ' + naiveGb.toFixed(2) + ' GB (' + pct + '% saved)';
  }

  init();
})();
</script>
```

---

## 6. Operational Failure Modes & Hygiene Checklist

<doc-steps>

<doc-step title="Enable Per-Worktree Git Config When Agents Need Custom Hooks">

By default, `.git/config` is shared across all worktrees—setting `core.hooksPath` in one agent worktree mutates every sibling worktree. Run `git config extensions.worktreeConfig true`, then write worktree-local settings via `git config --worktree user.name "claude-agent-1"`.

</doc-step>

<doc-step title="Lock Worktrees on Removable Drives or Long Background Jobs">

If an external volume unmounts temporarily, `git worktree prune` can mistake its administrative entry for a deleted directory. Protect long-lived workspaces with `git worktree lock --reason "overnight benchmark" ../app-wt/bench`.

</doc-step>

<doc-step title="Garbage-Collect Merged Agent Worktrees Daily">

Never delete a worktree folder with plain `rm -rf` alone—that leaves stale `HEAD` locks inside `.bare/worktrees/<id>` blocking branch deletion (`git branch -d`). Always run `git worktree remove <path>` (or follow accidental `rm -rf` immediately with `git worktree prune -v`).

</doc-step>

</doc-steps>
