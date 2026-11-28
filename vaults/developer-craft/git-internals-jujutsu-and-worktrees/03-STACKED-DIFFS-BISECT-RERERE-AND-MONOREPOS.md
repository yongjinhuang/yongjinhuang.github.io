# Stacked Diffs, Bisect, Rerere & Monorepos

High-velocity engineering teams and autonomous coding agents share two operational Failure Modes at scale: **1,500-line unreviewable pull requests** that sit conflicted for days, and **50 GB monorepos** where `git status`, `git clone`, and manual regression hunting grind local iteration to a halt. Modern Git (2.38+) solves both natively via `--update-refs` stacked rebases, `git bisect run` binary DAG probes, `.git/rr-cache` conflict memorization, and blobless cone-mode checkouts.

---

## 1. 200-Line Stacked PRs with `git rebase --update-refs`

Empirical code-review telemetry consistently shows defect detection peaking below ~250 lines of changed code while review turnaround degrades super-linearly past 500 lines. **Stacked diffs** split a vertical feature into $k$ dependent branches (`stack/01-schema` $\to$ `stack/02-repo` $\to$ `stack/03-api` $\to$ `stack/04-ui`), each targeting its parent branch on GitHub.

Historically, amending review feedback in `stack/01-schema` rewrote its SHA (`c1` $\to$ `c1'`) and stranded upper branches (`02`, `03`, `04`) on orphaned ancestors. Git 2.38+ eliminates manual cascading rebases via **`rebase.updateRefs`**:

```bash
# Enable globally once — injects `update-ref` directives into interactive rebase todo lists
git config --global rebase.updateRefs true
git config --global merge.conflictStyle zdiff3
```

When checked out on the top branch (`stack/04-ui`), running `git rebase -i origin/main` generates a `.git/rebase-merge/git-rebase-todo` sheet containing automatic ref migrations:

```text
pick a10c42e feat(schema): add idempotency_keys table
update-ref refs/heads/stack/01-schema

pick 7b91e04 feat(repo): implement optimistic lock query
update-ref refs/heads/stack/02-repo

pick 3f88d12 feat(api): expose POST /v2/charges
update-ref refs/heads/stack/03-api

pick 9c204fa feat(ui): checkout retry banner
```

<doc-tabs>

<doc-tab title="Push Entire Stack Safely">

Never use bare `git push --force` on stacked branches—if a teammate or review bot pushed a fixup commit to `stack/02-repo`, `--force` overwrites it silently. Combine `--force-with-lease` and `--force-if-includes`:

```bash
git push origin \
  stack/01-schema stack/02-repo stack/03-api stack/04-ui \
  --force-with-lease --force-if-includes
```

</doc-tab>

<doc-tab title="Recover After GitHub Squash-Merge">

When GitHub **Squash-Merges** `stack/01-schema` into `main`, `main` receives a brand-new squashed SHA `s1`. Plain `git rebase origin/main` tries to replay `stack/01-schema`'s original commits again and conflicts! Use **`--onto`** to drop the merged base cleanly:

```bash
git fetch origin
# Transplant commits (stack/01-schema..stack/04-ui] directly onto origin/main
git rebase --onto origin/main stack/01-schema stack/04-ui --update-refs
git branch -D stack/01-schema
```

</doc-tab>

</doc-tabs>

---

## 2. Automated Bug Hunting with `git bisect run`

Given a known-good commit $c_{\text{good}}$ ($f(c_{\text{good}}) = 0$) and a broken commit $c_{\text{bad}}$ ($f(c_{\text{bad}}) = 1$) separated by $N$ commits, `git bisect` locates the **exact first bad commit** $c^*$ in logarithmic steps:

$$K(N) = \lceil \log_2 N \rceil \quad \Longrightarrow \quad K(1{,}024) = 10\text{ probes}, \qquad K(32{,}768) = 15\text{ probes}$$

Even on non-linear merge DAGs, Git computes for each candidate commit $x$ the inclusive ancestor count $|A(x)|$ within the suspect subgraph and selects $\arg\min_x \bigl||A(x)| - N/2\bigr|$, halving the remaining DAG volume regardless of merge diamonds.

