# Git Doesn’t Store Diffs: Commits Are Polaroids, Branches Are Sticky Notes

> [!TIP]
> **The 5-Second Mental Model**: Forget the myth that Git stores "a chain of diffs." Every **commit** is a full **Polaroid snapshot** of your project folder (reusing unchanged files via links), and every **branch (`main`, `feat`)** is literally a **41-byte sticky note** stuck onto one Polaroid!

---

## 1. Once You See Sticky Notes, Git Stops Feeling Scary

Why does `git checkout -b feature` take `0.001` seconds even on the Linux kernel repo? Because Git doesn't copy a single source file—it just writes a commit hash onto a tiny new sticky note!

| Scary Git Command | What Actually Happens to the Sticky Notes & Polaroids |
| :--- | :--- |
| **`git branch feat`** | Slaps a new yellow sticky note (`feat`) onto your current Polaroid |
| **`git commit`** | Snaps a new Polaroid pointing back to the previous one, and slides your active sticky note forward |
| **`git reset --hard HEAD~1`** | Peels your sticky note off `C3` and sticks it back onto `C2` (**`C3` is NOT deleted yet!**) |
| **`git reflog`** | Your secret security camera log—lets you find `C3` and stick a note back onto it within 30 days! |

---

## 2. Interactive Polaroid & Sticky-Note Playground

Click **📸 Commit**, **🏷️ New Branch**, **⏪ Reset Back (`HEAD~1`)**, and **🛟 Rescue via `reflog`**—watch the sticky notes move!

```html preview title="Git Polaroids & Sticky Notes — Why reset Never Instantly Deletes Your Work"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --subtle: #f1f5f9;
    --ink: #0f172a; --muted: #64748b; --border: #cbd5e1;
    --blue: #0284c7; --green: #059669; --amber: #d97706; --rose: #e11d48;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
      --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
      --blue: #38bdf8; --green: #34d399; --amber: #fbbf24; --rose: #fb7185;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0b1120; --panel: #111827; --subtle: #1e293b;
    --ink: #f1f5f9; --muted: #94a3b8; --border: #334155;
    --blue: #38bdf8; --green: #34d399; --amber: #fbbf24; --rose: #fb7185;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: transparent; color: var(--ink); padding: 6px; }
  .desk { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
  .btns { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .btn {
    padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--subtle); color: var(--ink); font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .btn:hover { border-color: var(--blue); }
  .photos { display: flex; gap: 10px; overflow-x: auto; padding-bottom: 8px; margin-bottom: 11px; }
  .photo {
    min-width: 128px; padding: 10px; border-radius: 10px;
    border: 2px solid var(--border); background: var(--subtle);
  }
  .photo.dangling { opacity: 0.55; border-style: dashed; }
  .hash { font-family: ui-monospace, Menlo, monospace; font-size: 12px; font-weight: 800; display: block; margin-bottom: 6px; }
  .stickies { display: flex; flex-wrap: wrap; gap: 4px; min-height: 24px; }
  .note-tag {
    font-size: 10.5px; font-weight: 800; padding: 2px 7px; border-radius: 5px;
    font-family: ui-monospace, Menlo, monospace;
  }
  .main-tag { background: rgba(14,165,233,0.2); color: var(--blue); border: 1px solid var(--blue); }
  .feat-tag { background: rgba(245,158,11,0.2); color: var(--amber); border: 1px solid var(--amber); }
  .head-tag { background: rgba(16,185,129,0.2); color: var(--green); border: 1px solid var(--green); }
  .explain { padding: 10px 12px; border-radius: 9px; background: var(--subtle); border: 1px solid var(--border); font-size: 12.5px; line-height: 1.45; }
</style>
</head>
<body>
<div class="desk">
  <div class="btns">
    <button type="button" class="btn" id="bCommit">📸 git commit</button>
    <button type="button" class="btn" id="bBranch">🏷️ git branch feat</button>
    <button type="button" class="btn" id="bReset">⏪ git reset --hard HEAD~1</button>
    <button type="button" class="btn" id="bReflog">🛟 Rescue via git reflog</button>
  </div>

  <div class="photos" id="photoRow"></div>
  <div class="explain" id="expBox"></div>
</div>

<script>
(function() {
  var commits = ["a1b2 (Init)", "c3d4 (Login)"];
  var mainIdx = 1;
  var featIdx = -1;
  var lostIdx = -1;

  function render(msg) {
    var row = document.getElementById("photoRow");
    row.innerHTML = commits.map(function(c, i) {
      var isDangling = (i > mainIdx && i !== featIdx);
      var tags = "";
      if (i === mainIdx) tags += '<span class="note-tag main-tag">main</span><span class="note-tag head-tag">HEAD</span>';
      if (i === featIdx) tags += '<span class="note-tag feat-tag">feat</span>';
      if (isDangling) tags += '<span class="note-tag" style="color:var(--rose)">unpinned (in reflog!)</span>';
      return '<div class="photo' + (isDangling ? ' dangling' : '') + '">' +
        '<span class="hash">📷 ' + c + '</span>' +
        '<div class="stickies">' + tags + '</div>' +
      '</div>';
    }).join("");
    document.getElementById("expBox").innerHTML = msg;
  }

  document.getElementById("bCommit").addEventListener("click", function() {
    if (commits.length >= 5) {
      render("Already snapped 5 Polaroids! Try <code>git reset --hard HEAD~1</code> to see sticky-note time travel.");
      return;
    }
    var names = ["e5f6 (Cart)", "g7h8 (Pay)", "j9k0 (Ship)"];
    commits.push(names[commits.length - 2] || "z9y8 (Fix)");
    mainIdx = commits.length - 1;
    render('<strong>📸 New Polaroid Snapped!</strong> Git saved snapshot <code>' + commits[mainIdx] + '</code> and slid your <code>main</code> sticky note forward.');
  });

  document.getElementById("bBranch").addEventListener("click", function() {
    featIdx = mainIdx;
    render('<strong>🏷️ 0.001 Seconds!</strong> <code>git branch feat</code> wrote 41 bytes onto a yellow sticky note—zero files copied!');
  });

  document.getElementById("bReset").addEventListener("click", function() {
    if (mainIdx === 0) { render("Already at the very first Polaroid!"); return; }
    lostIdx = mainIdx;
    mainIdx--;
    render('<strong style="color:var(--amber)">Aha! Look at Polaroid <code>' + commits[lostIdx] + '</code>!</strong> <code>reset --hard</code> only peeled your <code>main</code> sticky note back one step—the Polaroid itself is still sitting on disk for ~30 days!');
  });

  document.getElementById("bReflog").addEventListener("click", function() {
    if (lostIdx <= mainIdx) { render("Peel back a commit with <strong>reset --hard</strong> first, then rescue it here!"); return; }
    mainIdx = lostIdx;
    render('<strong style="color:var(--green)">🛟 Rescued in 3 Seconds!</strong> <code>git reflog</code> showed the old hash, and <code>git reset --hard ' + commits[mainIdx].slice(0,4) + '</code> stuck your sticky note right back onto it!');
  });

  render('Each card above is an immutable Polaroid snapshot. Click <strong>git commit</strong> or <strong>git reset</strong>!');
})();
</script>
</body>
</html>
```

