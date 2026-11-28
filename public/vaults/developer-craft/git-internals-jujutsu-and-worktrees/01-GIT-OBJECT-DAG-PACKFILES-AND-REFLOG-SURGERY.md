# Git Object DAG, Packfiles & Reflog Surgery

Every "destructive" Git mistake—a botched interactive rebase, an accidental `git reset --hard`, or a force-pushed branch—becomes reversible once you stop thinking of Git as a sequence of diffs and view it as what `.git/objects` actually implements: an **append-only, content-addressable Merkle Directed Acyclic Graph (DAG)** paired with lightweight mutable 41-byte pointer files (`refs/`) and a local mutation journal (`logs/`).

---

## 1. Content-Addressable Object Store (`blob`, `tree`, `commit`)

Every object stored in Git is hashed with a canonical framing header before `zlib` deflate compression:

$$\operatorname{OID}(t, P) = \operatorname{SHA-1}\!\Bigl(\operatorname{ascii}(t) \;\|\; \texttt{0x20} \;\|\; \operatorname{ascii}\bigl(|P|\bigr) \;\|\; \texttt{0x00} \;\|\; P\Bigr)$$

where $t \in \{\texttt{blob}, \texttt{tree}, \texttt{commit}, \texttt{tag}\}$ and $|P|$ is the decimal byte length of payload $P$. Loose objects reside at `.git/objects/<oid[0..1]>/<oid[2..39]>`.

| Object Type | Payload Layout | Critical Structural Invariant |
| :--- | :--- | :--- |
| **`blob`** | Raw uninterpreted file bytes $P$ | Stores **zero** filename, directory, timestamp, or permission bits. Identical 10 MB files in 8 directories share **1** `blob` OID. |
| **`tree`** | Sorted binary records: `<octal-mode> <name>\0<20-byte raw OID>` | Modes: `100644` regular file, `100755` executable, `120000` symlink, `040000` subdirectory, `160000` submodule gitlink. |
| **`commit`** | `tree <oid>\n`, $0..k$ `parent <oid>\n`, `author`, `committer`, `\n<msg>` | Changing a commit timestamp or amending a typo by 1 byte produces a completely new commit OID and cascades to every descendant. |
| **`tag`** | `object <oid>\n`, `type commit\n`, `tag v1.x\n`, `tagger`, SSH/GPG sig | Annotated tags are immutable DAG objects; lightweight tags are plain files in `.git/refs/tags/`. |

Because `tree` nodes form a persistent functional trie, modifying 1 file at directory depth $d$ inside a 100,000-file monorepo allocates **1 new `blob`**, **$d$ new `tree` nodes** along the root-to-leaf spine ($d \approx 4\text{--}6$, $\sim 1.8\text{ KB}$ total), and **1 `commit`**—reusing 99,999 existing `blob` and `tree` pointers in $O(d)$ space.

---

## 2. The Three Trees & `git reset` Pointer Matrix

Git orchestrates daily work across three distinct file trees. Understanding `.git/index` eliminates confusion around `reset`, `checkout`, and `restore`:

- **`HEAD` (Last Commit Tree)**: Dereferences `.git/HEAD` (`ref: refs/heads/main`) $\to$ commit OID $\to$ root `tree` OID. Immutable snapshot.
- **`.git/index` (Next Proposed Tree)**: A single binary file starting with magic bytes `DIRC` (DirCache v2–v4). Each entry caches `lstat(2)` metadata (`ctime`, `mtime`, `ino`, `file_size`), a **2-bit merge stage** (`0` normal; `1` merge base, `2` ours, `3` theirs during conflicts), and the pre-written `.git/objects` `blob` OID. Running `git add file.ts` immediately writes the compressed `blob` into `.git/objects`—even if you never run `git commit`!
- **Working Copy (POSIX Filesystem)**: Ordinary files on disk checked against `.git/index` `mtime`/`size` in $O(N)$ `lstat(2)` calls without rehashing unchanged files.