### Exit-Code Contract for Unattended `git bisect run`
The most dangerous trap in automated bisection is an intermediate commit that **fails to compile** (returning exit code `1`), which tricks `bisect` into treating a broken build as the target regression! Honor Git's four-state exit protocol:

- **`exit 0`**: Commit is **GOOD** (advance lower bound).
- **`exit 1..124, 126..127`**: Commit is **BAD** (rewind upper bound).
- **`exit 125`**: **`BISECT_SKIP`** — build/setup failed unrelated to the test; Git scores adjacent commits and probes around the broken node!
- **`exit >= 128`** (e.g., `255`): **ABORT** bisection immediately.

```bash
#!/usr/bin/env bash
# bisect-probe.sh — run via: git bisect start HEAD v2.4.0 && git bisect run ./bisect-probe.sh
npm run build --silent || exit 125          # Uncompilable commit -> SKIP (125), never BAD (1)!
npx vitest run src/billing/tax.test.ts      # Returns 0 (GOOD) or 1 (BAD)
```

---

## 3. `git rerere` Conflict Cache & Monorepo Acceleration

### Memorizing Conflict Resolutions (`.git/rr-cache`)
During multi-branch stacked rebases, resolving the exact same 3-way conflict repeatedly is eliminated by `git config --global rerere.enabled true` and `rerere.autoupdate true`. Git hashes normalized conflict hunks (stripping branch names) into `.git/rr-cache/<id>/preimage` and records your resolved file as `postimage`.

> [!WARNING]
> **Silent Bad `rerere` Replay**: If you accidentally save an incorrect conflict resolution, `git reset --hard` or `git rebase --abort` **does not purge `.git/rr-cache`**—Git will keep re-applying the broken resolution on every retry! Purge a poisoned cache entry via:
> `git checkout --conflict=zdiff3 path/to/file.ts && git rerere forget path/to/file.ts`

### Scaling to $10^6$-File Monorepos

| Bottleneck | Naive `git clone` Cost | Modern Monorepo Flag / Mechanism | Complexity / Speedup |
| :--- | :--- | :--- | :--- |
| **Clone Network I/O** | Downloads every historical blob ($50\text{ GB}+$) | `git clone --filter=blob:none <url>` | Downloads commits + trees only; fetches blobs lazily on checkout ($8\times\text{--}15\times$ smaller) |
| **Working Tree Size** | Materializes $10^6$ files into `.git/index` | `git sparse-checkout set --cone apps/web packages/ui` | Sets `SKIP_WORKTREE` bit via $O(d)$ directory prefix hash lookups |
| **`git status` Latency** | $10^6$ sequential `lstat(2)` syscalls ($\sim 4.2\text{ s}$) | `git config core.fsmonitor true` (or `scalar register`) | Subscribes to OS FSEvents/inotify daemon; queries only dirty paths ($< 40\text{ ms}$) |

---

## 4. Interactive Stacked `--update-refs` & `git bisect` DAG Simulator

Switch between **Stacked-Diff Rebase** (compare `--update-refs` OFF vs ON during mid-stack amends) and **`git bisect run` Binary Search** (plant a bug anywhere in a 16-commit DAG containing an `exit 125` broken build and watch $\lceil \log_2 16 \rceil = 4$ probes isolate the culprit).