---

## 3. Explore This Folder

```mermaid
gitGraph
   commit id: "a1b2-init"
   commit id: "c3d4-auth"
   branch feat-cart
   checkout feat-cart
   commit id: "e5f6-cart-ui"
   checkout main
   commit id: "f7g8-hotfix"
   merge feat-cart id: "m9n0-merged"
```

<cards cols="2">
<card title="Docker: Studio Apartments, Not Tiny VMs" icon="cpu" badge="01" href="./01-DOCKER-CONTAINERS-ARE-SHARED-KERNEL-APARTMENTS-NOT-TINY-VMS.md">

Why containers boot in 0.2 seconds—and why line order in your `Dockerfile` makes builds 20x faster or slower.

</card>
<card title="Kubernetes & Terraform as Thermostats" icon="sparkles" badge="02" href="./02-DECLARATIVE-INFRA-KUBERNETES-AND-TERRAFORM-AS-THERMOSTATS.md">

Stop writing fragile step-by-step shell scripts; declare `22°C` and let a control loop heal crashes while you sleep.

</card>
<card title="Reverse Proxies: The Restaurant Host" icon="globe" badge="03" href="./03-REVERSE-PROXIES-AND-LOAD-BALANCERS-THE-RESTAURANT-HOST.md">

How Nginx, Cloudflare, and API Gateways shield your backend servers behind one polite front desk.

</card>
<card title="Message Queues: The Kitchen Ticket Rail" icon="bolt" badge="04" href="./04-MESSAGE-QUEUES-AND-WORKERS-THE-KITCHEN-ORDER-RAIL.md">

Why cashiers never cook the burgers—and how queues absorb sudden 10x traffic spikes without dropping a single order.

</card>
</cards>