| Command | Moves `HEAD` & Current Branch Ref? | Overwrites `.git/index`? | Overwrites Working Copy? | Uncommitted Work Safety |
| :--- | :--- | :--- | :--- | :--- |
| `git reset --soft <target>` | Yes ($\to \text{target}$) | **No** (keeps staged changes) | **No** | 100% safe; collapses commits into staged diff |
| `git reset --mixed <target>` | Yes ($\to \text{target}$) | **Yes** ($\to \text{target}$ tree) | **No** (unstages into WT) | Safe; working files preserved |
| `git reset --keep <target>` | Yes (aborts on dirty overlap) | **Yes** ($\to \text{target}$ tree) | Clean tracked files only | **Safer replacement** for `--hard` |
| `git reset --hard <target>` | Yes ($\to \text{target}$) | **Yes** ($\to \text{target}$ tree) | **Yes** (wipes tracked diffs!) | Destroys uncommitted WT diffs; staged blobs survive in `fsck` |

> [!TIP]
> Prefer **`git reset --keep <commit>`** over `git reset --hard <commit>` when rewinding branches. `--keep` resets clean tracked files to `<commit>` while refusing to clobber any file with uncommitted local edits.

---

## 3. Packfile Delta Chains & Commit-Graph Bloom Filters

Storing 500,000 revisions of a 200 KB file as loose objects would consume $100\text{ GB}$. `git gc` and `git maintenance` consolidate loose objects into `.git/objects/pack/pack-<sha>.pack` paired with `.idx` v2:

1. **256-Way Fanout Index (`.idx` v2)**: A 1,024-byte header stores cumulative counts for first-byte prefixes `0x00`..`0xff`, slicing binary search space over $N$ objects to $N/256$ before $O(\log_2(N/256))$ comparisons locate the 64-bit `.pack` offset.
2. **Reverse Delta Direction (`OFS_DELTA`)**: Counter-intuitively, Git stores the **newest** revision of a file as a full base object and **older** revisions as `OFS_DELTA` copy/insert instructions against newer objects. Because `checkout` and `diff` hit `HEAD` far more often than 4-year-old history, hot reads require $0$ delta reconstructions. Chain depth is capped by `pack.depth` ($D \le 50$) so worst-case unpack time stays bounded at $O(|B_0| + \sum_{i=1}^{D} |\Delta_i|)$.
3. **Commit-Graph & Changed-Path Bloom Filters**: `.git/objects/info/commit-graph` stores pre-parsed parent arrays, **topological generation numbers** $G(c) = 1 + \max_{p \in \text{parents}(c)} G(p)$ (pruning reachability walks whenever $G(u) < G(v)$), and Murmur3 Bloom filters over modified paths per commit—accelerating `git log -- path/to/module.ts` by $10\times\text{--}40\times$.

---

## 4. Interactive Commit-DAG, 3-Trees & Reflog Surgery Sandbox

Run real Git plumbing/porcelain transitions below. Observe how `commit --amend` and `reset --hard` **never delete commits**—they move `refs/heads/main` while leaving prior commits alive as dashed unreachable DAG nodes indexed by `HEAD@{n}` until garbage collection (`gc.reflogExpireUnreachable = 30.days`).