```html preview title="Stacked-Diff --update-refs & git bisect run DAG Simulator"
<style>
  .sb-shell {
    border: 1px solid var(--docs-border, #cbd5e1);
    border-radius: 10px;
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #0f172a);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    overflow: hidden;
  }
  .sb-head, .sb-cmds {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    background: color-mix(in srgb, var(--docs-fg, #0f172a) 3%, var(--docs-bg, #ffffff));
  }
  .sb-cmds { justify-content: flex-start; background: color-mix(in srgb, var(--docs-fg, #0f172a) 1.5%, var(--docs-bg, #ffffff)); }
  .sb-tab, .sb-btn {
    padding: 4px 9px;
    font-size: 11px;
    border-radius: 5px;
    border: 1px solid var(--docs-border, #cbd5e1);
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #0f172a);
    cursor: pointer;
  }
  .sb-tab.active {
    border-color: var(--docs-accent, #0ea5e9);
    color: var(--docs-accent, #0ea5e9);
    background: color-mix(in srgb, var(--docs-accent, #0ea5e9) 13%, var(--docs-bg, #ffffff));
    font-weight: 700;
  }
  .sb-btn:hover { border-color: var(--docs-accent, #0ea5e9); }
  svg.sb-svg { display: block; width: 100%; height: auto; }
  .b-node { cursor: pointer; }
  .sb-foot {
    padding: 8px 12px;
    font-size: 11px;
    border-top: 1px solid var(--docs-border, #cbd5e1);
    background: color-mix(in srgb, var(--docs-fg, #0f172a) 3%, var(--docs-bg, #ffffff));
  }
  .c-acc { color: var(--docs-accent, #0ea5e9); font-weight: 700; }
  .c-ok { color: #10b981; font-weight: 700; }
  .c-warn { color: #f59e0b; font-weight: 700; }
  .c-bad { color: #ef4444; font-weight: 700; }
</style>

<div class="sb-shell">
  <div class="sb-head">
    <div style="display:flex;gap:6px;flex-wrap:wrap;">
      <button type="button" class="sb-tab active" id="tabStack">1. Stacked Diffs (--update-refs)</button>
      <button type="button" class="sb-tab" id="tabBisect">2. git bisect run (16-Commit DAG)</button>
    </div>
    <button type="button" class="sb-btn" id="sbReset">reset</button>
  </div>

  <div class="sb-cmds" id="sbCmds"></div>
  <svg class="sb-svg" id="sbSvg" viewBox="0 0 780 295" aria-label="Stacked Diff and Bisect Commit Graph"></svg>
  <div class="sb-foot" id="sbStatus"></div>
</div>

<script>
(function() {
  var svg = document.getElementById('sbSvg');
  var cmdEl = document.getElementById('sbCmds');
  var statEl = document.getElementById('sbStatus');
  var tabStack = document.getElementById('tabStack');
  var tabBisect = document.getElementById('tabBisect');

  var mode = 'stack';
  var ST = {};
  var BI = {};

  function initStack() {
    ST = {
      updateRefs: true,
      rebased: false,
      squashed: false
    };
    renderControls();
    statEl.innerHTML = '<span class="c-acc">[stack]</span> Toggle <code>--update-refs</code> ON vs OFF, then amend PR#1 to compare branch pointer behavior.';
    draw();
  }

  function initBisect(bugIdx) {
    var culprit = (typeof bugIdx === 'number') ? bugIdx : 11;
    BI = {
      culprit: culprit,
      skipIdx: 9,
      lo: 0,
      hi: 15,
      probes: [],
      found: null,
      states: {}
    };
    BI.states[0] = 'good';
    BI.states[15] = 'bad';
    renderControls();
    statEl.innerHTML = '<span class="c-acc">[bisect]</span> Regression planted at commit <code>c' + culprit + '</code> (<code>c9</code> returns <code>exit 125</code> skip). Click any node to move the bug, or step probes!';
    draw();
  }

  function renderControls() {
    cmdEl.innerHTML = '';
    if (mode === 'stack') {
      addBtn('--update-refs: ' + (ST.updateRefs ? 'ON' : 'OFF'), function() {
        ST.updateRefs = !ST.updateRefs;
        ST.rebased = false;
        ST.squashed = false;
        renderControls();
        draw();
      });
      addBtn('$ amend PR#1 & rebase stack', function() {
        ST.rebased = true;
        ST.squashed = false;
        if (ST.updateRefs) {
          statEl.innerHTML = '<span class="c-ok">[update-ref OK]</span> Git rewrote <code>c1\'..c4\'</code> and atomically migrated ALL 4 PR branch refs onto the new spine!';
        } else {
          statEl.innerHTML = '<span class="c-warn">[stranded refs!]</span> Without <code>--update-refs</code>, only <code>PR#4</code> moved; <code>PR#1..PR#3</code> remain stranded on obsolete commits!';
        }
        draw();
      });
      addBtn('$ squash-merge PR#1 -> rebase --onto main', function() {
        ST.squashed = true;
        ST.rebased = false;
        statEl.innerHTML = '<span class="c-ok">[rebase --onto]</span> Dropped pre-squash <code>PR#1</code> commit and transplanted <code>PR#2..PR#4</code> cleanly onto squashed <code>main (s1)</code>.';
        draw();
      });
    } else {
      addBtn('$ bisect step (1 probe)', stepBisect);
      addBtn('$ git bisect run ./probe.sh (auto)', function() {
        var guard = 0;
        while (BI.found === null && guard < 16) {
          stepBisect();
          guard += 1;
        }
      });
    }
  }

  function addBtn(txt, fn) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sb-btn';
    b.textContent = txt;
    b.onclick = fn;
    cmdEl.appendChild(b);
  }

  function stepBisect() {
    if (BI.found !== null) return;
    if (BI.hi - BI.lo <= 1) {
      BI.found = BI.hi;
      statEl.innerHTML = '<span class="c-bad">[FIRST BAD COMMIT]</span> <code>c' + BI.found + '</code> isolated in <strong>' + BI.probes.length + ' probes</strong> (log2(16) = 4)!';
      draw();
      return;
    }
    var mid = Math.floor((BI.lo + BI.hi) / 2);
    if (BI.states[mid] === 'skip') {
      mid = (mid + 1 < BI.hi) ? mid + 1 : mid - 1;
      if (mid <= BI.lo || mid >= BI.hi) {
        BI.found = BI.hi;
        statEl.innerHTML = '<span class="c-bad">[FIRST BAD COMMIT]</span> Resolved around skipped <code>c9</code> -> culprit <code>c' + BI.found + '</code>!';
        draw();
        return;
      }
    }
    BI.probes.push(mid);
    if (mid === BI.skipIdx) {
      BI.states[mid] = 'skip';
      statEl.innerHTML = '<span class="c-warn">[probe #' + BI.probes.length + ' -> c' + mid + ']</span> Script exited <code>125 (BISECT_SKIP)</code> on broken build; probing adjacent commit next.';
    } else if (mid >= BI.culprit) {
      BI.states[mid] = 'bad';
      BI.hi = mid;
      statEl.innerHTML = '<span class="c-bad">[probe #' + BI.probes.length + ' -> c' + mid + ' BAD]</span> Test failed (exit 1); narrowed suspect window to <code>(c' + BI.lo + '..c' + BI.hi + ']</code>.';
    } else {
      BI.states[mid] = 'good';
      BI.lo = mid;
      statEl.innerHTML = '<span class="c-ok">[probe #' + BI.probes.length + ' -> c' + mid + ' GOOD]</span> Test passed (exit 0); narrowed suspect window to <code>(c' + BI.lo + '..c' + BI.hi + ']</code>.';
    }
    if (BI.hi - BI.lo <= 1) {
      BI.found = BI.hi;
      statEl.innerHTML += ' -> <span class="c-bad">Culprit locked: c' + BI.found + ' (' + BI.probes.length + ' runs)!</span>';
    }
    draw();
  }

  function curve(x1, y1, x2, y2, col, dash) {
    var dx = Math.abs(x2 - x1) * 0.45;
    return '<path d="M ' + x1 + ' ' + y1 + ' C ' + (x1 + dx) + ' ' + y1 + ', ' + (x2 - dx) + ' ' + y2 + ', ' + x2 + ' ' + y2 +
      '" fill="none" stroke="' + col + '" stroke-width="2" ' + (dash ? 'stroke-dasharray="4 3"' : '') + '/>';
  }

  function draw() {
    var border = 'var(--docs-border, #cbd5e1)';
    var fg = 'var(--docs-fg, #0f172a)';
    var muted = 'var(--docs-muted, #64748b)';
    var acc = 'var(--docs-accent, #0ea5e9)';
    var bg = 'var(--docs-bg, #ffffff)';

    var h = '<defs><pattern id="sbDots" width="18" height="18" patternUnits="userSpaceOnUse">' +
      '<circle cx="2" cy="2" r="1" fill="' + border + '" opacity="0.65"/></pattern></defs>' +
      '<rect width="780" height="295" fill="url(#sbDots)"/>';

    if (mode === 'stack') {
      // Base main commit
      h += '<circle cx="80" cy="155" r="22" fill="' + bg + '" stroke="' + acc + '" stroke-width="2.2"/>' +
        '<text x="80" y="159" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + fg + '">m0</text>';
      if (!ST.squashed) {
        h += '<rect x="50" y="185" width="60" height="17" rx="4" fill="' + acc + '"/><text x="80" y="197" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">main</text>';
      }

      var labels = ['PR#1 schema', 'PR#2 repo', 'PR#3 api', 'PR#4 ui'];
      if (!ST.rebased && !ST.squashed) {
        labels.forEach(function(lb, i) {
          var x = 215 + i * 145;
          var px = (i === 0) ? 102 : (x - 145 + 22);
          h += curve(px, 155, x - 22, 155, acc, false);
          h += '<circle cx="' + x + '" cy="155" r="22" fill="' + bg + '" stroke="' + acc + '" stroke-width="2"/>' +
            '<text x="' + x + '" y="159" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + fg + '">c' + (i + 1) + '</text>' +
            '<rect x="' + (x - 44) + '" y="108" width="88" height="18" rx="4" fill="' + bg + '" stroke="' + acc + '"/>' +
            '<text x="' + x + '" y="120" text-anchor="middle" font-size="9.2" font-weight="700" fill="' + acc + '">' + lb + '</text>';
        });
      } else if (ST.rebased) {
        labels.forEach(function(lb, i) {
          var x = 215 + i * 145;
          var pxOld = (i === 0) ? 102 : (x - 145 + 22);
          // Old upper orphaned spine
          h += curve(pxOld, (i === 0 ? 155 : 88), x - 22, 88, muted, true);
          h += '<circle cx="' + x + '" cy="88" r="19" fill="' + bg + '" stroke="' + muted + '" stroke-dasharray="4 3"/>' +
            '<text x="' + x + '" y="92" text-anchor="middle" font-size="10" fill="' + muted + '">c' + (i + 1) + '</text>';
          if (!ST.updateRefs && i < 3) {
            h += '<rect x="' + (x - 44) + '" y="44" width="88" height="18" rx="4" fill="#f59e0b"/>' +
              '<text x="' + x + '" y="56" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">' + lb + '</text>';
          }
          // New rewritten lower spine
          var pxNew = (i === 0) ? 102 : (x - 145 + 22);
          h += curve(pxNew, (i === 0 ? 155 : 216), x - 22, 216, '#10b981', false);
          h += '<circle cx="' + x + '" cy="216" r="21" fill="' + bg + '" stroke="#10b981" stroke-width="2.2"/>' +
            '<text x="' + x + '" y="220" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + fg + '">c' + (i + 1) + '\'</text>';
          if (ST.updateRefs || i === 3) {
            h += '<rect x="' + (x - 44) + '" y="246" width="88" height="18" rx="4" fill="#10b981"/>' +
              '<text x="' + x + '" y="258" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">' + lb + '</text>';
          }
        });
      } else if (ST.squashed) {
        h += curve(102, 155, 193, 155, acc, false);
        h += '<circle cx="215" cy="155" r="22" fill="' + bg + '" stroke="' + acc + '" stroke-width="2.4"/>' +
          '<text x="215" y="159" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + fg + '">s1</text>' +
          '<rect x="172" y="185" width="86" height="18" rx="4" fill="' + acc + '"/><text x="215" y="197" text-anchor="middle" font-size="9.2" font-weight="700" fill="#fff">main (squash)</text>';
        labels.slice(1).forEach(function(lb, idx) {
          var x = 360 + idx * 145;
          var px = (idx === 0) ? 237 : (x - 145 + 22);
          h += curve(px, 155, x - 22, 155, '#10b981', false);
          h += '<circle cx="' + x + '" cy="155" r="22" fill="' + bg + '" stroke="#10b981" stroke-width="2.2"/>' +
            '<text x="' + x + '" y="159" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + fg + '">c' + (idx + 2) + '\'</text>' +
            '<rect x="' + (x - 44) + '" y="108" width="88" height="18" rx="4" fill="#10b981"/>' +
            '<text x="' + x + '" y="120" text-anchor="middle" font-size="9.2" font-weight="700" fill="#fff">' + lb + '</text>';
        });
      }
    } else {
      // 16-commit DAG across 2 visual rows / merge diamond
      for (var i = 0; i < 16; i++) {
        var x = 42 + i * 46;
        var y = (i === 5 || i === 6) ? 105 : 165;
        if (i > 0) {
          var py = ((i - 1) === 5 || (i - 1) === 6) ? 105 : 165;
          h += curve(x - 46 + 16, py, x - 16, y, muted, false);
          if (i === 7) h += curve(42 + 4 * 46 + 16, 165, x - 16, 165, muted, true);
        }
        var st = BI.states[i];
        var inRange = (i > BI.lo && i <= BI.hi);
        var stroke = border;
        var fill = bg;
        if (BI.found === i) { stroke = '#ef4444'; fill = 'color-mix(in srgb, #ef4444 20%, ' + bg + ')'; }
        else if (st === 'good') stroke = '#10b981';
        else if (st === 'bad') stroke = '#ef4444';
        else if (st === 'skip') stroke = '#f59e0b';
        else if (inRange) stroke = acc;

        h += '<g class="b-node" data-bidx="' + i + '" opacity="' + (inRange || st || BI.found === i ? '1' : '0.45') + '">' +
          '<circle cx="' + x + '" cy="' + y + '" r="16" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (BI.found === i ? '3' : '2') + '"/>' +
          '<text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + fg + '">c' + i + '</text>';
        if (i === BI.skipIdx) {
          h += '<text x="' + x + '" y="' + (y - 22) + '" text-anchor="middle" font-size="8.5" fill="#f59e0b">125</text>';
        }
        if (BI.found === i) {
          h += '<rect x="' + (x - 28) + '" y="' + (y + 22) + '" width="56" height="16" rx="4" fill="#ef4444"/>' +
            '<text x="' + x + '" y="' + (y + 33) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff">CULPRIT</text>';
        } else if (st) {
          var sc = st === 'good' ? '#10b981' : (st === 'bad' ? '#ef4444' : '#f59e0b');
          h += '<text x="' + x + '" y="' + (y + 30) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="' + sc + '">' + st.toUpperCase() + '</text>';
        }
        h += '</g>';
      }
      h += '<text x="20" y="34" font-size="10.5" fill="' + muted + '">Click any commit c1..c15 (except c9=skip) to move hidden regression, then step bisect probes:</text>';
    }

    svg.innerHTML = h;
    svg.querySelectorAll('.b-node').forEach(function(g) {
      g.onclick = function() {
        var idx = Number(g.getAttribute('data-bidx'));
        if (idx >= 1 && idx <= 15 && idx !== 9) initBisect(idx);
      };
    });
  }

  tabStack.onclick = function() {
    mode = 'stack';
    tabStack.classList.add('active');
    tabBisect.classList.remove('active');
    initStack();
  };
  tabBisect.onclick = function() {
    mode = 'bisect';
    tabBisect.classList.add('active');
    tabStack.classList.remove('active');
    initBisect(11);
  };
  document.getElementById('sbReset').onclick = function() {
    if (mode === 'stack') initStack(); else initBisect(11);
  };

  initStack();
})();
</script>
```

---

## 5. Recommended `~/.gitconfig` Baseline for Scale & Stacks

```ini
[rebase]
    updateRefs = true           # Auto-migrate intermediate stacked branch refs
    autoSquash = true           # Reorder fixup! / squash! commits automatically
    autoStash = true            # Temp-stash dirty working copy across rebases
[rerere]
    enabled = true              # Record conflict resolutions in .git/rr-cache
    autoupdate = true           # Stage auto-resolved files immediately
[merge]
    conflictStyle = zdiff3      # Show minimal common ancestor ||||||| inside conflicts
[feature]
    manyFiles = true            # Enable index v4 path-prefix compression + untrackedCache
[fetch]
    prune = true                # Remove stale origin/* remote-tracking refs on fetch
    writeCommitGraph = true     # Maintain .git/objects/info/commit-graph incrementally
```