```html preview title="Git Merkle-DAG, 3-Trees & Reflog Surgery Sandbox"
<style>
  .git-lab {
    border: 1px solid var(--docs-border, #cbd5e1);
    border-radius: 10px;
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #0f172a);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    overflow: hidden;
  }
  .git-cmdbar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 9px 12px;
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    background: color-mix(in srgb, var(--docs-fg, #0f172a) 3%, var(--docs-bg, #ffffff));
  }
  .git-btn {
    padding: 4px 8px;
    font-size: 11px;
    border-radius: 5px;
    border: 1px solid var(--docs-border, #cbd5e1);
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #0f172a);
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s;
  }
  .git-btn:hover {
    border-color: var(--docs-accent, #0ea5e9);
    background: color-mix(in srgb, var(--docs-accent, #0ea5e9) 9%, var(--docs-bg, #ffffff));
  }
  .git-btn.danger:hover { border-color: #ef4444; color: #ef4444; }
  .git-btn.rescue {
    border-color: #10b981;
    color: #10b981;
    font-weight: 600;
  }
  svg.git-svg { display: block; width: 100%; height: auto; }
  .cnode { cursor: pointer; }
  .cnode:hover rect { stroke-width: 2.5px; }
  .git-bottom {
    display: grid;
    grid-template-columns: 1.3fr 1fr;
    gap: 10px;
    padding: 9px 12px;
    border-top: 1px solid var(--docs-border, #cbd5e1);
    background: color-mix(in srgb, var(--docs-fg, #0f172a) 2.5%, var(--docs-bg, #ffffff));
    font-size: 11px;
  }
  @media (max-width: 620px) { .git-bottom { grid-template-columns: 1fr; } }
  .git-box {
    padding: 7px 9px;
    border-radius: 6px;
    border: 1px solid var(--docs-border, #cbd5e1);
    background: var(--docs-bg, #ffffff);
    white-space: pre-wrap;
    line-height: 1.45;
  }
  .git-muted { color: var(--docs-muted, #64748b); }
  .git-acc { color: var(--docs-accent, #0ea5e9); font-weight: 700; }
</style>

<div class="git-lab">
  <div class="git-cmdbar">
    <button type="button" class="git-btn" id="bEdit">$ edit api.ts</button>
    <button type="button" class="git-btn" id="bAdd">$ git add api.ts</button>
    <button type="button" class="git-btn" id="bCommit">$ git commit</button>
    <button type="button" class="git-btn" id="bAmend">$ git commit --amend</button>
    <button type="button" class="git-btn" id="bSoft">$ reset --soft HEAD~1</button>
    <button type="button" class="git-btn" id="bMixed">$ reset --mixed HEAD~1</button>
    <button type="button" class="git-btn danger" id="bHard">$ reset --hard HEAD~1</button>
    <button type="button" class="git-btn rescue" id="bReflog">$ reset --hard HEAD@{1}</button>
    <button type="button" class="git-btn" id="bInit">init</button>
  </div>

  <svg class="git-svg" id="gitSvg" viewBox="0 0 780 310" aria-label="Git Commit DAG and Three Trees State"></svg>

  <div class="git-bottom">
    <div class="git-box" id="catFileBox"></div>
    <div class="git-box" id="reflogBox"></div>
  </div>
</div>

<script>
(function() {
  var svg = document.getElementById('gitSvg');
  var catBox = document.getElementById('catFileBox');
  var refBox = document.getElementById('reflogBox');

  var S = {};
  function hashHex(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(7, '0').slice(0, 7);
  }

  function resetAll() {
    S = {
      seq: 2,
      commits: {
        'c1': { id: 'c1', sha: 'a104f2c', parent: null, blob: 'b01e88a', tree: 't90f112', msg: 'init schema', x: 96, y: 88 },
        'c2': { id: 'c2', sha: 'e73b910', parent: 'c1', blob: 'b44c920', tree: 't51a009', msg: 'feat: auth v1', x: 246, y: 88 }
      },
      order: ['c1', 'c2'],
      headId: 'c2',
      indexBlob: 'b44c920',
      wtBlob: 'b44c920',
      wtVer: 1,
      selectedId: 'c2',
      reflog: [
        { ref: 'HEAD@{0}', target: 'c2', sha: 'e73b910', action: 'commit: feat: auth v1' },
        { ref: 'HEAD@{1}', target: 'c1', sha: 'a104f2c', action: 'commit (initial): init schema' }
      ]
    };
    render();
  }

  function reachableSet() {
    var map = {};
    var cur = S.headId;
    while (cur && S.commits[cur]) {
      map[cur] = true;
      cur = S.commits[cur].parent;
    }
    return map;
  }

  function pushReflog(targetId, action) {
    var c = S.commits[targetId];
    S.reflog.unshift({ ref: 'HEAD@{0}', target: targetId, sha: c.sha, action: action });
    S.reflog = S.reflog.slice(0, 5);
    S.reflog.forEach(function(r, idx) { r.ref = 'HEAD@{' + idx + '}'; });
  }

  document.getElementById('bEdit').onclick = function() {
    S.wtVer += 1;
    S.wtBlob = hashHex('blob-v' + S.wtVer);
    render();
  };

  document.getElementById('bAdd').onclick = function() {
    S.indexBlob = S.wtBlob;
    render();
  };

  document.getElementById('bCommit').onclick = function() {
    S.seq += 1;
    var parent = S.commits[S.headId];
    var id = 'c' + S.seq;
    var sha = hashHex('commit-' + S.seq + '-' + S.indexBlob);
    var tree = hashHex('tree-' + S.indexBlob);
    var laneY = (parent.y === 88 && S.order.length > 4) ? 148 : 88;
    var newX = Math.min(700, parent.x + 145);
    // Avoid overlapping existing commit at same (x,y)
    S.order.forEach(function(cid) {
      if (Math.abs(S.commits[cid].x - newX) < 40 && Math.abs(S.commits[cid].y - laneY) < 35) {
        laneY = 152;
      }
    });
    S.commits[id] = {
      id: id, sha: sha, parent: S.headId, blob: S.indexBlob, tree: tree,
      msg: 'feat: api v' + S.wtVer, x: newX, y: laneY
    };
    S.order.push(id);
    S.headId = id;
    S.selectedId = id;
    pushReflog(id, 'commit: feat: api v' + S.wtVer);
    render();
  };

  document.getElementById('bAmend').onclick = function() {
    var cur = S.commits[S.headId];
    if (!cur.parent) return;
    S.seq += 1;
    var id = 'c' + S.seq;
    var sha = hashHex('amend-' + S.seq + '-' + S.indexBlob);
    var tree = hashHex('tree-a-' + S.indexBlob);
    S.commits[id] = {
      id: id, sha: sha, parent: cur.parent, blob: S.indexBlob, tree: tree,
      msg: cur.msg + ' (amended)', x: cur.x + 18, y: cur.y === 88 ? 154 : 88
    };
    S.order.push(id);
    S.headId = id;
    S.selectedId = id;
    pushReflog(id, 'commit (amend): ' + S.commits[id].msg);
    render();
  };

  function doReset(kind) {
    var cur = S.commits[S.headId];
    if (!cur || !cur.parent) return;
    var p = S.commits[cur.parent];
    S.headId = p.id;
    S.selectedId = p.id;
    if (kind === 'mixed' || kind === 'hard') S.indexBlob = p.blob;
    if (kind === 'hard') S.wtBlob = p.blob;
    pushReflog(p.id, 'reset --' + kind + ' HEAD~1');
    render();
  }

  document.getElementById('bSoft').onclick = function() { doReset('soft'); };
  document.getElementById('bMixed').onclick = function() { doReset('mixed'); };
  document.getElementById('bHard').onclick = function() { doReset('hard'); };

  document.getElementById('bReflog').onclick = function() {
    if (S.reflog.length < 2) return;
    var prev = S.reflog[1];
    var target = S.commits[prev.target];
    if (!target) return;
    S.headId = target.id;
    S.indexBlob = target.blob;
    S.wtBlob = target.blob;
    S.selectedId = target.id;
    pushReflog(target.id, 'reset --hard HEAD@{1} (rescued!)');
    render();
  };

  document.getElementById('bInit').onclick = resetAll;

  function curve(x1, y1, x2, y2, col, dash) {
    var dx = Math.abs(x2 - x1) * 0.45;
    return '<path d="M ' + x1 + ' ' + y1 + ' C ' + (x1 - dx) + ' ' + y1 + ', ' + (x2 + dx) + ' ' + y2 + ', ' + x2 + ' ' + y2 +
      '" fill="none" stroke="' + col + '" stroke-width="2" ' + (dash ? 'stroke-dasharray="5 4"' : '') + ' />';
  }

  function render() {
    var reach = reachableSet();
    var border = 'var(--docs-border, #cbd5e1)';
    var fg = 'var(--docs-fg, #0f172a)';
    var muted = 'var(--docs-muted, #64748b)';
    var acc = 'var(--docs-accent, #0ea5e9)';
    var bg = 'var(--docs-bg, #ffffff)';

    var h = '<defs><pattern id="gDots" width="18" height="18" patternUnits="userSpaceOnUse">' +
      '<circle cx="2" cy="2" r="1" fill="' + border + '" opacity="0.65"/></pattern></defs>' +
      '<rect width="780" height="310" fill="url(#gDots)"/>' +
      '<text x="16" y="22" font-size="10.5" font-weight="700" fill="' + muted + '">.git/objects MERKLE COMMIT DAG (solid = reachable from main · dashed = dangling / reflog-retained)</text>';

    S.order.forEach(function(id) {
      var c = S.commits[id];
      if (c.parent && S.commits[c.parent]) {
        var p = S.commits[c.parent];
        var isR = reach[id] && reach[c.parent];
        h += curve(c.x - 46, c.y, p.x + 46, p.y, isR ? acc : '#f59e0b', !isR);
      }
    });

    var ref1Id = S.reflog[1] ? S.reflog[1].target : null;
    S.order.forEach(function(id) {
      var c = S.commits[id];
      var isR = Boolean(reach[id]);
      var isHead = (id === S.headId);
      var stroke = isHead ? acc : (isR ? fg : '#f59e0b');
      h += '<g class="cnode" data-cid="' + id + '" opacity="' + (isR ? '1' : '0.82') + '">' +
        '<rect x="' + (c.x - 46) + '" y="' + (c.y - 22) + '" width="92" height="44" rx="7" fill="' + bg + '" stroke="' + stroke + '" stroke-width="' + (S.selectedId === id ? '2.6' : '1.8') + '" ' + (isR ? '' : 'stroke-dasharray="4 3"') + '/>' +
        '<text x="' + c.x + '" y="' + (c.y - 4) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + fg + '">' + c.sha + '</text>' +
        '<text x="' + c.x + '" y="' + (c.y + 12) + '" text-anchor="middle" font-size="9.2" fill="' + muted + '">' + c.msg.slice(0, 13) + '</text>';
      if (isHead) {
        h += '<rect x="' + (c.x - 44) + '" y="' + (c.y - 43) + '" width="88" height="17" rx="4" fill="' + acc + '"/>' +
          '<text x="' + c.x + '" y="' + (c.y - 31) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff">HEAD -> main</text>';
      } else if (id === ref1Id && !isR) {
        h += '<rect x="' + (c.x - 36) + '" y="' + (c.y - 43) + '" width="72" height="17" rx="4" fill="#f59e0b"/>' +
          '<text x="' + c.x + '" y="' + (c.y - 31) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff">HEAD@{1}</text>';
      }
      h += '</g>';
    });

    // Divider & 3-Trees strip
    var headC = S.commits[S.headId];
    var stagedDirty = (S.indexBlob !== headC.blob);
    var wtDirty = (S.wtBlob !== S.indexBlob);

    h += '<line x1="16" y1="202" x2="764" y2="202" stroke="' + border + '" stroke-dasharray="3 3"/>' +
      '<text x="16" y="220" font-size="10.5" font-weight="700" fill="' + muted + '">THE THREE TREES POINTER STATE (api.ts)</text>';

    var trees = [
      { title: '1. HEAD Commit Tree', sub: 'commit ' + headC.sha + ' -> tree ' + headC.tree, blob: headC.blob, x: 24, col: acc, tag: 'immutable' },
      { title: '2. .git/index (Stage 0)', sub: stagedDirty ? 'STAGED DIFF vs HEAD' : 'matches HEAD', blob: S.indexBlob, x: 280, col: stagedDirty ? '#10b981' : border, tag: stagedDirty ? 'staged' : 'clean' },
      { title: '3. Working Copy (./api.ts)', sub: wtDirty ? 'UNSTAGED MODIFICATION' : 'stat() matches index', blob: S.wtBlob, x: 536, col: wtDirty ? '#f59e0b' : border, tag: wtDirty ? 'modified' : 'clean' }
    ];

    trees.forEach(function(t, i) {
      if (i > 0) {
        h += '<line x1="' + (t.x - 34) + '" y1="264" x2="' + (t.x - 4) + '" y2="264" stroke="' + muted + '" stroke-width="1.6" stroke-dasharray="3 3"/>';
      }
      h += '<rect x="' + t.x + '" y="232" width="220" height="64" rx="7" fill="' + bg + '" stroke="' + t.col + '" stroke-width="2"/>' +
        '<text x="' + (t.x + 12) + '" y="251" font-size="10.8" font-weight="700" fill="' + fg + '">' + t.title + '</text>' +
        '<text x="' + (t.x + 12) + '" y="268" font-size="10" fill="' + acc + '">blob ' + t.blob + ' [' + t.tag + ']</text>' +
        '<text x="' + (t.x + 12) + '" y="284" font-size="9.5" fill="' + muted + '">' + t.sub + '</text>';
    });

    svg.innerHTML = h;

    svg.querySelectorAll('.cnode').forEach(function(el) {
      el.onclick = function() {
        S.selectedId = el.getAttribute('data-cid');
        render();
      };
    });

    var sel = S.commits[S.selectedId] || headC;
    catBox.innerHTML = '<span class="git-acc">$ git cat-file -p ' + sel.sha + '</span>\n' +
      'tree ' + sel.tree + '  (100644 blob ' + sel.blob + '  api.ts)\n' +
      'parent ' + (sel.parent ? S.commits[sel.parent].sha : '(root commit — 0 parents)') + '\n' +
      'message: "' + sel.msg + '"  [' + (reach[sel.id] ? 'reachable' : 'UNREACHABLE / DANGLING') + ']';

    refBox.innerHTML = '<span class="git-acc">$ git reflog -n 4</span>\n' +
      S.reflog.slice(0, 4).map(function(r) {
        return r.sha + ' ' + r.ref + ': ' + r.action;
      }).join('\n');
  }

  resetAll();
})();
</script>
```

---

## 5. Production Reflog & Object-Store Surgery Recipes

<doc-tabs>

<doc-tab title="Undo Bad Rebase / reset --hard">

Every branch and `HEAD` transition appends a line `<old-oid> <new-oid> <committer> <ts>\t<reason>` to `.git/logs/HEAD`. Even after a destructive `git rebase -i` or `git reset --hard`, your pre-rebase tip is recorded in both `ORIG_HEAD` and `HEAD@{n}`:

```bash
# 1. Inspect chronological pointer transitions with timestamps
git reflog --date=iso -n 15

# 2. Diff current broken branch against pre-rebase snapshot before resetting
git diff HEAD HEAD@{2} --stat

# 3. Restore branch pointer cleanly (use --keep to protect any new dirty edits!)
git reset --keep HEAD@{2}
```

</doc-tab>

<doc-tab title="Rescue Staged-Then-Wiped Blobs">

What if an agent edited 6 files, ran `git add .` (writing `blob` objects into `.git/objects`), and then someone ran `git reset --hard HEAD` **before `git commit` was ever called**? `git reflog` has zero record because no `commit` was created—yet the compressed `blob` payloads are still sitting on disk!

```bash
# Write all unreachable dangling blobs & commits into .git/lost-found/other/
git fsck --full --unreachable --dangling --lost-found

# Sort recently written loose objects by filesystem mtime to find the wiped files
ls -lt .git/objects/??/* | head -n 12

# Inspect any candidate SHA directly and redirect back to your source file
git cat-file -p 4b825dc642cb6eb9a060e54bf8d69288fbee4904 > recovered_file.ts
```

</doc-tab>

<doc-tab title="Plumbing & Packfile Diagnostics">

Inspect exact Merkle payloads, delta-chain depths, and commit-graph acceleration structures without touching porcelain state:

```bash
# Inspect object type, uncompressed byte size, and raw content
git cat-file -t HEAD && git cat-file -s HEAD && git cat-file -p HEAD^{tree}

# Audit largest blobs & delta chain depths inside packfiles
git verify-pack -v .git/objects/pack/pack-*.idx | sort -k 3 -n | tail -n 10

# Build reachable commit-graph + Murmur3 changed-path Bloom filters
git commit-graph write --reachable --changed-paths
```

</doc-tab>

</doc-tabs>

> [!WARNING]
> **The Single True Unrecoverable State in Git**: Unstaged edits in the Working Copy that have **never** passed through `git add`, `git stash`, or `git commit` exist solely as mutable POSIX inodes. Running `git reset --hard`, `git checkout -- .`, or `git clean -fd` unlinks/truncates those bytes immediately outside `.git/objects`. Configure background auto-snapshots (or use Jujutsu's automatic `@` snapshotting in Module 04) for long autonomous agent runs.
